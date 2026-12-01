// EMBER ISLE — world simulation. DOM-free: runs in the browser and in Node.
// Everything the renderer and the sound engine need is on the returned state;
// every interesting moment is reported through the `events` array so the
// renderer/audio layer can react without the simulation knowing about them.
import { CONFIG as C } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

function insideIsland(x, y, margin = 0) {
  const nx = (x - C.ISLAND_CX) / (C.ISLAND_RX - margin);
  const ny = (y - C.ISLAND_CY) / (C.ISLAND_RY - margin);
  return nx * nx + ny * ny <= 1;
}
function insideGrass(x, y) {
  const nx = (x - C.ISLAND_CX) / C.GRASS_RX;
  const ny = (y - C.ISLAND_CY) / C.GRASS_RY;
  return nx * nx + ny * ny <= 1;
}
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
// Push a circle (x,y,r) out of a solid circle (cx,cy,cr). Mutates p in place.
function pushOut(p, cx, cy, cr) {
  const d = dist(p.x, p.y, cx, cy);
  const min = cr + p.r;
  if (d < min && d > 0.001) {
    const s = min / d;
    p.x = cx + (p.x - cx) * s;
    p.y = cy + (p.y - cy) * s;
  } else if (d <= 0.001) {
    p.x = cx + min;
  }
}

function scatter(rng, count, minGap, place) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 4000) {
    const a = rng.angle();
    const rr = Math.sqrt(rng.next()) * 0.92;
    const x = C.ISLAND_CX + Math.cos(a) * rr * C.GRASS_RX;
    const y = C.ISLAND_CY + Math.sin(a) * rr * C.GRASS_RY;
    if (!insideGrass(x, y)) continue;
    if (dist(x, y, 1200, 240) < 150) continue; // keep the beacon clearing open
    if (dist(x, y, 1200, 1000) < 90) continue; // keep the spawn clearing open
    if (out.some((o) => dist(x, y, o.x, o.y) < minGap)) continue;
    out.push(place(x, y, rng));
  }
  return out;
}

export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const trees = scatter(rng, C.TREES, 95, (x, y) => ({
    x, y, hp: C.TREE_HITS, alive: true, r: 20, sway: rng.range(0, TAU), size: rng.range(0.85, 1.25),
  }));
  const rocks = scatter(rng, C.ROCKS, 110, (x, y) => ({
    x, y, hp: C.ROCK_HITS, alive: true, r: 22, size: rng.range(0.8, 1.3), rot: rng.range(0, TAU),
  }));
  const bushes = scatter(rng, C.BUSHES, 150, (x, y) => ({
    x, y, berries: C.BUSH_BERRIES, r: 20, size: rng.range(0.9, 1.2),
  }));
  // Decorative terrain patches (painterly blobs), seeded, drawn by render.js.
  const patches = [];
  for (let i = 0; i < 46; i++) {
    const a = rng.angle();
    const rr = Math.sqrt(rng.next()) * 0.95;
    patches.push({
      x: C.ISLAND_CX + Math.cos(a) * rr * C.GRASS_RX,
      y: C.ISLAND_CY + Math.sin(a) * rr * C.GRASS_RY,
      r: rng.range(50, 150),
      tone: rng.pick(['#2c6b34', '#3a7d3a', '#1f5230', '#4d8a3f', '#6b8f3e']),
    });
  }
  const flowers = [];
  for (let i = 0; i < 60; i++) {
    const a = rng.angle();
    const rr = Math.sqrt(rng.next()) * 0.95;
    flowers.push({
      x: C.ISLAND_CX + Math.cos(a) * rr * C.GRASS_RX,
      y: C.ISLAND_CY + Math.sin(a) * rr * C.GRASS_RY,
      c: rng.pick(['#e86a8a', '#f2c14e', '#e8e6d0']),
    });
  }
  return {
    seed,
    rng,
    day: 1,
    t: 30, // start mid-morning of day 1 so the first screenshot reads as day
    elapsed: 0,
    phase: 'day',
    player: {
      x: 1200, y: 1000, r: C.PLAYER_R, facing: -Math.PI / 2,
      hp: C.HP_MAX, hunger: C.HUNGER_MAX, stamina: C.STAMINA_MAX,
      wood: 0, stone: 0, berry: 2, swingCd: 0, swingAnim: 0, moving: false,
      hotbar: 0, // 0 wood, 1 stone, 2 berry, 3 torch, 4 campfire
    },
    trees, rocks, bushes, patches, flowers,
    campfires: [],
    torches: [],
    walls: [],
    beacon: { x: 1200, y: 240, r: 34, fueled: false, lit: false },
    wolves: [],
    build: { active: false, kind: 'campfire', gx: 0, gy: 0, ok: false },
    score: 0,
    wolvesRepelled: 0,
    resourcesGathered: 0,
    nightsSurvived: 0,
    won: false,
    lost: false,
    over: false,
    muted: false,
    message: '',
    messageT: 0,
  };
}

export function phaseAt(t) {
  if (t < C.DAY_PHASE) return 'day';
  if (t < C.DUSK_PHASE) return 'dusk';
  return 'night';
}

export function daylight(w) {
  // 1 = full noon, 0 = deep night. Used by the renderer for the tint.
  if (w.phase === 'day') return 1;
  if (w.phase === 'dusk') return 0.55 - 0.45 * ((w.t - C.DAY_PHASE) / (C.DUSK_PHASE - C.DAY_PHASE));
  return 0.12;
}

function lightSources(w) {
  const out = [{ x: w.player.x, y: w.player.y, r: C.LANTERN_LIGHT_R }];
  for (const f of w.campfires) out.push({ x: f.x, y: f.y, r: C.CAMPFIRE_LIGHT_R });
  for (const t of w.torches) out.push({ x: t.x, y: t.y, r: C.TORCH_LIGHT_R });
  return out;
}

export function nearCampfire(w) {
  return w.campfires.some((f) => dist(w.player.x, w.player.y, f.x, f.y) < C.CAMPFIRE_HEAL_R);
}

function wolfCountForNight(night) {
  const idx = Math.min(night, 3) - 1;
  let n = C.WOLVES_PER_NIGHT[idx];
  if (night > 3) n += night - 3;
  return n;
}

function spawnWolves(w, events) {
  const night = w.day;
  const count = wolfCountForNight(night);
  const alpha = night >= C.ALPHA_FROM_NIGHT ? 1 : 0;
  for (let i = 0; i < count; i++) {
    const isAlpha = i === 0 && alpha === 1;
    const a = w.rng.angle();
    const rr = w.rng.range(430, 620);
    const x = C.ISLAND_CX + Math.cos(a) * rr;
    const y = C.ISLAND_CY + Math.sin(a) * rr * 0.7;
    w.wolves.push({
      x, y, r: isAlpha ? 22 : 16, hp: isAlpha ? C.WOLF_ALPHA_HP : C.WOLF_HP,
      maxHp: isAlpha ? C.WOLF_ALPHA_HP : C.WOLF_HP,
      speed: isAlpha ? C.WOLF_ALPHA_SPEED : C.WOLF_SPEED,
      alpha: isAlpha, biteCd: 0, state: 'hunt', seedOff: w.rng.range(0, TAU),
    });
  }
  events.push({ type: 'nightfall', night, count });
}

function solids(w) {
  const out = [];
  for (const t of w.trees) if (t.alive) out.push({ x: t.x, y: t.y, r: 15 });
  for (const r of w.rocks) if (r.alive) out.push({ x: r.x, y: r.y, r: 18 });
  for (const wl of w.walls) out.push({ x: wl.x, y: wl.y, r: 22 });
  out.push({ x: w.beacon.x, y: w.beacon.y, r: 36 });
  return out;
}

function collideWorld(p, w) {
  for (const s of solids(w)) pushOut(p, s.x, s.y, s.r);
  // Stay on the island: the sea is not walkable.
  if (!insideIsland(p.x, p.y, 24)) {
    const nx = (p.x - C.ISLAND_CX) / (C.ISLAND_RX - 24);
    const ny = (p.y - C.ISLAND_CY) / (C.ISLAND_RY - 24);
    const d = Math.hypot(nx, ny) || 1;
    p.x = C.ISLAND_CX + (nx / d) * (C.ISLAND_RX - 24);
    p.y = C.ISLAND_CY + (ny / d) * (C.ISLAND_RY - 24);
  }
  p.x = Math.max(30, Math.min(C.WORLD_W - 30, p.x));
  p.y = Math.max(30, Math.min(C.WORLD_H - 30, p.y));
}

function trySwing(w, events) {
  const p = w.player;
  if (p.swingCd > 0) return;
  p.swingCd = C.SWING_CD;
  p.swingAnim = 0.28;
  const fx = p.x + Math.cos(p.facing) * 46;
  const fy = p.y + Math.sin(p.facing) * 46;
  // Wolves first — self defence.
  let best = null;
  let bestD = C.SWING_RANGE;
  for (const wolf of w.wolves) {
    const d = dist(p.x, p.y, wolf.x, wolf.y);
    if (d < bestD) {
      const ang = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      let da = Math.abs(ang - p.facing) % TAU;
      if (da > Math.PI) da = TAU - da;
      if (da < C.SWING_ARC) { best = wolf; bestD = d; }
    }
  }
  if (best) {
    best.hp -= 1;
    const kb = 26;
    best.x += Math.cos(p.facing) * kb;
    best.y += Math.sin(p.facing) * kb;
    events.push({ type: 'hit', x: best.x, y: best.y, wolf: true });
    if (best.hp <= 0) {
      w.wolves = w.wolves.filter((v) => v !== best);
      w.wolvesRepelled += 1;
      events.push({ type: 'wolfDown', x: best.x, y: best.y, alpha: best.alpha });
    }
    return;
  }
  // Then trees and rocks.
  const hit = (list, onDown) => {
    let b = null;
    let bd = C.SWING_RANGE;
    for (const e of list) {
      if (!e.alive) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < bd) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        let da = Math.abs(ang - p.facing) % TAU;
        if (da > Math.PI) da = TAU - da;
        if (da < C.SWING_ARC) { b = e; bd = d; }
      }
    }
    if (b) {
      b.hp -= 1;
      events.push({ type: 'chop', x: fx, y: fy });
      if (b.hp <= 0) onDown(b);
      return true;
    }
    return false;
  };
  if (hit(w.trees, (t) => {
    t.alive = false;
    p.wood += C.TREE_WOOD;
    w.resourcesGathered += C.TREE_WOOD;
    events.push({ type: 'fell', x: t.x, y: t.y, what: 'tree', n: C.TREE_WOOD });
  })) return;
  if (hit(w.rocks, (r) => {
    r.alive = false;
    p.stone += C.ROCK_STONE;
    w.resourcesGathered += C.ROCK_STONE;
    events.push({ type: 'fell', x: r.x, y: r.y, what: 'rock', n: C.ROCK_STONE });
  })) return;
  events.push({ type: 'whiff', x: fx, y: fy });
}

function tryInteract(w, events) {
  const p = w.player;
  // Berry bush.
  let bush = null;
  let bd = C.INTERACT_RANGE;
  for (const b of w.bushes) {
    if (b.berries <= 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bd) { bush = b; bd = d; }
  }
  if (bush) {
    const n = bush.berries;
    bush.berries = 0;
    p.berry += n;
    w.resourcesGathered += n;
    events.push({ type: 'pick', x: bush.x, y: bush.y, n });
    return;
  }
  // Beacon tower.
  if (dist(p.x, p.y, w.beacon.x, w.beacon.y) < 130) {
    if (!w.beacon.fueled && p.wood >= C.BEACON_WOOD) {
      p.wood -= C.BEACON_WOOD;
      w.beacon.fueled = true;
      events.push({ type: 'fuel', x: w.beacon.x, y: w.beacon.y });
      w.message = 'Beacon fueled — light it at night!';
      w.messageT = 3;
      return;
    }
    if (w.beacon.fueled && !w.beacon.lit && w.phase === 'night') {
      w.beacon.lit = true;
      events.push({ type: 'beaconLit', x: w.beacon.x, y: w.beacon.y });
      w.message = 'The beacon burns! Survive until dawn!';
      w.messageT = 4;
      return;
    }
    if (!w.beacon.fueled) {
      w.message = `Beacon needs ${C.BEACON_WOOD} wood — you carry ${p.wood}.`;
      w.messageT = 2.5;
    } else if (!w.beacon.lit) {
      w.message = 'Beacon is fueled — light it when night falls.';
      w.messageT = 2.5;
    }
  }
}

function tryPlace(w, events) {
  const b = w.build;
  if (!b.active || !b.ok) return;
  const p = w.player;
  const cost = C.COST[b.kind];
  if (p.wood < cost.wood || p.stone < cost.stone) {
    w.message = `Need ${cost.wood} wood${cost.stone ? ` + ${cost.stone} stone` : ''}.`;
    w.messageT = 2;
    return;
  }
  p.wood -= cost.wood;
  p.stone -= cost.stone;
  if (b.kind === 'torch') w.torches.push({ x: b.gx, y: b.gy, r: 10 });
  else if (b.kind === 'campfire') w.campfires.push({ x: b.gx, y: b.gy, r: 16 });
  else w.walls.push({ x: b.gx, y: b.gy, r: 20 });
  events.push({ type: 'build', x: b.gx, y: b.gy, kind: b.kind });
}

function updateWolves(w, dt, events) {
  const p = w.player;
  const lights = lightSources(w);
  for (const wolf of [...w.wolves]) {
    wolf.biteCd = Math.max(0, wolf.biteCd - dt);
    const dPlayer = dist(wolf.x, wolf.y, p.x, p.y);
    // Afraid of light: keep out of every light pool.
    let repelled = false;
    for (const L of lights) {
      const dL = dist(wolf.x, wolf.y, L.x, L.y);
      if (dL < L.r) {
        repelled = true;
        const a = Math.atan2(wolf.y - L.y, wolf.x - L.x);
        wolf.x += Math.cos(a) * wolf.speed * 0.9 * dt;
        wolf.y += Math.sin(a) * wolf.speed * 0.9 * dt;
        wolf.state = 'repel';
        break;
      }
    }
    if (repelled) continue;
    wolf.state = 'hunt';
    // Chase the player, with a little wobble so they do not stack.
    const wob = Math.sin(w.elapsed * 2 + wolf.seedOff) * 0.35;
    const a = Math.atan2(p.y - wolf.y, p.x - wolf.x) + wob;
    wolf.x += Math.cos(a) * wolf.speed * dt;
    wolf.y += Math.sin(a) * wolf.speed * dt;
    // Walls block wolves.
    for (const wl of w.walls) pushOut(wolf, wl.x, wl.y, wl.r);
    if (!insideIsland(wolf.x, wolf.y, 20)) {
      const nx = (wolf.x - C.ISLAND_CX) / (C.ISLAND_RX - 20);
      const ny = (wolf.y - C.ISLAND_CY) / (C.ISLAND_RY - 20);
      const dd = Math.hypot(nx, ny) || 1;
      wolf.x = C.ISLAND_CX + (nx / dd) * (C.ISLAND_RX - 20);
      wolf.y = C.ISLAND_CY + (ny / dd) * (C.ISLAND_RY - 20);
    }
    if (dPlayer < C.WOLF_BITE_RANGE && wolf.biteCd <= 0) {
      wolf.biteCd = C.WOLF_BITE_CD;
      p.hp -= wolf.alpha ? C.WOLF_ALPHA_BITE : C.WOLF_BITE;
      events.push({ type: 'bite', x: p.x, y: p.y, alpha: wolf.alpha });
    }
  }
}

function recomputeScore(w) {
  const timeBonus = w.won ? Math.max(0, 2000 - Math.floor(w.elapsed)) : 0;
  w.score = w.nightsSurvived * C.SCORE_NIGHT + w.wolvesRepelled * C.WOLF_SCORE
    + w.resourcesGathered * C.SCORE_RESOURCE + timeBonus;
}

// One simulation step. `input` is the plain object from main.js:
// { mx, my, run, swing, interact, eat, place, buildToggle, buildKind,
//   hotbar, mouseWX, mouseWY }
export function stepWorld(w, dt, input, events) {
  if (w.over) return;
  const p = w.player;
  w.elapsed += dt;

  // --- clock ---
  const prevPhase = w.phase;
  w.t += dt;
  if (w.t >= C.DAY_LEN) {
    w.t -= C.DAY_LEN;
    w.day += 1;
    w.nightsSurvived = w.day - 1;
    // Morning: stumps regrow, bushes fruit again, wolves flee.
    for (const t of w.trees) { t.alive = true; t.hp = C.TREE_HITS; }
    for (const r of w.rocks) { r.alive = true; r.hp = C.ROCK_HITS; }
    for (const b of w.bushes) b.berries = C.BUSH_BERRIES;
    w.wolves = [];
    events.push({ type: 'dawn', day: w.day });
    if (w.day >= C.WIN_DAY && w.beacon.lit) {
      w.won = true;
      w.over = true;
      recomputeScore(w);
      events.push({ type: 'win' });
      return;
    }
    if (w.day >= C.WIN_DAY && !w.beacon.lit) {
      w.message = 'Dawn of day 4 — the beacon is still dark. Light it tonight!';
      w.messageT = 5;
    }
  }
  w.phase = phaseAt(w.t);
  if (prevPhase !== 'night' && w.phase === 'night') spawnWolves(w, events);
  if (prevPhase !== 'day' && w.phase === 'day' && w.day > 1) {
    w.message = `Day ${w.day} — the isle is quiet. Gather while you can.`;
    w.messageT = 3;
  }
  if (w.messageT > 0) w.messageT -= dt;

  // --- build mode ---
  if (input.buildToggle) {
    w.build.active = !w.build.active;
    if (w.build.active) events.push({ type: 'buildMode', on: true });
  }
  if (input.buildKind) w.build.kind = input.buildKind;
  if (typeof input.hotbar === 'number') p.hotbar = input.hotbar;
  if (w.build.active) {
    w.build.gx = input.mouseWX;
    w.build.gy = input.mouseWY;
    const onLand = insideIsland(w.build.gx, w.build.gy, 40) && insideGrass(w.build.gx, w.build.gy);
    const clear = dist(w.build.gx, w.build.gy, p.x, p.y) > 46
      && !solids(w).some((s) => dist(w.build.gx, w.build.gy, s.x, s.y) < s.r + 26)
      && dist(w.build.gx, w.build.gy, w.beacon.x, w.beacon.y) > 90;
    const cost = C.COST[w.build.kind];
    w.build.ok = onLand && clear && p.wood >= cost.wood && p.stone >= cost.stone;
    if (input.place) tryPlace(w, events);
  }

  // --- movement ---
  const running = input.run && p.stamina > 1 && (input.mx !== 0 || input.my !== 0);
  const speed = running ? C.RUN_SPEED : C.WALK_SPEED;
  p.x += input.mx * speed * dt;
  p.y += input.my * speed * dt;
  p.moving = input.mx !== 0 || input.my !== 0;
  if (p.moving) {
    // Face the mouse when it is held still-ish, else face the move direction.
    const md = dist(input.mouseWX, input.mouseWY, p.x, p.y);
    if (md > 30) p.facing = Math.atan2(input.mouseWY - p.y, input.mouseWX - p.x);
    else p.facing = Math.atan2(input.my, input.mx);
  }
  if (running) p.stamina = Math.max(0, p.stamina - C.STAMINA_DRAIN * dt);
  else p.stamina = Math.min(C.STAMINA_MAX, p.stamina + C.STAMINA_REGEN * dt);
  collideWorld(p, w);

  // --- actions ---
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swingAnim = Math.max(0, p.swingAnim - dt);
  if (input.swing) trySwing(w, events);
  if (input.interact) tryInteract(w, events);
  if (input.eat && p.berry > 0 && p.hunger < C.HUNGER_MAX) {
    p.berry -= 1;
    p.hunger = Math.min(C.HUNGER_MAX, p.hunger + C.BERRY_FOOD);
    events.push({ type: 'eat', x: p.x, y: p.y });
  }

  // --- hunger / health ---
  let drain = C.HUNGER_DRAIN;
  if (running) drain *= C.HUNGER_RUN_MULT;
  if (w.phase === 'night') drain *= C.HUNGER_NIGHT_MULT;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) p.hp -= C.STARVE_DPS * dt;
  else if (p.hunger > 70) p.hp = Math.min(C.HP_MAX, p.hp + C.HP_REGEN_FED * dt);
  if (nearCampfire(w)) p.hp = Math.min(C.HP_MAX, p.hp + C.HP_REGEN_FIRE * dt);

  // --- wolves ---
  if (w.phase === 'night') updateWolves(w, dt, events);

  if (p.hp <= 0) {
    p.hp = 0;
    w.lost = true;
    w.over = true;
    recomputeScore(w);
    events.push({ type: 'lose' });
    return;
  }
  recomputeScore(w);
}

// Contextual hint for the HUD (bottom-left).
export function hintFor(w) {
  const p = w.player;
  if (w.build.active) return 'Click — place  ·  1 torch  2 campfire  3 wall  ·  B — done';
  let bush = null;
  let bd = C.INTERACT_RANGE;
  for (const b of w.bushes) {
    if (b.berries <= 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bd) { bush = b; bd = d; }
  }
  if (bush) return 'E — pick berries';
  if (dist(p.x, p.y, w.beacon.x, w.beacon.y) < 130) {
    if (!w.beacon.fueled) return `E — fuel beacon (${C.BEACON_WOOD} wood)`;
    if (!w.beacon.lit) return w.phase === 'night' ? 'E — LIGHT THE BEACON' : 'E — light beacon at night';
  }
  let tree = null;
  let td = C.SWING_RANGE;
  for (const t of w.trees) {
    if (!t.alive) continue;
    const d = dist(p.x, p.y, t.x, t.y);
    if (d < td) { tree = t; td = d; }
  }
  if (tree) return 'Click — chop tree';
  let rock = null;
  let rd = C.SWING_RANGE;
  for (const r of w.rocks) {
    if (!r.alive) continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < rd) { rock = r; rd = d; }
  }
  if (rock) return 'Click — mine stone';
  if (w.phase === 'night') return 'Wolves hunt at night — stay near firelight!';
  return 'WASD — move  ·  Click — chop  ·  E — gather  ·  B — build  ·  Q — eat berry';
}

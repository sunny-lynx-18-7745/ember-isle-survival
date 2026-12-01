// EMBER ISLE — all drawing. Canvas 2D only, no assets, no network.
// Owns the particle system and consumes world `events` each frame.
import { CONFIG as C } from './config.js';
import { daylight, hintFor, nearCampfire } from './world.js';
import { Particles } from './particles.js';

const particles = new Particles(7);
let lastTime = 0;

export function resetParticles(seed) {
  particles.reset(seed);
  lastTime = 0;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(0,0,0,0.55)') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawTerrain(ctx, w, cam, time) {
  // Sea.
  ctx.fillStyle = '#1b6f7a';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const wx = ((i * 317 + time * 12) % 1400) - 60 - cam.x * 0.15;
    const wy = 60 + i * 86 - cam.y * 0.15;
    ctx.beginPath();
    ctx.arc(wx, wy, 26, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Sand ring.
  ctx.fillStyle = '#d9b380';
  ctx.beginPath();
  ctx.ellipse(C.ISLAND_CX - cam.x, C.ISLAND_CY - cam.y, C.ISLAND_RX, C.ISLAND_RY, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass.
  ctx.fillStyle = '#3f7a37';
  ctx.beginPath();
  ctx.ellipse(C.ISLAND_CX - cam.x, C.ISLAND_CY - cam.y, C.GRASS_RX, C.GRASS_RY, 0, 0, Math.PI * 2);
  ctx.fill();
  // Painterly patches + flowers.
  for (const p of w.patches) {
    ctx.fillStyle = p.tone;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(p.x - cam.x, p.y - cam.y, p.r, p.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of w.flowers) {
    ctx.fillStyle = f.c;
    ctx.fillRect(f.x - cam.x - 1.5, f.y - cam.y - 1.5, 3, 3);
  }
  // Wet sand edge.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(C.ISLAND_CX - cam.x, C.ISLAND_CY - cam.y, C.ISLAND_RX - 14, C.ISLAND_RY - 12, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTree(ctx, t, cam, time) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  if (!t.alive) {
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a97c4f';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const sway = Math.sin(time * 0.8 + t.sway) * 2.5;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 4, y - 6, 8, 22);
  ctx.fillStyle = '#2c6b34';
  ctx.beginPath();
  ctx.arc(x + sway, y - 26, 24 * t.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a7d3a';
  ctx.beginPath();
  ctx.arc(x + sway - 8, y - 34, 16 * t.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + sway + 9, y - 32, 14 * t.size, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, r, cam) {
  const x = r.x - cam.x;
  const y = r.y - cam.y;
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = r.rot + (i / 6) * Math.PI * 2;
    const rad = (i % 2 === 0 ? 24 : 17) * r.size;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad * 0.75;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9b9c0';
  ctx.beginPath();
  ctx.ellipse(x - 5, y - 6, 9 * r.size, 5 * r.size, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, b, cam) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.fillStyle = '#2f7a2e';
  ctx.beginPath();
  ctx.arc(x, y - 6, 18 * b.size, 0, Math.PI * 2);
  ctx.arc(x - 12, y + 2, 12 * b.size, 0, Math.PI * 2);
  ctx.arc(x + 12, y + 2, 12 * b.size, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = '#e33e5a';
    for (let i = 0; i < b.berries; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 12, y - 6 + Math.sin(a) * 8, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBeacon(ctx, w, cam, time) {
  const b = w.beacon;
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.fillStyle = '#7d7468';
  ctx.fillRect(x - 26, y - 10, 52, 44);
  ctx.fillStyle = '#9a8f7d';
  ctx.fillRect(x - 22, y - 52, 44, 44);
  ctx.fillStyle = '#6b6156';
  ctx.fillRect(x - 28, y - 64, 56, 14);
  ctx.fillStyle = '#3a332c';
  ctx.fillRect(x - 20, y - 76, 40, 14);
  if (b.lit) {
    const fl = 1 + Math.sin(time * 9) * 0.15;
    const g = ctx.createLinearGradient(x, y - 320, x, y - 60);
    g.addColorStop(0, 'rgba(255,220,120,0)');
    g.addColorStop(1, 'rgba(255,190,80,0.55)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 70);
    ctx.lineTo(x - 8, y - 320);
    ctx.lineTo(x + 8, y - 320);
    ctx.lineTo(x + 26, y - 70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb13d';
    ctx.beginPath();
    ctx.moveTo(x, y - 118 * fl);
    ctx.quadraticCurveTo(x + 16, y - 88, x, y - 66);
    ctx.quadraticCurveTo(x - 16, y - 88, x, y - 118 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(x, y - 100 * fl);
    ctx.quadraticCurveTo(x + 9, y - 82, x, y - 68);
    ctx.quadraticCurveTo(x - 9, y - 82, x, y - 100 * fl);
    ctx.fill();
  } else if (b.fueled) {
    text(ctx, 'READY', x, y - 96, 13, '#ffe9a8', 'center');
  }
}

function flame(ctx, x, y, s, time, seed) {
  const fl = 1 + Math.sin(time * 11 + seed) * 0.18;
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * s * fl);
  ctx.quadraticCurveTo(x + 11 * s, y - 8 * s, x, y + 2);
  ctx.quadraticCurveTo(x - 11 * s, y - 8 * s, x, y - 26 * s * fl);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * s * fl);
  ctx.quadraticCurveTo(x + 6 * s, y - 4 * s, x, y + 2);
  ctx.quadraticCurveTo(x - 6 * s, y - 4 * s, x, y - 16 * s * fl);
  ctx.fill();
}

function drawCampfire(ctx, f, cam, time) {
  const x = f.x - cam.x;
  const y = f.y - cam.y;
  ctx.fillStyle = '#8d8d94';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 17, y + Math.sin(a) * 11, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 3);
  ctx.lineTo(x + 10, y + 3);
  ctx.moveTo(x + 10, y - 3);
  ctx.lineTo(x - 10, y + 3);
  ctx.stroke();
  flame(ctx, x, y - 2, 1, time, f.x);
}

function drawTorch(ctx, t, cam, time) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 12);
  ctx.lineTo(x, y - 8);
  ctx.stroke();
  flame(ctx, x, y - 8, 0.55, time, t.x);
}

function drawWall(ctx, wl, cam) {
  const x = wl.x - cam.x;
  const y = wl.y - cam.y;
  ctx.fillStyle = '#8a6136';
  ctx.fillRect(x - 20, y - 26, 40, 30);
  ctx.fillStyle = '#a97c4f';
  ctx.fillRect(x - 20, y - 26, 40, 7);
  ctx.fillRect(x - 20, y - 2, 40, 6);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 13, y - 26);
    ctx.lineTo(x + i * 13, y + 4);
    ctx.stroke();
  }
}

function drawWolf(ctx, wolf, cam, time) {
  const x = wolf.x - cam.x;
  const y = wolf.y - cam.y;
  const s = wolf.alpha ? 1.35 : 1;
  const bob = Math.sin(time * 7 + wolf.seedOff) * 1.5;
  ctx.fillStyle = '#23232e';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 24 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 22 * s, y - 4 + bob, 10 * s, 6 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Head + ears, facing the player is approximated by facing left/right.
  const dir = wolf.x < 1200 ? 1 : -1;
  ctx.beginPath();
  ctx.arc(x + 20 * s * dir, y - 6 + bob, 11 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 14 * s * dir, y - 14 + bob);
  ctx.lineTo(x + 18 * s * dir, y - 24 + bob);
  ctx.lineTo(x + 22 * s * dir, y - 13 + bob);
  ctx.closePath();
  ctx.fill();
  if (wolf.alpha) {
    ctx.fillStyle = '#7a1f1f';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 12 + bob);
    ctx.lineTo(x, y - 26 + bob);
    ctx.lineTo(x + 6, y - 12 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Ember eyes.
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(x + 22 * s * dir, y - 8 + bob, 2.4, 0, Math.PI * 2);
  ctx.arc(x + 15 * s * dir, y - 8 + bob, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // HP ticks when hurt.
  if (wolf.hp < wolf.maxHp) {
    bar(ctx, x - 18, y - 34 + bob, 36, 5, wolf.hp / wolf.maxHp, '#e33e5a');
  }
}

function drawPlayer(ctx, w, cam, time) {
  const p = w.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(time * 12) * 2 : Math.sin(time * 2) * 1;
  const dir = Math.cos(p.facing) >= 0 ? 1 : -1;
  // Lantern glow.
  const g = ctx.createRadialGradient(x + 16 * dir, y - 8, 2, x + 16 * dir, y - 8, 42);
  g.addColorStop(0, 'rgba(255,200,90,0.5)');
  g.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x + 16 * dir, y - 8, 42, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#2e5d54';
  ctx.beginPath();
  ctx.moveTo(x, y - 30 + bob);
  ctx.quadraticCurveTo(x - 15, y + 12, x - 9, y + 14);
  ctx.lineTo(x + 9, y + 14);
  ctx.quadraticCurveTo(x + 15, y + 12, x, y - 30 + bob);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#24463f';
  ctx.beginPath();
  ctx.arc(x, y - 26 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x + 3 * dir, y - 25 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // Lantern.
  ctx.fillStyle = '#ffb13d';
  ctx.beginPath();
  ctx.arc(x + 16 * dir, y - 8 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10 * dir, y - 14 + bob);
  ctx.lineTo(x + 16 * dir, y - 8 + bob);
  ctx.stroke();
  // Axe swing arc.
  if (p.swingAnim > 0) {
    const a0 = p.facing - 1.1;
    const a1 = p.facing + 1.1;
    const prog = 1 - p.swingAnim / 0.28;
    const a = a0 + (a1 - a0) * prog;
    const ax = x + Math.cos(a) * 34;
    const ay = y - 12 + Math.sin(a) * 34;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 12, 34, a0, a);
    ctx.stroke();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 16, y - 12 + Math.sin(a) * 16);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.arc(ax, ay, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShip(ctx, w, cam, time) {
  // Rescue ship on the north-eastern sea, visible in the win scene.
  const x = 1950 - cam.x + Math.sin(time * 0.5) * 6;
  const y = 300 - cam.y;
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.moveTo(x - 70, y);
  ctx.lineTo(x + 70, y);
  ctx.lineTo(x + 52, y + 22);
  ctx.lineTo(x - 52, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x - 4, y - 66, 8, 66);
  ctx.fillStyle = '#f2e6c8';
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 62);
  ctx.lineTo(x + 4, y - 12);
  ctx.lineTo(x + 52, y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e33e5a';
  ctx.fillRect(x + 4, y - 62, 26, 14);
}

function drawNight(ctx, w, cam) {
  const dl = daylight(w);
  if (dl >= 0.98) return;
  const ov = document.createElement('canvas');
  ov.width = C.VIEW_W;
  ov.height = C.VIEW_H;
  const o = ov.getContext('2d');
  const alpha = w.phase === 'dusk' ? 0.45 : 0.78;
  o.fillStyle = w.phase === 'dusk' ? `rgba(20,16,60,${alpha})` : `rgba(6,10,38,${alpha})`;
  o.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  o.globalCompositeOperation = 'destination-out';
  const holes = [];
  holes.push({ x: w.player.x - cam.x, y: w.player.y - cam.y, r: C.LANTERN_LIGHT_R + 40 });
  for (const f of w.campfires) holes.push({ x: f.x - cam.x, y: f.y - cam.y, r: C.CAMPFIRE_LIGHT_R + 50 });
  for (const t of w.torches) holes.push({ x: t.x - cam.x, y: t.y - cam.y, r: C.TORCH_LIGHT_R + 40 });
  if (w.beacon.lit) holes.push({ x: w.beacon.x - cam.x, y: w.beacon.y - cam.y, r: 320 });
  for (const h of holes) {
    const g = o.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.beginPath();
    o.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    o.fill();
  }
  ctx.drawImage(ov, 0, 0);
  // Warm dusk wash.
  if (w.phase === 'dusk') {
    ctx.fillStyle = 'rgba(255,110,40,0.10)';
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  }
}

function drawHUD(ctx, w, screen) {
  const p = w.player;
  ctx.fillStyle = 'rgba(8,18,26,0.55)';
  rr(ctx, 14, 12, 300, 86, 10);
  ctx.fill();
  text(ctx, '♥', 28, 36, 20, '#ff5a6e');
  bar(ctx, 52, 24, 200, 16, p.hp / C.HP_MAX, '#e33e5a');
  text(ctx, `${Math.ceil(p.hp)}`, 258, 33, 14, '#ffffff', 'left');
  text(ctx, '●', 28, 62, 18, '#ff9a3d');
  bar(ctx, 52, 50, 200, 16, p.hunger / C.HUNGER_MAX, '#ff9a3d');
  text(ctx, `${Math.ceil(p.hunger)}`, 258, 59, 14, '#ffffff', 'left');
  bar(ctx, 52, 74, 200, 6, p.stamina / C.STAMINA_MAX, '#9ed65a');

  // Day / night dial, top centre.
  const cx = C.VIEW_W / 2;
  ctx.fillStyle = 'rgba(8,18,26,0.55)';
  ctx.beginPath();
  ctx.arc(cx, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, 44, 30, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7fa8e0';
  ctx.beginPath();
  ctx.arc(cx, 44, 30, 0, Math.PI);
  ctx.stroke();
  const frac = w.t / C.DAY_LEN;
  const ang = Math.PI + frac * Math.PI;
  const sx = cx + Math.cos(ang) * 30;
  const sy = 44 + Math.sin(ang) * 30;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.fill();
  const mx = cx - Math.cos(ang) * 30;
  const my = 44 - Math.sin(ang) * 30;
  ctx.fillStyle = '#dfe8f5';
  ctx.beginPath();
  ctx.arc(mx, my, 6, 0, Math.PI * 2);
  ctx.fill();
  const hour = Math.floor((6 + (w.t / C.DAY_LEN) * 24) % 24);
  const min = Math.floor((((6 + (w.t / C.DAY_LEN) * 24) % 1) * 60));
  text(ctx, `Day ${w.day}`, cx, 88, 18, '#ffffff', 'center');
  text(ctx, `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}  ·  ${w.phase}`, cx, 110, 14, '#cfe3ea', 'center');

  // Score, top right.
  ctx.fillStyle = 'rgba(8,18,26,0.55)';
  rr(ctx, C.VIEW_W - 264, 12, 250, 86, 10);
  ctx.fill();
  text(ctx, `Score  ${w.score}`, C.VIEW_W - 28, 36, 20, '#ffffff', 'right');
  text(ctx, `Night ${Math.min(w.day, 3)}/3  ·  Wolves ${w.wolves.length}`, C.VIEW_W - 28, 62, 15, '#ffd94d', 'right');
  text(ctx, `Repelled ${w.wolvesRepelled}`, C.VIEW_W - 28, 84, 13, '#cfe3ea', 'right');

  // Hotbar, bottom centre.
  const slots = [
    { label: 'Wood', n: p.wood, color: '#a97c4f', glyph: '▬' },
    { label: 'Stone', n: p.stone, color: '#b9b9c0', glyph: '◆' },
    { label: 'Berry', n: p.berry, color: '#e33e5a', glyph: '●' },
    { label: 'Torch', n: '1w', color: '#ffb13d', glyph: '♦' },
    { label: 'Fire', n: '5w+3s', color: '#ff8c1a', glyph: '▲' },
  ];
  const bw = 62;
  const bx = (C.VIEW_W - slots.length * (bw + 8)) / 2;
  const by = C.VIEW_H - 66;
  slots.forEach((s, i) => {
    const x = bx + i * (bw + 8);
    ctx.fillStyle = p.hotbar === i ? 'rgba(255,209,77,0.9)' : 'rgba(8,18,26,0.65)';
    rr(ctx, x, by, bw, 54, 8);
    ctx.fill();
    ctx.strokeStyle = p.hotbar === i ? '#ffd14d' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    rr(ctx, x, by, bw, 54, 8);
    ctx.stroke();
    text(ctx, s.glyph, x + bw / 2, by + 16, 16, s.color, 'center');
    text(ctx, s.label, x + bw / 2, by + 36, 11, '#ffffff', 'center');
    text(ctx, String(s.n), x + bw / 2, by + 48, 11, '#ffd94d', 'center');
  });

  // Contextual hint, bottom left.
  text(ctx, hintFor(w), 16, C.VIEW_H - 18, 14, '#ffffff');
  // Transient message banner.
  if (w.messageT > 0 && w.message) {
    ctx.fillStyle = 'rgba(8,18,26,0.7)';
    const tw = ctx.measureText(w.message).width;
    rr(ctx, (C.VIEW_W - tw - 40) / 2, 132, tw + 40, 34, 8);
    ctx.fill();
    text(ctx, w.message, C.VIEW_W / 2, 150, 15, '#ffe9a8', 'center');
  }
  // Night warning banner.
  if (w.phase === 'night' && screen === 'playing' && w.wolves.length > 0) {
    text(ctx, 'Night falls — the wolves are coming', C.VIEW_W / 2, 176, 16, '#ffb13d', 'center', '800');
  }
}

function overlay(ctx, title, lines, accent, alpha = 0.72) {
  ctx.fillStyle = `rgba(6,14,22,${alpha})`;
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  text(ctx, title, C.VIEW_W / 2, 250, 64, accent, 'center', '800');
  lines.forEach((ln, i) => {
    text(ctx, ln, C.VIEW_W / 2, 330 + i * 34, 19, '#e8f0f2', 'center', ln.bold ? '800' : '400');
  });
}

export function draw(ctx, w, cam, screen, events, time, opts = {}) {
  const frozen = !!opts.frozen;
  const dt = frozen ? 0 : Math.max(0, Math.min(0.1, time - lastTime));
  lastTime = time;

  // Consume events -> particles + (audio is driven by main.js).
  for (const e of events) {
    if (e.type === 'chop' || e.type === 'hit') particles.chips(e.x, e.y);
    else if (e.type === 'fell') particles.burst(e.x, e.y, e.what === 'tree' ? '#a97c4f' : '#8d8d94', 14);
    else if (e.type === 'pick') particles.burst(e.x, e.y, '#e33e5a', 10);
    else if (e.type === 'build') particles.burst(e.x, e.y, '#ffd94d', 12);
    else if (e.type === 'bite') particles.burst(e.x, e.y, '#e33e5a', 10);
    else if (e.type === 'wolfDown') particles.burst(e.x, e.y, '#23232e', 16);
    else if (e.type === 'beaconLit') particles.embers(w.beacon.x, w.beacon.y - 70, 40);
    else if (e.type === 'eat') particles.burst(e.x, e.y, '#ff9a3d', 8);
  }
  // Ambient particles: campfire smoke, beacon embers, falling leaves.
  if (!frozen) {
    for (const f of w.campfires) particles.smoke(f.x, f.y - 14, dt);
    if (w.beacon.lit) particles.embers(w.beacon.x, w.beacon.y - 70, dt);
    particles.leaves(dt, time);
  }
  if (!frozen) particles.update(dt);

  drawTerrain(ctx, w, cam, time);
  if (w.won) drawShip(ctx, w, cam, time);

  // Depth-sorted world objects.
  const items = [];
  for (const t of w.trees) items.push({ y: t.y, f: () => drawTree(ctx, t, cam, time) });
  for (const r of w.rocks) items.push({ y: r.y, f: () => drawRock(ctx, r, cam) });
  for (const b of w.bushes) items.push({ y: b.y, f: () => drawBush(ctx, b, cam) });
  for (const f of w.campfires) items.push({ y: f.y, f: () => drawCampfire(ctx, f, cam, time) });
  for (const t of w.torches) items.push({ y: t.y, f: () => drawTorch(ctx, t, cam, time) });
  for (const wl of w.walls) items.push({ y: wl.y, f: () => drawWall(ctx, wl, cam) });
  for (const wolf of w.wolves) items.push({ y: wolf.y, f: () => drawWolf(ctx, wolf, cam, time) });
  items.push({ y: w.player.y, f: () => drawPlayer(ctx, w, cam, time) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.f();
  drawBeacon(ctx, w, cam, time);

  // Build ghost preview.
  if (w.build.active && screen === 'playing') {
    const b = w.build;
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = b.ok ? '#9ed65a' : '#e33e5a';
    ctx.beginPath();
    ctx.arc(b.gx - cam.x, b.gy - cam.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, b.kind === 'torch' ? 'TORCH (1 wood)' : b.kind === 'campfire' ? 'CAMPFIRE (5 wood + 3 stone)' : 'WALL (4 wood)',
      b.gx - cam.x, b.gy - cam.y - 34, 13, b.ok ? '#9ed65a' : '#ff8a8a', 'center');
  }

  particles.draw(ctx, cam);
  drawNight(ctx, w, cam);
  drawHUD(ctx, w, screen);

  if (screen === 'title') {
    overlay(ctx, 'EMBER ISLE', [
      { toString: () => 'Survive three nights on a drowned ember isle.' },
      { toString: () => 'Gather wood, stone and berries. Build fire. Light the beacon. Go home.' },
      { toString: () => 'WASD move · Shift run · Click chop / fight · E gather · Q eat berry' },
      { toString: () => 'B build (1 torch · 2 campfire · 3 wall) · P pause · M sound' },
      { toString: () => 'Press Enter or click to start', bold: true },
    ].map((o) => o.toString()), '#ffb13d');
    // Title screen shows the island behind the overlay: nothing else needed.
  } else if (screen === 'paused') {
    overlay(ctx, 'PAUSED', ['The isle waits. Press P to keep surviving.'], '#cfe3ea');
  } else if (screen === 'lost') {
    overlay(ctx, 'THE ISLE KEEPS YOU', [
      `You survived ${w.nightsSurvived} night${w.nightsSurvived === 1 ? '' : 's'} · repelled ${w.wolvesRepelled} wolves · gathered ${w.resourcesGathered} resources`,
      `Score: ${w.score}`,
      'Press Enter to try again',
    ], '#e33e5a');
  } else if (screen === 'won') {
    overlay(ctx, 'RESCUED!', [
      `Three nights survived · ${w.wolvesRepelled} wolves repelled · ${w.resourcesGathered} resources gathered`,
      `Final score: ${w.score}`,
      'The ship carries Wren home. Press Enter to play again',
    ], '#ffd94d', 0.45);
  }
}

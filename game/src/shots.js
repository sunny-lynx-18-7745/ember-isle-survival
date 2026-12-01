// EMBER ISLE — deterministic screenshot scenes (?shot=<name>&seed=7).
// Each scene stages the world directly (no simulated play) so two runs of the
// same shot render the same frame.
export const SHOTS = [
  { name: '1-day.jpg', query: '?shot=day&seed=7' },
  { name: '2-night.jpg', query: '?shot=night&seed=7' },
  { name: '3-build.jpg', query: '?shot=build&seed=7' },
  { name: '4-beacon.jpg', query: '?shot=beacon&seed=7' },
];

function nearestTree(w, x, y) {
  let best = null;
  let bd = 1e9;
  for (const t of w.trees) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bd) { best = t; bd = d; }
  }
  return best;
}
function nearestBush(w, x, y) {
  let best = null;
  let bd = 1e9;
  for (const b of w.bushes) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bd) { best = b; bd = d; }
  }
  return best;
}

// Stage one scene. Returns the camera target {x, y} (world coords of the
// viewport's top-left corner) or null to keep the player-following camera.
export function applyShot(w, name) {
  const p = w.player;
  w.shot = name;
  if (name === 'day') {
    // COVER: bright day, chopping a tree, campfire + smoke, berry bush,
    // a wolf lurking at the forest edge, sea + beach in frame, full HUD.
    w.day = 1;
    w.t = 45;
    w.phase = 'day';
    p.x = 1150; p.y = 980;
    p.wood = 6; p.stone = 4; p.berry = 5;
    p.hp = 96; p.hunger = 88; p.stamina = 82;
    p.swingAnim = 0.2;
    const tree = nearestTree(w, p.x, p.y - 60);
    p.facing = Math.atan2(tree.y - p.y, tree.x - p.x);
    w.campfires.push({ x: 1030, y: 1060, r: 16 });
    const bush = nearestBush(w, 1290, 1080);
    bush.berries = 3;
    w.wolves.push({
      x: 1450, y: 760, r: 16, hp: 3, maxHp: 3, speed: 122,
      alpha: false, biteCd: 0, state: 'hunt', seedOff: 1.3,
    });
    w.score = 120;
    w.resourcesGathered = 12;
    return { x: 640, y: 620 };
  }
  if (name === 'night') {
    // Night: campfire + torch light pools, 3 ember-eyed wolves closing in,
    // moon up, hunger lower, player by the fire.
    w.day = 1;
    w.t = 150;
    w.phase = 'night';
    p.x = 1180; p.y = 1000;
    p.wood = 9; p.stone = 2; p.berry = 3;
    p.hp = 78; p.hunger = 54; p.stamina = 60;
    p.facing = -Math.PI / 2;
    w.campfires.push({ x: 1120, y: 1080, r: 16 });
    w.torches.push({ x: 1260, y: 940, r: 10 });
    w.torches.push({ x: 1080, y: 940, r: 10 });
    const spots = [[1330, 860], [1010, 880], [1240, 800]];
    spots.forEach(([x, y], i) => w.wolves.push({
      x, y, r: 16, hp: 3, maxHp: 3, speed: 122,
      alpha: false, biteCd: 0, state: 'hunt', seedOff: i * 1.7,
    }));
    w.score = 1150;
    w.resourcesGathered = 19;
    w.nightsSurvived = 0;
    return { x: 620, y: 640 };
  }
  if (name === 'build') {
    // Dusk: build mode, ghost wall beside the campfire, stocked inventory.
    w.day = 2;
    w.t = 112;
    w.phase = 'dusk';
    p.x = 1150; p.y = 1000;
    p.wood = 12; p.stone = 8; p.berry = 5;
    p.hp = 100; p.hunger = 76; p.stamina = 90;
    p.hotbar = 0;
    p.facing = -Math.PI / 2;
    w.campfires.push({ x: 1100, y: 1080, r: 16 });
    w.build.active = true;
    w.build.kind = 'wall';
    w.build.gx = 1240;
    w.build.gy = 1080;
    w.build.ok = true;
    w.score = 2340;
    w.resourcesGathered = 27;
    w.nightsSurvived = 1;
    return { x: 620, y: 640 };
  }
  if (name === 'beacon') {
    // Dawn of day 4: beacon blazing, rescue ship on the sea, RESCUED banner.
    w.day = 4;
    w.t = 6;
    w.phase = 'day';
    w.beacon.fueled = true;
    w.beacon.lit = true;
    w.won = true;
    w.over = true;
    p.x = 1200; p.y = 480;
    p.wood = 0; p.stone = 1; p.berry = 2;
    p.hp = 64; p.hunger = 41; p.stamina = 55;
    p.facing = -Math.PI / 2;
    w.campfires.push({ x: 1080, y: 560, r: 16 });
    w.wolvesRepelled = 6;
    w.resourcesGathered = 41;
    w.nightsSurvived = 3;
    w.score = 3000 + 6 * 150 + 41 * 10 + 1450;
    return { x: 760, y: 0 };
  }
  return null;
}

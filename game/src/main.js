// EMBER ISLE — entry point (full version).
// Loop 60 Hz, screens (title/play/pause/won/lost), shot mode for the four
// deterministic screenshots (?shot=day|night|build|beacon&seed=7), audio,
// and a debug handle (window.__ember) for CDP play-tests.
import { CONFIG as C } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { Input } from './input.js';
import { draw, resetParticles } from './render.js';
import { Sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const SHOT_MODE = !!shotName;

const world = createWorld(seed);
const input = new Input();
input.attach(canvas);
const sfx = new Sfx();

let screen = 'title'; // title | playing | paused | won | lost
let cam = { x: world.player.x - C.VIEW_W / 2, y: world.player.y - C.VIEW_H / 2 };
let last = performance.now();
let buildToggleQueued = false;
const SHOT_TIME = 12.5; // frozen clock for deterministic screenshots

if (SHOT_MODE) {
  const target = applyShot(world, shotName);
  if (target) cam = { x: target.x, y: target.y };
  resetParticles(seed);
  // Settle the world: run 30 fixed ticks so wolves/particles exist, then freeze.
  for (let i = 0; i < 30; i++) {
    stepWorld(world, 1 / 60, {
      mx: 0, my: 0, run: false, swing: false, interact: false, eat: false,
      place: false, buildToggle: false, buildKind: null, hotbar: null,
      mouseWX: world.player.x, mouseWY: world.player.y,
    }, []);
    // Re-freeze staged time: shots stage t/day/phase directly.
    world.t = applyShotT(world, shotName);
    world.phase = world.t < 100 ? 'day' : world.t < 120 ? 'dusk' : 'night';
  }
  screen = world.won ? 'won' : 'playing';
  // Warm-up draws at fixed times so smoke/embers/leaves exist deterministically.
  for (let k = 0; k < 5; k++) draw(ctx, world, cam, screen, [], SHOT_TIME + k * 0.3);
  // Final frame: restore the mid-swing pose and wood chips for the day cover.
  if (shotName === 'day') {
    world.player.swingAnim = 0.2;
    const tree = world.trees.find((t) => t.alive);
    draw(ctx, world, cam, screen, [{ type: 'chop', x: world.player.x + 40, y: world.player.y - 30 }], SHOT_TIME + 1.5, { frozen: true });
  } else {
    draw(ctx, world, cam, screen, [], SHOT_TIME + 1.5, { frozen: true });
  }
  window.__ember = { world, screen, shot: shotName };
} else {
  input.onKey = (code) => {
    if (code === 'Enter' && screen === 'title') { screen = 'playing'; sfx.ensure(); }
    else if (code === 'Enter' && (screen === 'won' || screen === 'lost')) location.reload();
    else if (code === 'KeyP' && (screen === 'playing' || screen === 'paused')) {
      screen = screen === 'playing' ? 'paused' : 'playing';
    } else if (code === 'KeyM') {
      sfx.muted = !sfx.muted;
      world.muted = sfx.muted;
    } else if (code === 'KeyB' && screen === 'playing') {
      // B enters build mode; B again while building cycles the structure.
      if (!world.build.active) buildToggleQueued = true;
      else world.build.kind = world.build.kind === 'torch' ? 'campfire'
        : world.build.kind === 'campfire' ? 'wall' : 'torch';
    }
  };
  requestAnimationFrame(frame);
}

function applyShotT(w, name) {
  // Keep the staged clock: the shot scenes set t directly; stepWorld would
  // advance it, so restore it after each settle tick.
  return name === 'day' ? 45 : name === 'night' ? 150 : name === 'build' ? 112 : 6;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const events = [];
  if (screen === 'playing') {
    const mv = input.moveVector();
    const mw = { x: cam.x + input.mouseX, y: cam.y + input.mouseY };
    const inBuild = world.build.active;
    stepWorld(world, dt, {
      mx: mv.x, my: mv.y, run: input.run,
      swing: input.clicked && !inBuild,
      interact: input.pressed('KeyE'),
      eat: input.pressed('KeyQ'),
      place: input.clicked && inBuild,
      buildToggle: buildToggleQueued,
      buildKind: inBuild
        ? (input.pressed('Digit1') ? 'torch' : input.pressed('Digit2') ? 'campfire' : input.pressed('Digit3') ? 'wall' : null)
        : null,
      hotbar: !inBuild
        ? (input.pressed('Digit1') ? 0 : input.pressed('Digit2') ? 1 : input.pressed('Digit3') ? 2 : input.pressed('Digit4') ? 3 : input.pressed('Digit5') ? 4 : null)
        : null,
      mouseWX: mw.x, mouseWY: mw.y,
    }, events);
    for (const e of events) sfx.playEvent(e);
    if (world.won) screen = 'won';
    if (world.lost) screen = 'lost';
  }
  // Camera follows the player, clamped to the world.
  cam.x += ((world.player.x - C.VIEW_W / 2) - cam.x) * 0.12;
  cam.y += ((world.player.y - C.VIEW_H / 2) - cam.y) * 0.12;
  cam.x = Math.max(0, Math.min(C.WORLD_W - C.VIEW_W, cam.x));
  cam.y = Math.max(0, Math.min(C.WORLD_H - C.VIEW_H, cam.y));
  draw(ctx, world, cam, screen, events, now / 1000);
  buildToggleQueued = false;
  input.endFrame();
  requestAnimationFrame(frame);
}

if (!SHOT_MODE) {
  window.__ember = {
    world,
    get screen() { return screen; },
    start() { screen = 'playing'; },
    teleport(x, y) { world.player.x = x; world.player.y = y; },
    setTime(t, day) { world.t = t; if (day) world.day = day; },
    give(wood, stone, berry) {
      world.player.wood += wood || 0;
      world.player.stone += stone || 0;
      world.player.berry += berry || 0;
    },
  };
}

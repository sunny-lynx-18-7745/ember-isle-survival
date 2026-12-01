// EMBER ISLE — tiny particle system, seeded so screenshots repeat.
import { makeRng } from './random.js';

export class Particles {
  constructor(seed = 7) {
    this.reset(seed);
  }

  reset(seed) {
    this.rng = makeRng(seed);
    this.list = [];
    this.smokeAcc = 0;
    this.emberAcc = 0;
    this.leafAcc = 0;
  }

  add(x, y, vx, vy, life, size, color, grav = 0) {
    this.list.push({ x, y, vx, vy, life, maxLife: life, size, color, grav });
  }

  chips(x, y) {
    for (let i = 0; i < 8; i++) {
      this.add(x, y, this.rng.range(-70, 70), this.rng.range(-110, -20), this.rng.range(0.3, 0.6), this.rng.range(2, 4), '#a97c4f', 260);
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.angle();
      const sp = this.rng.range(30, 130);
      this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, this.rng.range(0.3, 0.7), this.rng.range(2, 5), color, 120);
    }
  }

  smoke(x, y, dt) {
    this.smokeAcc += dt;
    while (this.smokeAcc > 0.35) {
      this.smokeAcc -= 0.35;
      this.add(x + this.rng.range(-4, 4), y, this.rng.range(-6, 6), this.rng.range(-46, -30), this.rng.range(1.4, 2.2), this.rng.range(5, 9), 'rgba(200,200,200,0.5)');
    }
  }

  embers(x, y, dt) {
    this.emberAcc += dt;
    while (this.emberAcc > 0.12) {
      this.emberAcc -= 0.12;
      this.add(x + this.rng.range(-14, 14), y, this.rng.range(-8, 8), this.rng.range(-70, -40), this.rng.range(0.8, 1.6), this.rng.range(2, 4), '#ffb13d');
    }
  }

  leaves(dt, time) {
    this.leafAcc += dt;
    while (this.leafAcc > 0.5) {
      this.leafAcc -= 0.5;
      this.add(this.rng.range(200, 2200), this.rng.range(200, 1400), this.rng.range(-14, -4), this.rng.range(8, 20), this.rng.range(2, 4), this.rng.range(2, 4), '#6b8f3e');
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx, cam) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - cam.x - p.size / 2, p.y - cam.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

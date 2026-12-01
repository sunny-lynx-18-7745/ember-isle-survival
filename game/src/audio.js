// EMBER ISLE — synthesized WebAudio SFX. No audio files, no network.
// Every call is guarded: in headless / file:// contexts the AudioContext may
// not exist, and the game must keep working silently.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || this.muted) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch { /* silent */ }
  }

  noise(dur, vol = 0.08) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(g).connect(ctx.destination);
      src.start();
    } catch { /* silent */ }
  }

  chop() { this.noise(0.07, 0.14); this.tone(140, 0.08, 'triangle', 0.1, 70); }
  fell() { this.noise(0.25, 0.12); this.tone(90, 0.25, 'triangle', 0.1, 45); }
  pick() { this.tone(660, 0.09, 'sine', 0.1, 990); }
  eat() { this.noise(0.09, 0.1); this.tone(300, 0.08, 'sine', 0.08, 200); }
  build() { this.tone(220, 0.07, 'square', 0.07); this.tone(330, 0.07, 'square', 0.06); }
  bite() { this.tone(70, 0.3, 'sawtooth', 0.14, 45); }
  wolfDown() { this.tone(500, 0.25, 'sine', 0.1, 180); }
  nightfall() { this.tone(392, 0.5, 'sine', 0.09); this.tone(311, 0.7, 'sine', 0.07); }
  dawn() { this.tone(523, 0.4, 'sine', 0.09); this.tone(659, 0.5, 'sine', 0.08); }
  fuel() { this.noise(0.3, 0.08); }
  beaconLit() { this.noise(0.6, 0.1); this.tone(220, 0.5, 'sine', 0.08, 660); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'sine', 0.1), i * 140)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'sine', 0.09), i * 170)); }

  playEvent(e) {
    if (this.muted) return;
    switch (e.type) {
      case 'chop': case 'hit': this.chop(); break;
      case 'fell': this.fell(); break;
      case 'pick': this.pick(); break;
      case 'eat': this.eat(); break;
      case 'build': this.build(); break;
      case 'bite': this.bite(); break;
      case 'wolfDown': this.wolfDown(); break;
      case 'nightfall': this.nightfall(); break;
      case 'dawn': this.dawn(); break;
      case 'fuel': this.fuel(); break;
      case 'beaconLit': this.beaconLit(); break;
      case 'win': this.win(); break;
      case 'lose': this.lose(); break;
      default: break;
    }
  }
}

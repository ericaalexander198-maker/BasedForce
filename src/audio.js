export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(on) {
    this.enabled = on;
  }

  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'square', gain = 0.05, slide = 0) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  shoot() { this.tone(720, 0.05, 'square', 0.025, -180); }
  hit() { this.tone(180, 0.08, 'sawtooth', 0.04, -80); }
  explode() { this.tone(90, 0.22, 'sawtooth', 0.07, -50); }
  gift() { this.tone(880, 0.12, 'triangle', 0.05, 220); }
  ui() { this.tone(520, 0.07, 'triangle', 0.04); }
  hurt() { this.tone(140, 0.16, 'square', 0.06, -60); }
  win() {
    this.tone(523, 0.12, 'triangle', 0.05);
    setTimeout(() => this.tone(659, 0.12, 'triangle', 0.05), 110);
    setTimeout(() => this.tone(784, 0.2, 'triangle', 0.05), 220);
  }
  lose() { this.tone(220, 0.35, 'sawtooth', 0.06, -140); }
  checkin() { this.tone(640, 0.1, 'triangle', 0.05, 160); }
}

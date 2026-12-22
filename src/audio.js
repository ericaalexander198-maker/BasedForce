const MENU_MELODY = [392, 494, 587, 494, 440, 523, 659, 523, 392, 440, 494, 587, 659, 587, 523, 440];
const COMBAT_MELODY = [330, 392, 494, 392, 440, 523, 587, 523, 330, 370, 440, 494, 587, 659, 587, 494];
const BASS = [98, 98, 110, 110, 123, 123, 87, 87];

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

  noise(dur, gain = 0.03, hp = 800) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hp;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + dur);
  }

  shoot(skinId = 'scout') {
    const id = String(skinId || 'scout');
    if (id === 'vanguard') {
      this.tone(540, 0.045, 'square', 0.022, -90);
      setTimeout(() => this.tone(610, 0.04, 'square', 0.018, -70), 28);
      return;
    }
    if (id === 'eclipse') {
      this.tone(1180, 0.035, 'sine', 0.028, -420);
      this.noise(0.03, 0.012, 2400);
      return;
    }
    if (id === 'aurora') {
      this.tone(760, 0.07, 'triangle', 0.03, 180);
      this.tone(1140, 0.05, 'sine', 0.016, 90);
      return;
    }
    if (id === 'titan') {
      this.tone(140, 0.09, 'sawtooth', 0.045, -40);
      this.noise(0.06, 0.02, 400);
      return;
    }
    if (id === 'nova') {
      this.tone(980, 0.04, 'square', 0.02, 260);
      this.tone(1480, 0.06, 'triangle', 0.018, -200);
      return;
    }
    if (id === 'wraith') {
      this.tone(880, 0.08, 'sawtooth', 0.02, -520);
      this.tone(440, 0.05, 'sine', 0.014, -80);
      return;
    }
    if (id === 'helios') {
      this.tone(620, 0.05, 'triangle', 0.028, 340);
      this.noise(0.045, 0.016, 1600);
      return;
    }
    if (id === 'bastion') {
      this.tone(180, 0.05, 'square', 0.034, -30);
      setTimeout(() => this.tone(150, 0.07, 'sawtooth', 0.03, -20), 36);
      return;
    }
    if (id === 'comet') {
      this.tone(420, 0.07, 'sawtooth', 0.026, 480);
      this.noise(0.05, 0.018, 900);
      return;
    }
    this.tone(720, 0.05, 'square', 0.025, -180);
  }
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

export class Music {
  constructor(sfx) {
    this.sfx = sfx;
    this.enabled = true;
    this.mode = 'menu';
    this.timer = null;
    this.step = 0;
    this.master = null;
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.stop();
    else this.start(this.mode);
  }

  ensureMaster() {
    const ctx = this.sfx.ensure();
    if (!ctx) return null;
    if (!this.master || this.master.context !== ctx) {
      this.master = ctx.createGain();
      this.master.gain.value = 0.045;
      this.master.connect(ctx.destination);
    }
    return ctx;
  }

  voice(freq, dur, type, gain, when) {
    const ctx = this.sfx.ctx;
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(gain, when + 0.03);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(amp).connect(this.master);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  tick() {
    if (!this.enabled) return;
    const ctx = this.ensureMaster();
    if (!ctx) return;
    const combat = this.mode === 'combat';
    const melody = combat ? COMBAT_MELODY : MENU_MELODY;
    const beat = combat ? 0.22 : 0.34;
    const now = ctx.currentTime + 0.02;
    const note = melody[this.step % melody.length];
    const bass = BASS[Math.floor(this.step / 2) % BASS.length];
    this.voice(note, beat * 0.9, combat ? 'triangle' : 'sine', combat ? 0.7 : 0.55, now);
    if (this.step % 2 === 0) this.voice(bass, beat * 1.6, 'sine', 0.8, now);
    if (combat && this.step % 4 === 0) this.voice(note * 1.5, beat * 0.4, 'square', 0.12, now);
    this.step += 1;
  }

  start(mode = this.mode) {
    this.mode = mode;
    if (!this.enabled) return;
    this.ensureMaster();
    if (this.timer) return;
    this.tick();
    const interval = () => (this.mode === 'combat' ? 220 : 340);
    const loop = () => {
      if (!this.enabled) {
        this.timer = null;
        return;
      }
      this.tick();
      this.timer = setTimeout(loop, interval());
    };
    this.timer = setTimeout(loop, interval());
  }

  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  setMode(mode) {
    this.mode = mode;
    if (this.enabled) {
      this.stop();
      this.start(mode);
    }
  }
}

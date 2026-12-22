export const SHOT_PROFILES = {
  scout: { pitch: 780, length: 0.055, tone: 'square-fall' },
  vanguard: { pitch: 510, length: 0.13, tone: 'twin-pulse' },
  eclipse: { pitch: 1960, length: 0.028, tone: 'sine-tick' },
  aurora: { pitch: 460, length: 0.16, tone: 'triangle-rise' },
  titan: { pitch: 92, length: 0.24, tone: 'saw-boom' },
  nova: { pitch: 1480, length: 0.09, tone: 'spark-chime' },
  wraith: { pitch: 1680, length: 0.2, tone: 'sine-whistle' },
  helios: { pitch: 280, length: 0.12, tone: 'zap-rise' },
  bastion: { pitch: 118, length: 0.18, tone: 'double-knock' },
  comet: { pitch: 340, length: 0.22, tone: 'rising-whoosh' },
};

function playTone(ctx, dest, freq, dur, type, gain, slide, when) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), when + dur);
  amp.gain.setValueAtTime(gain, when);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(amp).connect(dest);
  osc.start(when);
  osc.stop(when + dur);
}

function playNoise(ctx, dest, dur, gain, hp, when, seed = 1) {
  const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let state = seed >>> 0;
  for (let i = 0; i < frames; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = (state / 0xffffffff) * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = hp;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, when);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(filter).connect(amp).connect(dest);
  src.start(when);
  src.stop(when + dur);
}

export function renderShot(ctx, dest, skinId = 'scout', when = ctx.currentTime) {
  const id = SHOT_PROFILES[skinId] ? skinId : 'scout';
  if (id === 'vanguard') {
    playTone(ctx, dest, 510, 0.05, 'square', 0.045, -40, when);
    playTone(ctx, dest, 640, 0.055, 'square', 0.04, -50, when + 0.07);
    return SHOT_PROFILES[id];
  }
  if (id === 'eclipse') {
    playTone(ctx, dest, 1960, 0.028, 'sine', 0.05, -700, when);
    return SHOT_PROFILES[id];
  }
  if (id === 'aurora') {
    playTone(ctx, dest, 460, 0.16, 'triangle', 0.05, 520, when);
    playTone(ctx, dest, 920, 0.12, 'sine', 0.022, 180, when + 0.02);
    return SHOT_PROFILES[id];
  }
  if (id === 'titan') {
    playTone(ctx, dest, 92, 0.24, 'sawtooth', 0.07, -28, when);
    playNoise(ctx, dest, 0.18, 0.03, 180, when, 11);
    return SHOT_PROFILES[id];
  }
  if (id === 'nova') {
    playTone(ctx, dest, 1480, 0.05, 'square', 0.035, 420, when);
    playTone(ctx, dest, 2220, 0.09, 'triangle', 0.03, -360, when + 0.015);
    return SHOT_PROFILES[id];
  }
  if (id === 'wraith') {
    playTone(ctx, dest, 1680, 0.2, 'sine', 0.045, -1320, when);
    return SHOT_PROFILES[id];
  }
  if (id === 'helios') {
    playTone(ctx, dest, 280, 0.12, 'triangle', 0.05, 1180, when);
    playNoise(ctx, dest, 0.07, 0.02, 2200, when, 23);
    return SHOT_PROFILES[id];
  }
  if (id === 'bastion') {
    playTone(ctx, dest, 118, 0.06, 'square', 0.06, -18, when);
    playTone(ctx, dest, 78, 0.1, 'sawtooth', 0.055, -12, when + 0.08);
    return SHOT_PROFILES[id];
  }
  if (id === 'comet') {
    playTone(ctx, dest, 340, 0.22, 'sawtooth', 0.04, 620, when);
    playNoise(ctx, dest, 0.2, 0.028, 700, when, 37);
    return SHOT_PROFILES[id];
  }
  playTone(ctx, dest, 780, 0.055, 'square', 0.045, -300, when);
  return SHOT_PROFILES.scout;
}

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
    playTone(ctx, ctx.destination, freq, dur, type, gain, slide, ctx.currentTime);
  }

  noise(dur, gain = 0.03, hp = 800) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    playNoise(ctx, ctx.destination, dur, gain, hp, ctx.currentTime);
  }

  shoot(skinId = 'scout') {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    renderShot(ctx, ctx.destination, skinId, ctx.currentTime);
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

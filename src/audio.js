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

function playNoise(ctx, dest, dur, gain, cutoff, when, seed = 1, pass = 'highpass') {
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
  filter.type = pass;
  filter.frequency.value = cutoff;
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

// Combat impacts: soft sine and filtered noise, no buzzing saw or square waves.
export function renderImpact(ctx, dest, kind, when = ctx.currentTime, step = 0) {
  if (kind === 'hit') {
    // A short glassy tick. The pitch steps around so rapid fire doesn't drone.
    const pitch = [1320, 1480, 1175, 1568][step % 4];
    playTone(ctx, dest, pitch, 0.05, 'sine', 0.022, -pitch * 0.45, when);
  } else if (kind === 'explode') {
    playTone(ctx, dest, 160, 0.28, 'sine', 0.11, -115, when);
    playNoise(ctx, dest, 0.3, 0.07, 900, when, 17 + (step % 4), 'lowpass');
    playTone(ctx, dest, 640, 0.12, 'triangle', 0.018, -420, when + 0.015);
  } else if (kind === 'shield') {
    playTone(ctx, dest, 660, 0.2, 'sine', 0.05, 330, when);
    playTone(ctx, dest, 990, 0.24, 'sine', 0.03, 495, when + 0.03);
  } else {
    // Hull hit: a deep thump with a falling energy sweep.
    playTone(ctx, dest, 120, 0.22, 'sine', 0.13, -70, when);
    playTone(ctx, dest, 520, 0.2, 'triangle', 0.035, -380, when);
    playNoise(ctx, dest, 0.12, 0.05, 1400, when, 29, 'lowpass');
  }
}

// Synthwave loop: four-chord progression, 16 steps to the bar. Notes are MIDI numbers.
const CHORDS = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]];
const ARP = [1, 2, 3, 2, 1, 3, 2, 3];
const HOOK = [76, 0, 0, 74, 0, 72, 0, 0, 69, 0, 72, 0, 74, 0, 0, 0];
const hz = (note) => 440 * 2 ** ((note - 69) / 12);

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
  // Many hits can land in the same instant, so each kind has a minimum gap.
  impact(kind, gap = 0) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.lastImpact = this.lastImpact || {};
    const last = this.lastImpact[kind];
    if (last && ctx.currentTime - last.at < gap) return;
    const step = last ? last.step + 1 : 0;
    this.lastImpact[kind] = { at: ctx.currentTime, step };
    renderImpact(ctx, ctx.destination, kind, ctx.currentTime, step);
  }

  hit() { this.impact('hit', 0.09); }
  explode() { this.impact('explode', 0.07); }
  shield() { this.impact('shield'); }
  gift() { this.tone(880, 0.12, 'triangle', 0.05, 220); }
  ui() { this.tone(520, 0.07, 'triangle', 0.04); }
  hurt() { this.impact('hurt'); }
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

  drum(kind, when) {
    const ctx = this.sfx.ctx;
    if (kind === 'kick') playTone(ctx, this.master, 150, 0.14, 'sine', 1.6, -105, when);
    else if (kind === 'snare') {
      playNoise(ctx, this.master, 0.13, 0.55, 1500, when, 5);
      playTone(ctx, this.master, 190, 0.08, 'triangle', 0.5, -80, when);
    } else playNoise(ctx, this.master, 0.035, 0.22, 7000, when, 9);
  }

  tick(when) {
    const combat = this.mode === 'combat';
    const beat = this.stepLength();
    const step = this.step % 16;
    const bar = Math.floor(this.step / 16);
    const chord = CHORDS[bar % CHORDS.length];
    if (step === 0) chord.slice(1).forEach((n) => this.voice(hz(n), beat * 15, 'triangle', 0.16, when));
    this.voice(hz(chord[ARP[step % 8]] + 12), beat * 0.9, 'square', combat ? 0.09 : 0.06, when);
    if (combat) {
      if (step % 2 === 0) this.voice(hz(chord[0] - (step % 4 ? 0 : 12)), beat * 1.5, 'sawtooth', 0.26, when);
      if (step % 4 === 0) this.drum('kick', when);
      if (step % 8 === 4) this.drum('snare', when);
      if (step % 4 === 2) this.drum('hat', when);
      // The lead joins every other four bars so the loop keeps changing.
      if (bar % 8 >= 4 && HOOK[step]) this.voice(hz(HOOK[step]), beat * 2.4, 'sawtooth', 0.14, when);
    } else {
      if (step % 8 === 0) this.voice(hz(chord[0]), beat * 7, 'sine', 0.75, when);
      if (step % 8 === 4) this.drum('hat', when);
    }
    this.step += 1;
  }

  stepLength() {
    return this.mode === 'combat' ? 60 / 126 / 4 : 60 / 92 / 4;
  }

  // Notes are booked slightly ahead on the audio clock so a busy frame cannot upset the rhythm.
  pump() {
    const ctx = this.sfx.ctx;
    if (!this.enabled || !ctx) {
      this.timer = null;
      return;
    }
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.18) {
      this.tick(this.nextTime);
      this.nextTime += this.stepLength();
    }
    this.timer = setTimeout(() => this.pump(), 50);
  }

  start(mode = this.mode) {
    this.mode = mode;
    if (!this.enabled || !this.ensureMaster() || this.timer) return;
    this.step = 0;
    this.nextTime = 0;
    this.pump();
  }

  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  setMode(mode) {
    if (mode === this.mode && this.timer) return;
    this.stop();
    this.mode = mode;
    if (this.enabled) this.start(mode);
  }
}

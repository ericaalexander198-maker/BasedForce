import { clearedLevels } from './campaign.js';
import { runReward } from './rewards.js';
import { BULLET_STYLES, drawBullet, drawGift, drawMissile, drawPowerup, ENEMY_ART } from './art.js';
import { clearSprites, drawGlow, enemySprite, fighterSprite, setSpriteResolution } from './sprites.js';
import { BIOMES, randomMap, buildGround, drawClouds, drawGround } from './scenery.js';
import { Effects } from './fx.js';
import { callAirStrike, drawDroneRotors, drawWarfare, fireEmp, isAirThreat, launcherFire, resetWarfare, updateAirThreat, updateWarfare } from './warfare.js';

const SAM_COLORS = {
  wasp: '#ffe14a',
  cobra: '#ffb14a',
  rook: '#ff7ab0',
  talon: '#ff9a4a',
  falcon: '#ff9f43',
  raptor: '#ff4d2e',
  harrier: '#ff8a5a',
  gale: '#ff6b4a',
  obsidian: '#ffd36a',
  bomber: '#e0b06a',
  warden: '#ff9a6a',
  tempest: '#ff7a45',
  queen: '#e0a0ff',
  dread: '#ff8a3a',
  omen: '#ff6b9a',
  apex: '#ffe7c2',
};

const ENEMY_SHOTS = {
  skitter: { kind: 'orb', color: '#ff5d73', speed: 0.75 },
  lance: { kind: 'beam', color: '#ff8a3a', speed: 0.82 },
  dart: { kind: 'dart', color: '#ffe14a', speed: 0.88 },
  weaver: { kind: 'diamond', color: '#f0c14a', speed: 0.8 },
  spiral: { kind: 'ring', color: '#b57bff', speed: 0.72 },
  mine: { kind: 'star', color: '#ff6b4a', speed: 0.55 },
  bulwark: { kind: 'orb', color: '#ffb08a', speed: 0.75 },
  prism: { kind: 'diamond', color: '#ff6a4a', speed: 0.7 },
  hexwing: { kind: 'shard', color: '#ff4fd8', speed: 0.7 },
  howler: { kind: 'pulse', color: '#ff7a45', speed: 0.8 },
  carrier: { kind: 'orb', color: '#ff8a3a', speed: 0.78 },
  sentinel: { kind: 'beam', color: '#ff5d73', speed: 0.82 },
  razor: { kind: 'shard', color: '#ff4d6d', speed: 0.85 },
  wasp: { kind: 'pellet', color: '#ffd23a', speed: 0.95 },
  viper: { kind: 'dart', color: '#ffd23a', speed: 0.78 },
  talon: { kind: 'shard', color: '#ff7a3a', speed: 0.7 },
  cobra: { kind: 'pulse', color: '#ffb14a', speed: 0.75 },
  rook: { kind: 'diamond', color: '#ff7ab0', speed: 0.78 },
  falcon: { kind: 'dart', color: '#ff9f43', speed: 0.9 },
  hornet: { kind: 'pellet', color: '#ffd000', speed: 1.02 },
  phantom: { kind: 'needle', color: '#e0b0ff', speed: 0.86 },
  striker: { kind: 'beam', color: '#ff8a3a', speed: 0.84 },
  lynx: { kind: 'shard', color: '#ff6b9a', speed: 0.88 },
  kestrel: { kind: 'dart', color: '#ffe14a', speed: 0.92 },
  mantis: { kind: 'needle', color: '#ffd000', speed: 0.8 },
  spectre: { kind: 'ring', color: '#d46bff', speed: 0.68 },
  raptor: { kind: 'shard', color: '#ff4d2e', speed: 0.86 },
  scythe: { kind: 'star', color: '#d46bff', speed: 0.74 },
  bomber: { kind: 'orb', color: '#e0b06a', speed: 0.62 },
  vortex: { kind: 'ring', color: '#c47bff', speed: 0.7 },
  needle: { kind: 'needle', color: '#ffe7c2', speed: 1.08 },
  forge: { kind: 'diamond', color: '#ff8a3a', speed: 0.72 },
  mirage: { kind: 'pulse', color: '#ff6b9a', speed: 0.76 },
  harrier: { kind: 'beam', color: '#ff9f43', speed: 0.8 },
  gunboat: { kind: 'orb', color: '#ff5d3a', speed: 0.6 },
  manta: { kind: 'ring', color: '#3dffe0', speed: 0.72 },
  chopper: { kind: 'pellet', color: '#ffd23a', speed: 0.95 },
  twinfang: { kind: 'beam', color: '#ff6b4a', speed: 0.82 },
  saucer: { kind: 'pulse', color: '#d46bff', speed: 0.7 },
  delta: { kind: 'dart', color: '#ffe14a', speed: 0.95 },
  scorpion: { kind: 'shard', color: '#ff4d6d', speed: 0.8 },
  gale: { kind: 'pellet', color: '#ff7a3a', speed: 0.98 },
  obsidian: { kind: 'star', color: '#ffd36a', speed: 0.7 },
  stealth: { kind: 'needle', color: '#b9a7ff', speed: 0.9 },
  tank: { kind: 'pellet', color: '#f6d36a', speed: 0.88 },
};
import { bossById, bossForLevel, bossPowerCap, bossesForLevel, DIFFICULTY, enemyPoolForLevel, formationSlots, isBossType, isGroundEnemyType, levelConfig, splitGiftBudget, wavePatternFor, waveProgress, waveSizeFor } from './levels.js';
import {
  ALLY_TIME,
  ALLY_WAIT,
  FIGHTER_SIZE_MULTIPLIER,
  MAX_DT,
  PLAYER_SHOT,
  PLAYER_FIRE_INTERVAL,
  QUAKE_TIME,
  QUANTUM_TIME,
  QUANTUM_WAIT,
  SQUAD_MIN_AIR,
  combatPace,
  approach,
  bossHp as bossHitPoints,
  clamp,
  enemyHp as enemyHitPoints,
} from './combat-config.js';
import { fireModeById, skinById } from './save.js';
import { AFTERBURN_STEP, ALLY_DAMAGE, ALLY_INTERVAL, HULL_PER_LEVEL, RAPID_BONUS, SAM_DAMAGE, WINGMAN_DAMAGE, WINGMAN_INTERVAL, fireStats, powerRatio, starterDps } from './stats.js';

function planGiftDrops(count, waves) {
  const span = Math.max(1, waves + 1);
  const plan = [];
  for (let i = 0; i < count; i += 1) {
    const wave = 1 + Math.min(span - 1, Math.floor((i * span) / count + Math.random() * 0.85));
    plan.push({
      wave,
      delay: 0.8 + Math.random() * 1.8,
    });
  }
  return plan;
}

const DROP_KINDS = ['shield', 'lane', 'repair', 'bomb', 'rapid', 'speed', 'pierce', 'cloak', 'overdrive', 'nova', 'magnet'];
const DROP_LABELS = {
  shield: 'Shield',
  lane: 'Lane boost',
  repair: 'Repair',
  bomb: 'Bomb',
  rapid: 'Rapid',
  speed: 'Speed burst',
  pierce: 'Pierce shots',
  cloak: 'Cloak',
  overdrive: 'Overdrive',
  nova: 'Nova pulse',
  magnet: 'Magnet field',
};

function drawTurret(ctx, enemy) {
  const scale = enemy.scale || 1.4;
  ctx.save();
  ctx.translate(enemy.x, enemy.y - 6);
  ctx.rotate(enemy.aim);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#263237';
  ctx.fillRect(2, -2.4, 24, 4.8);
  ctx.fillStyle = '#d7e0d4';
  ctx.fillRect(12, -1.2, 14, 2.4);
  ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : (enemy.type === 'tower' ? '#c2604f' : '#657d69');
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (enemy.tankMuzzle > 0) drawGlow(ctx, '#ffdd66', enemy.x + Math.cos(enemy.aim) * 27 * scale, enemy.y - 6 + Math.sin(enemy.aim) * 27 * scale, 12 * scale, 1);
}

// Blades are drawn live on top of the helicopter so they can spin.
function drawRotor(ctx, enemy, time) {
  const scale = enemy.scale || 1.28;
  ctx.save();
  ctx.translate(enemy.x, enemy.y + 2 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(220, 235, 240, 0.1)';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(time * 17);
  ctx.fillStyle = '#20252b';
  ctx.globalAlpha = 0.8;
  ctx.fillRect(-21, -1, 42, 2);
  ctx.fillRect(-1, -21, 2, 42);
  ctx.fillStyle = '#ffd23a';
  ctx.fillRect(-21, -1, 4, 2);
  ctx.fillRect(17, -1, 4, 2);
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A small bar and percentage above a squad leader.
function drawHealth(ctx, enemy) {
  const share = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
  const width = 46;
  const y = enemy.y - 30 * (enemy.scale || 1.28) - 6;
  ctx.fillStyle = 'rgba(10, 8, 18, 0.85)';
  ctx.fillRect(enemy.x - width / 2 - 2, y - 2, width + 4, 9);
  ctx.fillStyle = share > 0.5 ? '#6dffb0' : share > 0.25 ? '#ffd23a' : '#ff4d5e';
  ctx.fillRect(enemy.x - width / 2, y, width * share, 5);
  ctx.font = '800 13px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10, 8, 18, 0.9)';
  ctx.strokeText(`${Math.ceil(share * 100)}%`, enemy.x, y - 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.ceil(share * 100)}%`, enemy.x, y - 5);
}

export class Game {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.playing = false;
    this.paused = false;
    this.pointer = { active: false, x: 0, y: 0 };
    this.keys = new Set();
    this.fx = new Effects();
    this.map = randomMap();
    this.floaters = [];
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.missiles = [];
    this.eMissiles = [];
    this.drones = [];
    this.gifts = [];
    this.powerups = [];
    this.last = performance.now();
    this.fps = 60;
    this.frames = 0;
    this.fpsClock = 0;
    this.settings = { graphics: 'medium', difficulty: 'standard', shake: true, showFps: false, theme: 'light' };
    this.shotStats = { total: 0, aimed: 0 };
    this.pace = combatPace({ level: 1, difficulty: 'standard' });
    this.aimedShare = this.pace.aimedShare;

    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    canvas.addEventListener('pointermove', (e) => this.onPointer(e));
    canvas.addEventListener('pointerup', () => { this.pointer.active = false; });
    canvas.addEventListener('pointercancel', () => { this.pointer.active = false; });
    window.addEventListener('keydown', (e) => {
      if (e.key === ' ' && !e.repeat && this.playing && !this.paused) {
        e.preventDefault();
        this.activatePostQuantum();
      }
      if (e.key.toLowerCase() === 'e' && !e.repeat) this.callAllies();
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    // iPad Safari reports sizes late after rotating or showing toolbars, so watch the canvas itself.
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    window.visualViewport?.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    requestAnimationFrame((t) => this.loop(t));
  }

  setSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    this.resize();
  }

  resize() {
    const dprCap = this.settings.graphics === 'low' ? 1 : this.settings.graphics === 'high' ? 2 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const cssW = this.canvas.clientWidth || window.innerWidth;
    const cssH = this.canvas.clientHeight || window.innerHeight;
    // One battlefield size for every screen: the world is zoomed to fit, so tablets
    // get the same proportions as phones and phones see more of the field.
    const zoom = Math.max(0.75, Math.min(1.5, Math.min(cssW / 460, cssH / 860)));
    const w = cssW / zoom;
    const h = cssH / zoom;
    const pixels = `${Math.floor(cssW * dpr)}x${Math.floor(cssH * dpr)}`;
    if (pixels === this.pixels && zoom === this.zoom) return;
    this.pixels = pixels;
    this.zoom = zoom;
    if (this.playing && this.w && this.h) this.rescale(w / this.w, h / this.h);
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
    this.w = w;
    this.h = h;
    setSpriteResolution(dpr * zoom);
    clearSprites();
    this.ground = null;
    this.unit = Math.max(0.78, Math.min(1.1, Math.min(w / 390, h / 760)));
  }

  // Keep everything in the same relative place when the screen changes mid-level.
  rescale(sx, sy) {
    const move = (item) => {
      if (!item) return;
      item.x *= sx;
      item.y *= sy;
      if (item.homeX != null) item.homeX *= sx;
      if (item.holdY != null) item.holdY *= sy;
      if (item.worldY != null) item.worldY = item.y - this.groundScroll;
    };
    move(this.player);
    [this.enemies, this.pBullets, this.eBullets, this.missiles, this.eMissiles, this.powerups].forEach((list) => (list || []).forEach(move));
    this.pointer.active = false;
  }

  onPointer(event) {
    if (!event.isTrusted) return; // ignore script-generated input
    if (!this.playing || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = (event.clientX - rect.left) / this.zoom;
    this.pointer.y = (event.clientY - rect.top) / this.zoom;
    this.pointer.active = true;
  }

  startLevel(level, save, run = {}) {
    this.save = save;
    this.cfg = levelConfig(level);
    const difficultyId = save.settings?.difficulty || 'standard';
    const baseDiff = DIFFICULTY[difficultyId] || DIFFICULTY.standard;
    this.pace = combatPace({ level: this.cfg.level, difficulty: difficultyId });
    this.diff = {
      ...baseDiff,
      fire: baseDiff.fire * this.pace.fireMul,
      speed: baseDiff.speed * this.pace.speedMul,
    };
    this.aimedShare = this.pace.aimedShare ?? this.cfg.aimedShare;
    this.level = this.cfg.level;
    this.map = randomMap(this.map.biome);
    this.waveIndex = 0;
    this.waveTimer = 1.1;
    this.waveHeat = 1.5;
    // Enemies toughen with your gear, but more slowly, so every upgrade still feels stronger.
    this.power = powerRatio(save, save.equippedFire, save.selectedSkin);
    this.spawning = false;
    this.spawnQueue = [];
    this.kills = 0;
    this.collected = 0;
    // A level already cleared is for fun and score only.
    this.replay = clearedLevels(save).includes(this.cfg.level);
    const giftCount = this.cfg.level < 40 ? 5 : 4;
    const giftValues = splitGiftBudget(this.cfg.giftBudget, giftCount);
    const dropPlan = planGiftDrops(giftCount, this.cfg.waves);
    this.giftPlan = giftValues.map((value, i) => ({
      value,
      wave: dropPlan[i].wave,
      delay: dropPlan[i].delay,
      dropped: false,
    }));
    this.giftTotal = giftCount;
    this.giftsTaken = 0;
    this.tokens = 0;
    this.patrolTimer = 3;
    this.patrolIndex = 0;
    this.bossDown = false;
    this.levelTime = 0;
    this.groundScroll = 0;
    this.score = 0;
    this.hint = 2.4;
    this.fireCd = 0;
    this.droneCd = 0.4;
    this.invuln = 1;
    this.ended = false;
    this.bossSpawned = false;
    this.paused = false;
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.missiles = [];
    this.eMissiles = [];
    this.gifts = [];
    this.powerups = [];
    this.fx.clear();
    this.fx.quality = this.settings.graphics;
    this.floaters = [];
    this.shake = 0;
    this.combo = 0;
    this.comboTime = 0;
    this.winTimer = 0;
    this.quake = 0;
    this.blasts = [];
    this.boatTimer = 2;
    this.shotStats = { total: 0, aimed: 0 };
    const skin = skinById(save.selectedSkin);
    this.skin = skin;
    this.maxHp = 5 + this.cfg.hullBonus + (save.abilities.hull || 0) * HULL_PER_LEVEL + (skin.hull || 0);
    this.hp = this.maxHp;
    this.shield = save.abilities.aegis || 0;
    this.repairs = save.abilities.repair || 0;
    this.player = { x: this.w * 0.5, y: this.h - 132 * this.unit, r: 22 * this.unit * FIGHTER_SIZE_MULTIPLIER };
    this.pointer.x = this.player.x;
    this.pointer.y = this.player.y;
    this.fireMode = save.equippedFire || 'forward';
    this.fireTier = this.fireMode === 'forward' ? 0 : Math.max(1, save.fireModes?.[this.fireMode] || 1);
    this.laneBoost = 0;
    this.burstLeft = 0;
    this.laserTick = 0;
    this.rapidBoost = 0;
    this.speedBoost = 0;
    this.killSpeed = 1;
    this.pierce = 0;
    this.overdrive = 0;
    this.quantumTime = 0;
    this.quantumCooldown = QUANTUM_WAIT; // charges for 10 seconds first
    this.allyTime = 0;
    this.allyCooldown = 0;
    this.allyTick = 0;
    this.wingmen = save.wingmen === true;
    this.wingmanCd = 0;
    this.magnetBoost = 0;
    this.droneLevel = Math.max(0, save.abilities.sam || 0);
    this.drones = [
      { side: -1, x: this.player.x - 34, y: this.player.y - 4 },
      { side: 1, x: this.player.x + 34, y: this.player.y - 4 },
    ];
    this.drone = this.drones[1];
    resetWarfare(this);
    this.bossType = null;
    this.bossChoices = bossesForLevel(this.level).map((boss) => boss.id);
    this.playing = true;
    this.hooks.onHud(this.hud());
    this.hooks.onWave(`LEVEL ${this.level} · ${BIOMES[this.map.biome].name.toUpperCase()}`);
  }

  bossHud() {
    const boss = (this.enemies || []).find((enemy) => isBossType(enemy.type) && enemy.hp > 0);
    if (!boss) return { hp: 0, max: 0, name: '' };
    return { hp: Math.max(0, Math.ceil(boss.hp)), max: boss.maxHp, name: bossById(boss.type).name };
  }

  hud() {
    const aimedShare = this.shotStats.total ? this.shotStats.aimed / this.shotStats.total : 0;
    return {
      level: this.level,
      wave: this.bossSpawned ? 'Boss' : `Wave ${Math.max(1, this.waveIndex)} / ${this.cfg.waves}`,
      hp: this.hp,
      maxHp: this.maxHp,
      shield: this.shield,
      gifts: this.collected,
      giftsTaken: this.giftsTaken || 0,
      tokens: this.tokens || 0,
      giftTotal: this.giftTotal || 0,
      score: this.score || 0,
      fps: this.fps,
      hint: this.hint > 0,
      drone: true,
      droneCount: (this.drones || []).length,
      droneLevel: this.droneLevel || 0,
      fireMode: fireModeById(this.fireMode).name,
      fireTier: this.fireTier || 0,
      bossHp: this.bossHud().hp,
      bossMax: this.bossHud().max,
      bossName: this.bossHud().name,
      bossType: this.bossType,
      bossChoices: this.bossChoices || [],
      bossCap: this.level ? bossPowerCap(this.level) : 0,
      wingmen: this.wingmen,
      quantumTime: this.quantumTime || 0,
      quantumCooldown: this.quantumCooldown || 0,
      quantumOwned: Boolean(this.save?.quantum),
      allyTime: this.allyTime || 0,
      allyCooldown: this.allyCooldown || 0,
      alliesOwned: Boolean(this.save?.allies),
      empCooldown: this.empCooldown || 0,
      strikeCooldown: this.strikeCooldown || 0,
      strikeTime: this.strikeTime || 0,
      speed: this.killSpeed,
      aimedShare,
      shotTotal: this.shotStats.total,
    };
  }

  stop() {
    this.playing = false;
    this.paused = false;
  }

  togglePause() {
    if (!this.playing) return false;
    this.paused = !this.paused;
    return this.paused;
  }

  // Three laser planes join for a few seconds.
  callAllies() {
    if (!this.playing || this.paused || this.ended || !this.save.allies || this.allyCooldown > 0) return false;
    this.allyTime = ALLY_TIME;
    this.allyCooldown = ALLY_TIME + ALLY_WAIT;
    this.allyTick = 0;
    this.hooks.onHud(this.hud());
    this.hooks.onSfx('shield');
    return true;
  }

  allyPlanes() {
    const rise = Math.min(1, (ALLY_TIME - this.allyTime) / 0.35); // fly in from below
    return [0.2, 0.5, 0.8].map((lane, i) => ({
      x: this.w * lane,
      y: this.h - (i === 1 ? 70 : 100) * this.unit + (1 - rise) * 180,
    }));
  }

  updateAllies(dt) {
    this.allyCooldown = Math.max(0, (this.allyCooldown || 0) - dt);
    if (this.allyTime <= 0) return;
    this.allyTime = Math.max(0, this.allyTime - dt);
    this.allyTick -= dt;
    if (this.allyTick > 0) return;
    this.allyTick = ALLY_INTERVAL;
    this.allyPlanes().forEach((plane, i) => {
      this.missiles.push({
        x: plane.x, y: plane.y - 18, vx: (i - 1) * 40, vy: -320, life: 2.6,
        damage: ALLY_DAMAGE, homing: 7, trail: [], color: '#ff5ac8',
      });
    });
    this.hooks.onSfx('shoot', 'vanguard');
  }

  drawAllies(ctx) {
    if (!(this.allyTime > 0)) return;
    this.allyPlanes().forEach((plane) => {
      drawGlow(ctx, '#ff2daa', plane.x, plane.y + 14, 18, 0.8);
      fighterSprite(ctx, 'vanguard', plane.x, plane.y, this.fighterScale() * 0.7);
    });
  }

  activatePostQuantum() {
    if (!this.playing || this.paused || !this.save.quantum || this.quantumCooldown > 0) return false;
    this.quantumTime = QUANTUM_TIME;
    this.quantumCooldown = QUANTUM_TIME + QUANTUM_WAIT;
    this.fireCd = 0;
    this.laserTick = 0;
    this.hooks.onHud(this.hud());
    this.hooks.onSfx('gift');
    return true;
  }

  empBlast() {
    return fireEmp(this);
  }

  airStrike() {
    return callAirStrike(this);
  }

  steerWaveEnemy(enemy, dt) {
    const pattern = this.wavePattern || 'gate';
    const t = this.waveClock || 0;
    if (pattern === 'gate') {
      const gap = this.w * 0.5;
      const side = enemy.homeX < gap ? -1 : 1;
      enemy.x += Math.sin(enemy.phase) * 18 * dt;
      if (t > 2.4 && Math.floor(t) % 4 < 2) enemy.x += side * 22 * dt;
    } else if (pattern === 'pincer') {
      const inward = enemy.role === 'left' ? 1 : -1;
      const squeeze = t > 1.6 ? 46 : 8;
      enemy.x += inward * squeeze * dt;
    } else if (pattern === 'sweep') {
      const dir = Math.sin(t * 0.9) >= 0 ? 1 : -1;
      enemy.x += dir * 78 * dt;
    } else if (pattern === 'dive') {
      const windowOpen = enemy.role === 'dive-a' ? Math.floor(t) % 4 < 2 : Math.floor(t + 2) % 4 < 2;
      if (windowOpen && enemy.y < this.h * 0.42) enemy.y += 70 * dt;
      enemy.x += Math.sin(enemy.phase * 1.4) * 36 * dt;
    } else if (pattern === 'cross') {
      const dir = enemy.role === 'cross-left' ? 1 : -1;
      enemy.x += dir * (40 + Math.sin(t * 1.3) * 50) * dt;
    } else if (['weaver', 'skitter', 'dart', 'wasp', 'viper', 'hornet', 'kestrel', 'spectre', 'gale', 'mirage'].includes(enemy.type)) {
      enemy.x += Math.sin(enemy.phase) * 70 * dt;
    }
  }

  firePlayer(dt, rapid) {
    const mode = this.fireMode || 'forward';
    const tier = this.fireTier || 0;
    const quantumActive = this.quantumTime > 0;
    const boosted = (this.overdrive > 0 ? 2 : 1) * (quantumActive ? 3 : 1);
    const dmg = fireStats(mode, tier, 0, this.save.selectedSkin).perHit * boosted;
    const haste = 1 + rapid * RAPID_BONUS;
    const pierce = this.pierce > 0 ? 1 : 0;
    const nose = 24 * this.fighterScale();
    const boost = this.laneBoost > 0 ? 1 : 0;
    this.laserBeam = null;
    if (mode === 'laser') {
      this.laserTick -= dt * (quantumActive ? 2.5 : 1);
      const width = 7 + tier * 3 + boost * 3;
      this.laserBeam = { x: this.player.x, y: this.player.y - nose, width, tier };
      if (this.laserTick <= 0) {
        this.laserTick = PLAYER_FIRE_INTERVAL.laser / haste;
        this.enemies.forEach((enemy) => {
          if (enemy.hp <= 0) return;
          if (Math.abs(enemy.x - this.player.x) < this.enemyHitR(enemy) + width && enemy.y < this.player.y) {
            this.damageEnemy(enemy, dmg, enemy.x, enemy.y);
          }
        });
        this.hooks.onSfx('shoot', this.save.selectedSkin);
      }
      return;
    }
    if (this.fireCd > 0) return;
    if (mode === 'burst') {
      if (this.burstLeft <= 0) this.burstLeft = 2 + tier;
      this.fireCd = (this.burstLeft > 1 ? 0.07 : 0.46) / haste;
      this.burstLeft -= 1;
    } else if (mode === 'missile') {
      this.fireCd = (0.52 - tier * 0.04) / haste;
    } else if (mode === 'sonic') {
      this.fireCd = PLAYER_FIRE_INTERVAL.sonic / haste;
    } else if (mode === 'cluster') {
      this.fireCd = PLAYER_FIRE_INTERVAL.cluster / haste;
    } else {
      this.fireCd = (PLAYER_FIRE_INTERVAL[mode] || PLAYER_FIRE_INTERVAL.forward) / haste;
    }
    const shot = (x, y, vx, vy, kind, color, extra = {}) => {
      this.pBullets.push({ x, y, vx, vy, dmg, pierce, hit: [], kind, color, ...extra });
    };
    if (mode === 'triple') {
      const gap = 12 + tier * 4 + boost * 6;
      [-gap, 0, gap].forEach((dx) => shot(this.player.x + dx, this.player.y - nose, 0, -PLAYER_SHOT.triple, 'triple', '#7af0ff'));
      if (tier >= 3) {
        shot(this.player.x - gap * 1.7, this.player.y - nose + 4, 0, -PLAYER_SHOT.tripleOuter, 'triple', '#7af0ff');
        shot(this.player.x + gap * 1.7, this.player.y - nose + 4, 0, -PLAYER_SHOT.tripleOuter, 'triple', '#7af0ff');
      }
    } else if (mode === 'burst') {
      shot(this.player.x, this.player.y - nose, 0, -PLAYER_SHOT.burst, 'burst', '#ffe08a');
      if (boost) shot(this.player.x + 10, this.player.y - nose, 0, -PLAYER_SHOT.burstBoost, 'burst', '#ffe08a');
    } else if (mode === 'cluster') {
      const n = 3 + tier;
      for (let i = 0; i < n; i += 1) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.16;
        shot(this.player.x, this.player.y - nose, Math.cos(a) * PLAYER_SHOT.clusterX, Math.sin(a) * PLAYER_SHOT.clusterY, 'cluster', '#ff9ad2');
      }
    } else if (mode === 'missile') {
      const count = tier >= 3 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        this.missiles.push({
          x: this.player.x + (i === 0 ? -10 : 10),
          y: this.player.y - nose,
          vx: (i === 0 ? -20 : 20),
          vy: -PLAYER_SHOT.missile,
          life: 2.8,
          damage: dmg,
          homing: 3.4 + tier * 0.4,
          trail: [],
          player: true,
        });
      }
    } else if (mode === 'sonic') {
      shot(this.player.x, this.player.y - nose, 0, -PLAYER_SHOT.sonic, 'sonic', '#c9a6ff', { r: 12 + tier * 4, grow: 36 + tier * 10, pierce: 3 });
    } else {
      shot(this.player.x, this.player.y - nose, 0, -PLAYER_SHOT.forward, 'forward', '#b8ffff');
      if (boost) {
        shot(this.player.x - 12, this.player.y - nose, 0, -PLAYER_SHOT.boostSide, 'forward', '#b8ffff');
        shot(this.player.x + 12, this.player.y - nose, 0, -PLAYER_SHOT.boostSide, 'forward', '#b8ffff');
      }
    }
    this.hooks.onSfx('shoot', this.save.selectedSkin);
  }

  drawWake(ctx, boat) {
    const s = boat.scale || 1;
    ctx.strokeStyle = 'rgba(235, 252, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const y = boat.y - (24 + i * 11 + ((this.levelTime || 0) * 18) % 11) * s;
      const spread = (8 + i * 4) * s;
      ctx.moveTo(boat.x - spread, y - 6 * s);
      ctx.lineTo(boat.x, y);
      ctx.lineTo(boat.x + spread, y - 6 * s);
    }
    ctx.stroke();
  }

  drawLaser(ctx) {
    const beam = this.laserBeam;
    if (!beam) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(122, 240, 255, 0.9)';
    ctx.lineWidth = beam.width;
    ctx.shadowColor = '#7af0ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(beam.x, 0);
    ctx.stroke();
    ctx.strokeStyle = '#f4ffff';
    ctx.lineWidth = Math.max(2, beam.width * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  beginWave() {
    this.waveIndex += 1;
    if (this.waveIndex > this.cfg.waves) {
      if (!this.bossSpawned) {
        this.waveHeat = 1;
        this.bossSpawned = true;
        const boss = bossForLevel(this.level);
        const type = boss.id;
        this.bossType = type;
        this.waveClock = 0;
        this.spawnEnemy(type, this.w * 0.5, -50);
        this.hooks.onWave(`WARNING · ${boss.name.toUpperCase()}`);
        this.hooks.onHud(this.hud());
      }
      return;
    }
    const progress = waveProgress(this.level, this.waveIndex);
    const size = waveSizeFor(this.level, this.waveIndex);
    this.waveHeat = 1.5 - 0.6 * progress; // how long enemies wait between shots
    const gap = this.cfg.spawnGap * (1.1 - 0.55 * progress);
    const pattern = wavePatternFor(this.waveIndex + this.level - 1);
    this.wavePattern = pattern.id;
    this.waveClock = 0;
    this.hooks.onWave(this.waveIndex === this.cfg.waves ? 'FINAL RUSH' : pattern.banner);
    const pool = enemyPoolForLevel(this.level);
    if (pattern.id === 'raid') {
      const allAir = pool.filter((type) => !isGroundEnemyType(type));
      const airPool = allAir.slice(0, Math.max(2, Math.ceil(allAir.length * (0.3 + 0.7 * progress))));
      const count = size;
      const raidY = this.hudSafeTop() + 70;
      this.spawnQueue = Array.from({ length: count }, (_, i) => ({
        type: airPool[(this.waveIndex + i) % airPool.length],
        x: 32 + ((i + 0.5) / count) * (this.w - 64),
        y: raidY,
        holdY: raidY,
        role: 'raid',
        raidIndex: i,
        delay: 0.15 + i * gap * 0.55,
      }));
    } else {
      const count = size;
      // New enemy kinds join as the level goes on.
      const allAir = pool.filter((type) => !isGroundEnemyType(type));
      const airPool = allAir.slice(0, Math.max(2, Math.ceil(allAir.length * (0.3 + 0.7 * progress))));
      const groundType = this.waveIndex % 2 ? 'tank' : 'bunker';
      const plantGround = this.waveIndex > 1 && !this.pace?.skipGround;
      this.spawnQueue = formationSlots(count, this.waveIndex + this.level - 1, this.w, this.h, this.hudSafeTop()).map((slot, i) => ({
        type: i === 0 && plantGround ? groundType : airPool[(this.waveIndex - 1 + i) % airPool.length],
        x: slot.x,
        y: slot.y,
        holdY: slot.y,
        role: slot.role,
        delay: 0.15 + i * gap,
      }));
    }
    // Every second wave, and the final rush, flies in behind a squad leader.
    this.squadLeader = null;
    if (pattern.id !== 'raid' && (this.waveIndex % 2 === 0 || this.waveIndex === this.cfg.waves)) this.formSquad();
    this.spawning = true;
    this.hooks.onHud(this.hud());
  }

  // The wave's aircraft fly in a V behind their leader. The wave stays the same size.
  formSquad() {
    const air = this.spawnQueue.filter((item) => !isGroundEnemyType(item.type));
    if (!air.length) return;
    if (air.length < SQUAD_MIN_AIR) return;
    const [lead, ...others] = air;
    const depth = Math.max(1, Math.ceil(others.length / 2));
    const spacing = Math.min(56 * this.unit, (this.w * 0.5 - 40) / depth);
    const rowGap = 34 * this.unit;
    const holdY = this.hudSafeTop() + 50 + depth * rowGap;
    Object.assign(lead, { type: 'commander', x: this.w * 0.5, y: holdY, holdY, role: 'leader', delay: 0.15 });
    others.forEach((item, i) => {
      const step = Math.floor(i / 2) + 1;
      const offset = { x: (i % 2 ? 1 : -1) * step * spacing, y: -step * rowGap };
      Object.assign(item, { x: this.w * 0.5 + offset.x, y: holdY + offset.y, holdY: holdY + offset.y, role: 'escort', offset, delay: 0.3 + i * 0.12 });
    });
    this.hooks.onWave('SQUAD LEADER INCOMING');
  }

  steerSquad(enemy, dt, fall) {
    if (enemy.role === 'leader') {
      if (enemy.y < enemy.holdY) enemy.y += fall * dt;
      enemy.x = this.w * 0.5 + Math.sin((enemy.age || 0) * 0.7) * this.w * 0.18;
      return;
    }
    const leader = this.squadLeader;
    if (!leader || leader.hp <= 0) {
      // Without a leader the formation breaks and each plane flies on its own.
      enemy.role = 'hold';
      enemy.homeX = enemy.x;
      enemy.holdY = enemy.y;
      return;
    }
    enemy.x = approach(enemy.x, leader.x + enemy.offset.x, 3, dt);
    const wantY = leader.y + enemy.offset.y;
    enemy.y += clamp(wantY - enemy.y, -fall * 2 * dt, fall * 2 * dt);
  }

  fighterScale() {
    const target = this.w < 700 ? Math.min(this.w * 0.22, this.h * 0.105) : Math.min(this.w * 0.11, this.h * 0.14);
    return Math.max(0.84, Math.min(1.218, ((target / 46) * 0.86) * FIGHTER_SIZE_MULTIPLIER));
  }

  bossScale() {
    const artW = 128;
    const artH = 98;
    if (this.w < 700) {
      const maxW = this.w * 0.58;
      const band = Math.max(130, this.h * 0.32 - this.hudSafeTop());
      return Math.max(1.35, Math.min(maxW / artW, band / artH, 2.05));
    }
    const maxW = Math.min(this.w * 0.28, 360);
    const band = Math.max(150, this.h * 0.4 - this.hudSafeTop());
    return Math.max(1.7, Math.min(maxW / artW, band / artH, 2.8));
  }

  enemyHitR(enemy) {
    const span = enemy.r > 30 ? 58 : enemy.r;
    return span * (enemy.scale || 1) * 0.84;
  }

  hudSafeTop() {
    const hud = document.getElementById('hud');
    if (!hud || hud.classList.contains('hidden')) return 12;
    let bottom = 12;
    hud.querySelectorAll('.hud-bar, .hud-bar > *, .hud-loadout, .hud-boss, .hud-drone, .hud-fire, .wave-banner').forEach((el) => {
      if (el.classList.contains('hidden')) return;
      bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    });
    return bottom / (this.zoom || 1) + 16;
  }

  groundSpawnY() {
    return Math.min(this.h * 0.46, this.hudSafeTop() + Math.max(90, this.h * 0.18));
  }

  groundRouteXAt(type, worldY) {
    const layout = this.map;
    const river = type === 'gunboat';
    const base = river ? layout.river : layout.road;
    const swing = river ? layout.riverSwing : layout.roadSwing;
    const phase = layout.phase + (river ? 0 : 1.4);
    return clamp(
      this.w * base + Math.sin(worldY * 0.0026 * layout.bend + phase) * this.w * swing + Math.sin(worldY * 0.0062) * this.w * 0.025,
      40,
      this.w - 40,
    );
  }

  spawnEnemy(type, x, y, role = 'hold', holdY, raidIndex = -1) {
    const art = ENEMY_ART[type] || ENEMY_ART.skitter;
    const boss = isBossType(type);
    const ground = isGroundEnemyType(type);
    let hp;
    if (boss) {
      hp = bossHitPoints({
        level: this.level,
        bossHpStat: bossById(type).hp,
        starterDamagePerSecond: starterDps(),
        difficultyHp: this.diff.hp,
        power: this.power || 1,
      });
    } else {
      hp = enemyHitPoints({
        wave: this.waveIndex,
        waves: this.cfg.waves,
        artRadius: art.r,
        type,
        enemyHpMul: this.cfg.enemyHpMul,
        difficultyHp: this.diff.hp,
        power: this.power || 1,
        progress: this.bossSpawned ? 0.5 : undefined,
      });
    }
    const scale = boss ? this.bossScale() : ground ? 1.45 * this.unit : 1.28 * this.unit;
    const span = boss ? 52 : art.r;
    const minY = this.hudSafeTop() + span * scale + 8;
    const placedY = ground ? this.groundSpawnY() : Math.max(y, minY);
    const worldY = ground ? placedY - this.groundScroll : null;
    const placedX = ground ? this.groundRouteXAt(type, worldY) : x;
    this.enemies.push({
      type,
      x: placedX,
      y: placedY,
      worldY,
      r: art.r,
      hp,
      maxHp: hp,
      fire: type === 'tank'
        ? 0.35 + Math.random() * 0.55
        : ground ? Infinity : 0.55 + Math.random() * this.cfg.fireInterval,
      phase: Math.random() * Math.PI * 2,
      laneOffset: type === 'tank' ? (Math.random() - 0.5) * Math.min(90, this.w * 0.14) : 0,
      lanePhase: Math.random() * Math.PI * 2,
      heading: 0,
      previousX: placedX,
      tankMuzzle: 0,
      aim: Math.PI / 2,
      holdY: ground ? placedY : Math.max(minY + 6, boss ? minY + 10 : Math.min(this.h * 0.42, holdY ?? placedY)),
      flash: 0,
      scale,
      role,
      age: 0,
      homeX: placedX,
      raidIndex,
    });
  }

  // River patrol: sails in from the top and shoots. It never holds up a wave.
  spawnBoat() {
    this.spawnEnemy('gunboat', 0, 0);
    const boat = this.enemies[this.enemies.length - 1];
    boat.patrol = true;
    boat.y = -50;
    boat.worldY = boat.y - this.groundScroll;
    boat.x = this.groundRouteXAt('gunboat', boat.worldY);
    boat.fire = 1.6;
  }

  // Watchtowers, road rovers and river skiffs. Like the gunboat they never hold up a wave.
  spawnPatrol(type) {
    this.spawnEnemy(type, 0, 0);
    const unit = this.enemies[this.enemies.length - 1];
    unit.patrol = true;
    const onRoad = type === 'rover' || type === 'launcher';
    unit.y = onRoad ? -110 : -40;
    unit.worldY = unit.y - this.groundScroll;
    const road = this.groundRouteXAt('tank', unit.worldY);
    const river = this.groundRouteXAt('gunboat', unit.worldY);
    if (type === 'tower') {
      this.towerSide = !this.towerSide;
      // Either between the road and river, or on the far side of the road.
      unit.x = this.towerSide ? (road + river) / 2 : clamp(road + (road < river ? -80 : 80), 34, this.w - 34);
    } else unit.x = onRoad ? road : river;
    unit.fire = 1.2 + Math.random();
  }

  burst(x, y, color, n) {
    this.fx.quality = this.settings.graphics;
    this.fx.sparks(x, y, color, Math.min(n, 12));
  }

  destroyFx(enemy) {
    this.fx.quality = this.settings.graphics;
    if (enemy.r <= 30) {
      this.fx.explode(enemy.x, enemy.y, Math.max(0.8, enemy.r / 20));
      return;
    }
    // Bosses go down in a chain of blasts.
    const spread = 46 * (enemy.scale || 1.5);
    for (let i = 0; i < 9; i += 1) {
      this.blasts.push({
        delay: i * 0.11,
        x: enemy.x + (i ? (Math.random() - 0.5) * spread * 2 : 0),
        y: enemy.y + (i ? (Math.random() - 0.5) * spread : 0),
        size: i === 0 || i === 8 ? 2.6 : 1.3,
      });
    }
  }

  addCombo(enemy) {
    this.combo += 1;
    this.comboTime = 2.6;
    const mult = 1 + Math.min(1, Math.floor(this.combo / 5) * 0.25);
    this.score += Math.round((enemy.r > 30 ? 250 : 40) * mult);
    if (this.combo % 5 === 0) {
      this.floaters.push({
        x: this.w * 0.5,
        y: this.h * 0.55,
        text: `${this.combo} COMBO · x${mult} POINTS`,
        life: 1.1,
      });
    }
  }

  aimShot(enemy, spd) {
    const dx = this.player.x - enemy.x;
    const dy = this.player.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    return { vx: (dx / len) * spd, vy: (dy / len) * spd, aimed: true };
  }

  // Tanks and towers fire from the end of a barrel that follows the player.
  turretShot(enemy, speed) {
    const reach = 27 * (enemy.scale || 1.4);
    const from = { x: enemy.x + Math.cos(enemy.aim) * reach, y: enemy.y - 6 + Math.sin(enemy.aim) * reach };
    const dx = this.player.x - from.x;
    const dy = this.player.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    this.pushEnemyShot(enemy, (dx / len) * speed, (dy / len) * speed, true, from);
    enemy.tankMuzzle = 0.18;
  }

  pushEnemyShot(enemy, vx, vy, aimed, from) {
    this.shotStats.total += 1;
    if (aimed) this.shotStats.aimed += 1;
    const spec = ENEMY_SHOTS[enemy.type] || ENEMY_SHOTS.skitter;
    const style = BULLET_STYLES[spec.kind] || BULLET_STYLES.orb;
    this.eBullets.push({
      x: from ? from.x : enemy.x,
      y: from ? from.y : enemy.y + 8,
      vx,
      vy,
      r: enemy.type === 'tank' ? 6 : (aimed ? 5 : style.r),
      aimed: Boolean(aimed),
      kind: enemy.type === 'tank' ? 'pellet' : (aimed ? 'dart' : spec.kind),
      color: enemy.type === 'tank' ? '#ffdd66' : (aimed ? '#fff4b0' : spec.color),
    });
  }

  rocket(x, y, angle, speed, color, turn = 0) {
    if (this.eMissiles.length >= 24) return;
    this.shotStats.total += 1;
    this.eMissiles.push({ x, y, vx: Math.sin(angle) * speed, vy: Math.cos(angle) * speed, speed, turn, life: turn ? 3 : 6, color, trail: [] });
  }

  // Each rocket boss fires its own pattern. Angle 0 points straight down.
  rocketSalvo(boss) {
    const speed = this.cfg.bulletSpeed * this.diff.speed * 0.68;
    const size = boss.scale || 1.5;
    const rage = boss.stage || 0;
    boss.volley = (boss.volley || 0) + 1;
    const fire = (dx, dy, angle, color, turn, pace = 1) => this.rocket(boss.x + dx * size, boss.y + dy * size, angle, speed * pace, color, turn);
    if (boss.type === 'hailstorm') {
      // Fans from the two racks in turn.
      const side = boss.volley % 2 ? -1 : 1;
      for (let i = 0; i < 4 + rage; i += 1) fire(side * (30 + i * 5), 22, -side * 0.12 + side * i * 0.13, '#d8ff6a');
    } else if (boss.type === 'trident') {
      // Three heavy rockets that bend toward you for a moment.
      [-40, 0, 40].forEach((dx) => fire(dx, 30, dx / 130, '#5fffe0', 0.9 + rage * 0.3, 0.9));
    } else if (boss.type === 'novarack') {
      // A turning ring.
      const count = 7 + rage;
      for (let i = 0; i < count; i += 1) fire(0, 0, -1.7 + (i * 3.4) / (count - 1) + (boss.volley % 2) * 0.22, '#ff7af0', 0, 0.8);
    } else {
      // A wall of rockets with one gap to slip through.
      const lanes = Math.max(5, Math.min(9, Math.floor(this.w / 80)));
      const gap = Math.floor(Math.random() * (lanes - 1));
      for (let i = 0; i < lanes; i += 1) {
        if (i !== gap && i !== gap + 1) this.rocket(((i + 0.5) / lanes) * this.w, boss.y + 24 * size, 0, speed * (0.72 + rage * 0.08), '#ffb15a');
      }
    }
    this.hooks.onHud(this.hud());
  }

  enemyFire(enemy) {
    if (isBossType(enemy.type) && bossById(enemy.type).rockets) {
      this.rocketSalvo(enemy);
      return;
    }
    const spec = ENEMY_SHOTS[enemy.type] || ENEMY_SHOTS.skitter;
    const spd = this.cfg.bulletSpeed * this.diff.speed * (spec.speed || 1);
    const planned = [];
    const add = (vx, vy) => planned.push({ vx, vy });
    const t = enemy.type;
    if (t === 'commander') [-60, 0, 60].forEach((vx) => add(vx, spd * 0.8));
    else if (t === 'skitter' || t === 'dart' || t === 'falcon' || t === 'needle' || t === 'delta' || t === 'chopper') add(0, spd * 0.78);
    else if (t === 'twinfang' || t === 'manta' || t === 'scorpion') {
      add(-45, spd * 0.75);
      add(45, spd * 0.75);
    } else if (t === 'saucer') add(Math.cos(enemy.phase) * 90, spd * 0.7);
    else if (t === 'lance' || t === 'sentinel' || t === 'striker' || t === 'kestrel') add(0, spd * 0.84);
    else if (t === 'weaver' || t === 'howler' || t === 'lynx' || t === 'gale') {
      add(-70, spd * 0.8);
      add(70, spd * 0.8);
    } else if (t === 'spiral' || t === 'prism' || t === 'vortex' || t === 'spectre') {
      add(Math.cos(enemy.phase) * spd * 0.7, Math.sin(enemy.phase) * spd * 0.45 + spd * 0.45);
      add(Math.cos(enemy.phase + Math.PI) * spd * 0.7, Math.sin(enemy.phase + Math.PI) * spd * 0.45 + spd * 0.45);
    } else if (t === 'mine' || t === 'scythe') {
      for (let i = 0; i < 6; i += 1) {
        const a = enemy.phase + (i * Math.PI) / 3;
        add(Math.cos(a) * spd * 0.55, Math.abs(Math.sin(a)) * spd * 0.45 + 80);
      }
    } else if (t === 'bulwark' || t === 'forge' || t === 'bomber') {
      add(-80, spd * 0.75);
      add(0, spd * 0.8);
      add(80, spd * 0.75);
    } else if (t === 'hexwing' || t === 'obsidian') {
      for (let i = 0; i < 5; i += 1) add((i - 2) * 55, spd * 0.7);
    } else if (t === 'carrier' || t === 'rook' || t === 'harrier') add(0, spd * 0.78);
    else if (t === 'razor' || t === 'raptor') {
      add(-40, spd * 0.85);
      add(40, spd * 0.85);
    } else if (t === 'wasp' || t === 'hornet') add(Math.sin(enemy.phase) * 50, spd * 0.9);
    else if (t === 'viper' || t === 'mantis') {
      add(-55, spd * 0.7);
      add(0, spd * 0.82);
      add(55, spd * 0.7);
    } else if (t === 'talon') {
      add(-90, spd * 0.65);
      add(90, spd * 0.65);
    } else if (t === 'cobra' || t === 'mirage' || t === 'phantom') {
      add(Math.cos(enemy.phase) * 80, spd * 0.75);
    } else {
      const n = t === 'crown' ? 10 : t === 'queen' ? 8 : 6;
      for (let i = 0; i < n; i += 1) {
        const a = enemy.phase + (i * Math.PI * 2) / n;
        add(Math.cos(a) * spd * 0.55, Math.abs(Math.sin(a)) * spd * 0.4 + 110);
      }
    }

    planned.forEach((shot) => {
      if (Math.random() < (this.aimedShare ?? this.cfg.aimedShare ?? 0.2)) {
        const aimed = this.aimShot(enemy, spd);
        this.pushEnemyShot(enemy, aimed.vx, aimed.vy, true);
      } else {
        this.pushEnemyShot(enemy, shot.vx, shot.vy, false);
      }
    });
    const samColor = SAM_COLORS[enemy.type];
    if (samColor && this.player && this.eMissiles.length < this.cfg.missileCap) {
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      this.eMissiles.push({
        x: enemy.x,
        y: enemy.y + 10,
        vx: (dx / len) * 90,
        vy: (dy / len) * 90,
        life: 3.2,
        color: samColor,
        trail: [],
      });
    }
  }

  arenaHasEnemies() {
    return this.spawning || this.enemies.some((enemy) => enemy.hp > 0);
  }

  dropGift(gift) {
    if (gift.dropped) return;
    gift.dropped = true;
    const safe = this.hudSafeTop() + 28;
    this.gifts.push({
      x: 36 + Math.random() * Math.max(40, this.w - 72),
      y: safe,
      value: gift.value,
      vy: 78,
      r: 12,
    });
  }

  dropDueGifts(forceLastStand = false) {
    const dyingOnArena = this.enemies.length > 0;
    const combat = this.arenaHasEnemies() || (forceLastStand && dyingOnArena);
    if (!combat) return;
    const living = this.enemies.filter((enemy) => enemy.hp > 0).length;
    const lastStand = living > 0 && !this.spawning && living <= 2;
    (this.giftPlan || []).forEach((gift) => {
      if (gift.dropped) return;
      const due = this.waveIndex > gift.wave
        || (this.waveIndex === gift.wave && (this.waveClock || 0) >= gift.delay);
      const flush = this.waveIndex >= gift.wave && (
        lastStand || (forceLastStand && living === 0 && this.enemies.length > 0)
      );
      if (due || flush) this.dropGift(gift);
    });
  }

  dropLoot(enemy) {
    if (Math.random() < 0.14) {
      this.powerups.push({
        x: enemy.x,
        y: enemy.y,
        kind: DROP_KINDS[(Math.random() * DROP_KINDS.length) | 0],
        vy: 64,
        r: 11,
      });
    }
  }

  hitPlayer() {
    if (this.invuln > 0 || this.ended || this.winTimer > 0) return;
    this.combo = 0;
    if (this.shield > 0) {
      this.shield -= 1;
      this.invuln = 0.4;
      this.burst(this.player.x, this.player.y, '#6dffb0', 8);
      this.hooks.onSfx('shield');
      this.hooks.onHud(this.hud());
      return;
    }
    this.hp -= 1;
    this.invuln = 0.7;
    if (this.settings.shake) this.shake = 0.25;
    this.burst(this.player.x, this.player.y, '#ff6b7a', 10);
    this.hooks.onSfx('hurt');
    this.hooks.onHud(this.hud());
    if (this.hp <= 0) {
      if (this.repairs > 0) {
        this.repairs -= 1;
        this.hp = Math.ceil(this.maxHp * 0.5);
        this.invuln = 1.2;
        this.hooks.onHud(this.hud());
        return;
      }
      this.finish(false);
    }
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.playing = false;
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.missiles = [];
    this.eMissiles = [];
    this.gifts = [];
    this.powerups = [];
    this.player = null;
    this.drone = null;
    this.drones = [];
    this.hooks.onSfx(won ? 'win' : 'lose');
    this.hooks.onEnd({
      won,
      level: this.level,
      kills: this.kills,
      gifts: this.collected,
      giftsTaken: this.giftsTaken,
      tokens: this.tokens,
      bossDown: this.bossDown,
      giftTotal: this.giftTotal,
      score: this.score,
      shotStats: { ...this.shotStats },
      bossName: this.bossType ? bossById(this.bossType).name : '',
      bossSeen: Boolean(this.bossSpawned),
    });
  }

  nearestEnemy(x, y) {
    let best = null;
    let bestDist = Infinity;
    this.enemies.forEach((enemy) => {
      if (enemy.hp <= 0 || enemy.cloaked) return;
      const dist = Math.hypot(enemy.x - x, enemy.y - y);
      if (dist < bestDist) {
        best = enemy;
        bestDist = dist;
      }
    });
    return best;
  }

  // At two thirds and one third health the boss gets angry: faster fire and escorts.
  enrageBoss(boss) {
    const stage = boss.hp < boss.maxHp / 3 ? 2 : boss.hp < (boss.maxHp * 2) / 3 ? 1 : 0;
    if (stage <= (boss.stage || 0)) return;
    boss.stage = stage;
    this.hooks.onWave(stage === 2 ? 'BOSS ENRAGED · FINISH IT' : 'BOSS CALLS ESCORTS');
    const air = enemyPoolForLevel(this.level).filter((type) => !isGroundEnemyType(type));
    const top = this.hudSafeTop() + 60;
    [0.15, 0.85, ...(stage === 2 ? [0.5] : [])].forEach((at, i) => {
      this.spawnEnemy(air[(i + stage) % air.length], this.w * at, -40 - i * 20, 'sweep', top + i * 30);
    });
  }

  damageEnemy(enemy, amount, x, y) {
    if (enemy.hp <= 0) return;
    if (isBossType(enemy.type)) {
      // A boss can only lose so much per second, so no burst ends the fight at once.
      amount = Math.min(amount, enemy.guard ?? enemy.maxHp / 14);
      enemy.guard = (enemy.guard ?? enemy.maxHp / 14) - amount;
    }
    if (enemy.shielded) amount *= 0.3; // a shield drone is covering it
    enemy.hp -= amount;
    enemy.flash = 0.1;
    this.burst(x, y, '#fff4c8', 5);
    this.hooks.onSfx('hit');
  }

  update(dt) {
    if (!this.paused) {
      this.fx.update(dt);
      (this.blasts || []).forEach((b) => {
        b.delay -= dt;
        if (b.delay > 0) return;
        this.fx.explode(b.x, b.y, b.size);
        if (this.settings.shake) this.shake = Math.max(this.shake, 0.18);
      });
      this.blasts = (this.blasts || []).filter((b) => b.delay > 0);
    }
    this.floaters.forEach((f) => { f.life -= dt; f.y -= 28 * dt; });
    this.floaters = this.floaters.filter((f) => f.life > 0);

    if (!this.playing || this.paused || !this.player) return;

    this.levelTime += dt;
    this.comboTime -= dt;
    if (this.comboTime <= 0) this.combo = 0;
    this.groundScroll += 70 * dt;
    this.hint = Math.max(0, this.hint - dt);
    this.rapidBoost = Math.max(0, (this.rapidBoost || 0) - dt);
    this.laneBoost = Math.max(0, (this.laneBoost || 0) - dt);
    this.speedBoost = Math.max(0, (this.speedBoost || 0) - dt);
    this.pierce = Math.max(0, (this.pierce || 0) - dt);
    this.overdrive = Math.max(0, (this.overdrive || 0) - dt);
    this.quantumTime = Math.max(0, this.quantumTime - dt);
    this.quantumCooldown = Math.max(0, this.quantumCooldown - dt);
    this.magnetBoost = Math.max(0, (this.magnetBoost || 0) - dt);
    this.updateAllies(dt);
    updateWarfare(this, dt);
    const charging = this.quantumCooldown > 0 || this.allyCooldown > 0 || this.empCooldown > 0 || this.strikeCooldown > 0;
    if (charging || this.quantumWasBusy) {
      this.ringClock = (this.ringClock || 0) - dt;
      const finished = !charging;
      if (this.ringClock <= 0 || finished) {
        this.ringClock = 0.1;
        this.hooks.onHud(this.hud());
      }
      this.quantumWasBusy = !finished;
    }
    this.killSpeed = Math.max(1, this.killSpeed - dt * 0.06);

    this.dropDueGifts();

    this.invuln = Math.max(0, this.invuln - dt);
    const follow = (18 + (this.save.abilities.afterburn || 0) * AFTERBURN_STEP) * this.killSpeed * (this.speedBoost > 0 ? 1.35 : 1);
    const speed = follow * (this.skin.speed || 1);
    let tx = this.pointer.active ? this.pointer.x : this.player.x;
    let ty = this.pointer.active ? this.pointer.y : this.player.y;
    const key = 260 * dt;
    if (this.keys.has('arrowleft') || this.keys.has('a')) tx -= key * 8;
    if (this.keys.has('arrowright') || this.keys.has('d')) tx += key * 8;
    if (this.keys.has('arrowup') || this.keys.has('w')) ty -= key * 8;
    if (this.keys.has('arrowdown') || this.keys.has('s')) ty += key * 8;
    const wingPad = 34 * this.fighterScale();
    tx = clamp(tx, wingPad, this.w - wingPad);
    let topLimit = this.h * 0.46;
    const boss = this.enemies.find((enemy) => enemy.r > 30);
    if (boss) topLimit = Math.max(topLimit, boss.y + 52 * (boss.scale || 1) + 28);
    ty = clamp(ty, Math.min(topLimit, this.h - 48 * this.fighterScale()), this.h - 34 * this.fighterScale());
    if (!this.pointer.active) {
      this.pointer.x = tx;
      this.pointer.y = ty;
    }
    const beforeX = this.player.x;
    this.player.x = approach(this.player.x, tx, speed, dt);
    const lean = clamp((this.player.x - beforeX) / Math.max(0.001, dt) / 320, -1, 1);
    this.player.bank = approach(this.player.bank || 0, lean, 10, dt);
    this.player.y = approach(this.player.y, ty, speed, dt);

    const sam = this.droneLevel || 0;
    const gap = 32 * this.fighterScale();
    (this.drones || []).forEach((drone, index) => {
      const bob = Math.sin(this.levelTime * 4 + index) * 3;
      const dx = this.player.x + drone.side * gap;
      const dy = this.player.y - 8 + bob;
      drone.x = approach(drone.x, dx, 12, dt);
      drone.y = approach(drone.y, dy, 12, dt);
    });
    this.drone = this.drones?.[1] || null;
    this.droneCd -= dt;
    if (this.drones?.length && this.droneCd <= 0) {
      this.droneCd = Math.max(0.32, 0.62 - sam * 0.08);
      this.drones.forEach((drone) => {
        const target = this.nearestEnemy(drone.x, drone.y);
        const ang = target ? Math.atan2(target.y - drone.y, target.x - drone.x) : -Math.PI / 2;
        const shots = sam >= 2 ? 2 : 1;
        for (let i = 0; i < shots; i += 1) {
          const spread = shots === 1 ? 0 : (i === 0 ? -0.18 : 0.18);
          this.missiles.push({
            x: drone.x,
            y: drone.y,
            vx: Math.cos(ang + spread) * 160,
            vy: Math.sin(ang + spread) * 160,
            life: 2.6,
            damage: SAM_DAMAGE[sam] || SAM_DAMAGE[0],
            homing: 4.2 + sam * 0.6,
            trail: [],
          });
        }
      });
    }

    const rapid = (this.save.abilities.rapid || 0) + (this.rapidBoost > 0 ? 2 : 0);
    this.fireCd -= dt * (this.quantumTime > 0 ? 2.5 : 1);
    this.firePlayer(dt, rapid);
    this.wingmanCd -= dt;
    if (this.wingmen && this.wingmanCd <= 0) {
      this.wingmanCd = this.quantumTime > 0 ? 0.11 : WINGMAN_INTERVAL;
      const wingmanGap = 56 * this.fighterScale();
      const wingmanDamage = WINGMAN_DAMAGE * (this.quantumTime > 0 ? 3 : 1);
      [-1, 1].forEach((side) => {
        this.pBullets.push({
          x: clamp(this.player.x + side * wingmanGap, 8, this.w - 8),
          y: this.player.y - 8 * this.fighterScale(),
          vx: 0,
          vy: -PLAYER_SHOT.wingman,
          dmg: wingmanDamage,
          pierce: 0,
          hit: [],
          kind: 'forward',
          color: this.quantumTime > 0 ? '#ffdd7a' : '#8af3ff',
        });
      });
    }

    if (this.waveTimer > 0) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.beginWave();
    }
    if (this.spawning) {
      this.spawnQueue.forEach((item) => { item.delay -= dt; });
      this.spawnQueue.filter((item) => item.delay <= 0).forEach((item) => {
        this.spawnEnemy(item.type, item.x, item.y, item.role, item.holdY, item.raidIndex);
        const spawned = this.enemies[this.enemies.length - 1];
        if (item.role === 'leader') this.squadLeader = spawned;
        if (item.role === 'escort') spawned.offset = item.offset;
      });
      this.spawnQueue = this.spawnQueue.filter((item) => item.delay > 0);
      if (!this.spawnQueue.length) this.spawning = false;
    }

    this.waveClock = (this.waveClock || 0) + dt;
    this.boatTimer -= dt;
    if (this.boatTimer <= 0 && !this.bossSpawned && !this.pace?.skipGround) {
      this.boatTimer = Math.max(5, 9 - this.level * 0.04);
      this.spawnBoat();
    }
    this.patrolTimer = (this.patrolTimer ?? 3) - dt;
    if (this.patrolTimer <= 0 && !this.bossSpawned && !this.pace?.skipGround) {
      this.patrolTimer = Math.max(3.5, 6 - this.level * 0.03);
      this.patrolIndex = (this.patrolIndex || 0) + 1;
      this.spawnPatrol(['tower', 'rover', 'skiff'][this.patrolIndex % 3]);
    }
    this.enemies.forEach((enemy) => {
      enemy.age = (enemy.age || 0) + dt;
      enemy.flash = Math.max(0, enemy.flash - dt);
      enemy.tankMuzzle = Math.max(0, (enemy.tankMuzzle || 0) - dt);
      enemy.stun = Math.max(0, (enemy.stun || 0) - dt);
      if (isGroundEnemyType(enemy.type)) {
        enemy.y = enemy.worldY + this.groundScroll;
        if (enemy.stun > 0) {
          if (enemy.y > this.h + enemy.r) {
            enemy.hp = 0;
            enemy.escaped = true;
          }
          return;
        }
        if (enemy.type === 'tank' || enemy.type === 'tower') {
          const want = Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);
          const turn = Math.atan2(Math.sin(want - enemy.aim), Math.cos(want - enemy.aim));
          enemy.aim += Math.max(-2.4 * dt, Math.min(2.4 * dt, turn));
        }
        if (enemy.type === 'tank') {
          enemy.lanePhase = (enemy.lanePhase || 0) + dt * 0.75;
          const routeX = this.groundRouteXAt('tank', enemy.worldY);
          const patrolWidth = Math.min(34, this.w * 0.08);
          const targetX = clamp(routeX + (enemy.laneOffset || 0) + Math.sin(enemy.lanePhase) * patrolWidth, 38, this.w - 38);
          enemy.previousX = enemy.x;
          enemy.x = approach(enemy.x, targetX, 1.8, dt);
          enemy.heading = clamp((enemy.x - enemy.previousX) / Math.max(dt, 0.001) / 90, -1, 1);
          enemy.fire -= dt;
          if (enemy.fire <= 0 && enemy.y > 70 && enemy.y < this.h * 0.62) {
            enemy.fire = Math.max(0.9, this.cfg.fireInterval * this.diff.fire * 1.25);
            this.turretShot(enemy, this.cfg.bulletSpeed * this.diff.speed * 0.58);
          }
        } else if (enemy.patrol) {
          if (enemy.type !== 'tower') enemy.x = this.groundRouteXAt(enemy.type === 'rover' || enemy.type === 'launcher' ? 'tank' : 'gunboat', enemy.worldY);
          enemy.fire -= dt;
          if (enemy.fire <= 0 && enemy.y > 30 && enemy.y < this.h * 0.6) {
            enemy.fire = this.cfg.fireInterval * this.diff.fire * (enemy.type === 'launcher' ? 2.8 : 1.8);
            if (enemy.type === 'launcher') launcherFire(this, enemy);
            else if (enemy.type === 'tower') this.turretShot(enemy, this.cfg.bulletSpeed * this.diff.speed * 0.55);
            else {
              const shot = this.aimShot(enemy, this.cfg.bulletSpeed * this.diff.speed * 0.6);
              this.pushEnemyShot(enemy, shot.vx, shot.vy, false);
            }
          }
        }
        if (enemy.y > this.h + enemy.r) {
          enemy.hp = 0;
          enemy.escaped = true;
        }
        return;
      }

      if (enemy.stun > 0) return;
      if (isAirThreat(enemy.type)) {
        updateAirThreat(this, enemy, dt);
        return;
      }
      enemy.phase += dt * 1.6;
      if (isBossType(enemy.type)) {
        const limit = enemy.maxHp / 14;
        enemy.guard = Math.min(limit, (enemy.guard ?? limit) + limit * dt);
        this.enrageBoss(enemy);
      }
      const fall = (enemy.r > 30 ? 70 : 110) * this.cfg.enemySpeedMul * this.diff.speed;
      if (enemy.r > 30) {
        if (enemy.y < enemy.holdY) enemy.y += fall * dt;
        const half = 64 * (enemy.scale || 1);
        const sway = Math.max(0, Math.min(70, this.w * 0.12, this.w * 0.5 - half - 10));
        enemy.x = this.w * 0.5 + Math.sin(enemy.phase * 0.7) * sway;
      } else if (enemy.role === 'raid') {
        const direction = enemy.homeX < this.w * 0.5 ? 1 : -1;
        if (!enemy.retreating) {
          enemy.y = Math.min(this.h * 0.48, enemy.y + fall * 1.5 * dt);
          enemy.x += direction * (100 + Math.sin(enemy.age * 5) * 32) * dt;
          if (enemy.age >= 1.8) enemy.retreating = true;
        } else {
          enemy.y -= 250 * dt;
          enemy.x += direction * 90 * dt;
          if (enemy.y < -50) {
            enemy.hp = 0;
            enemy.escaped = true;
          }
        }
      } else {
        if (enemy.role === 'leader' || enemy.role === 'escort') this.steerSquad(enemy, dt, fall);
        else {
          if (enemy.y < enemy.holdY) enemy.y += fall * dt;
          this.steerWaveEnemy(enemy, dt);
        }
        // Keep every enemy inside the strip the fighter can actually shoot.
        const reach = 34 * this.fighterScale();
        enemy.x = clamp(enemy.x, reach, this.w - reach);
      }
      const floorY = this.hudSafeTop() + (enemy.r > 30 ? 52 : enemy.r) * (enemy.scale || 1.28) + 4;
      // Retreating raiders must be able to leave, or the wave never ends.
      if (!enemy.retreating && enemy.y < floorY) enemy.y = floorY;
      if (enemy.role === 'raid' && (enemy.x < -60 || enemy.x > this.w + 60)) {
        enemy.hp = 0;
        enemy.escaped = true;
      }
      enemy.fire -= dt;
      if (enemy.fire <= 0 && enemy.y > 20) {
        enemy.fire = (this.cfg.fireInterval * this.diff.fire * (enemy.r > 30 ? 1 : this.cfg.enemyFireMul)) * (enemy.r > 30 ? 0.55 * (1 - 0.18 * (enemy.stage || 0)) : (0.9 + Math.random() * 0.35) * (this.waveHeat || 1));
        if (isBossType(enemy.type) && bossById(enemy.type).rockets) enemy.fire *= enemy.type === 'manticore' ? 3.2 : 2.2;
        this.enemyFire(enemy);
      }
      if (enemy.y > this.h + 20) {
        enemy.y = this.h + 20;
        if (this.level > 12) this.hitPlayer();
        enemy.hp = 0;
      }
    });

    this.pBullets.forEach((b) => {
      if (b.kind === 'sonic') {
        b.r = (b.r || 10) + (b.grow || 40) * dt;
        b.y += b.vy * dt;
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
    });
    this.eBullets.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; });
    this.missiles.forEach((m) => {
      m.life -= dt;
      const target = this.nearestEnemy(m.x, m.y);
      if (target) {
        const dx = target.x - m.x;
        const dy = target.y - m.y;
        const len = Math.hypot(dx, dy) || 1;
        const turn = m.homing || 4.2;
        m.vx = approach(m.vx, (dx / len) * 260, turn, dt);
        m.vy = approach(m.vy, (dy / len) * 260, turn, dt);
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.trail = m.trail || [];
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 12) m.trail.shift();
      if (m.life <= 0) m.dead = true;
    });
    this.eMissiles.forEach((m) => {
      m.life -= dt;
      const turn = m.turn ?? 2.4;
      if (this.player && turn) {
        const dx = this.player.x - m.x;
        const dy = this.player.y - m.y;
        const len = Math.hypot(dx, dy) || 1;
        const speed = m.speed || 180;
        m.vx = approach(m.vx, (dx / len) * speed, turn, dt);
        m.vy = approach(m.vy, (dy / len) * speed, turn, dt);
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.trail = m.trail || [];
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 10) m.trail.shift();
      if (m.life <= 0) m.dead = true;
    });

    this.pBullets.forEach((b) => {
      if (b.dead) return;
      this.enemies.forEach((enemy) => {
        if (enemy.hp <= 0 || enemy.cloaked || b.dead) return;
        if (b.hit && b.hit.includes(enemy)) return;
        const reach = b.kind === 'sonic' ? (b.r || 12) : 4;
        if (Math.hypot(b.x - enemy.x, b.y - enemy.y) < this.enemyHitR(enemy) + reach) {
          this.damageEnemy(enemy, b.dmg || 1, b.x, b.y);
          if (b.hit) b.hit.push(enemy);
          if ((b.pierce || 0) > 0) b.pierce -= 1;
          else b.dead = true;
        }
      });
    });

    this.missiles.forEach((m) => {
      if (m.dead) return;
      this.enemies.forEach((enemy) => {
        if (enemy.hp <= 0 || enemy.cloaked || m.dead) return;
        if (Math.hypot(m.x - enemy.x, m.y - enemy.y) < this.enemyHitR(enemy) + 6) {
          this.damageEnemy(enemy, m.damage, m.x, m.y);
          m.dead = true;
        }
      });
    });

    const livingEnemies = this.enemies.filter((e) => e.hp > 0);
    if (livingEnemies.length === 0 && this.enemies.length > 0) this.dropDueGifts(true);
    else this.dropDueGifts();
    this.enemies.filter((e) => e.hp <= 0 && !e.escaped).forEach((enemy) => {
      this.kills += 1;
      const boss = isBossType(enemy.type);
      if (boss) this.bossDown = true;
      const paid = this.replay ? 0 : runReward(this.level, this.kills - (this.bossDown ? 1 : 0), this.bossDown);
      if (boss) this.hooks.onWave(this.replay ? 'BOSS DOWN' : `BOSS DOWN · +${(paid - this.tokens).toFixed(0)} $BLUST`);
      this.tokens = paid;
      if (enemy.type === 'commander') this.floaters.push({ x: enemy.x, y: enemy.y, text: 'LEADER DOWN', life: 1 });
      this.addCombo(enemy);
      this.killSpeed = Math.min(1.7, this.killSpeed + 0.05);
      this.hooks.onSfx('explode');
      this.destroyFx(enemy);
      if (enemy.r > 30 && this.settings.shake) this.shake = 0.32;
      if (boss) {
        // Incoming fire goes at once, so the impact never hides a bullet that can still hit.
        this.eBullets = [];
        this.eMissiles = [];
        if (this.settings.shake) this.quake = QUAKE_TIME;
      }
      this.dropLoot(enemy);
    });
    this.enemies = this.enemies.filter((e) => e.hp > 0 && !e.escaped);

    const magnet = 70 + (this.save.abilities.magnet || 0) * 36 + (this.magnetBoost > 0 ? 50 : 0);
    const take = (arr, onTake) => {
      arr.forEach((item) => {
        item.y += item.vy * dt;
        const dx = this.player.x - item.x;
        const dy = this.player.y - item.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < magnet) {
          item.x += (dx / dist) * 160 * dt;
          item.y += (dy / dist) * 160 * dt;
        }
        if (dist < item.r + 16) {
          item.dead = true;
          onTake(item);
        }
        if (item.y > this.h + 20) item.dead = true;
      });
    };
    take(this.gifts, (gift) => {
      this.collected = Number((this.collected + gift.value).toFixed(2));
      this.giftsTaken += 1;
      this.score += 25;
      this.burst(gift.x, gift.y, '#ffd36a', 10);
      const side = this.player.x > this.w * 0.55 ? -78 : 78;
      this.floaters.push({
        x: clamp(this.player.x + side, 70, this.w - 70),
        y: Math.max(this.hudSafeTop() + 24, this.player.y - 86),
        text: '+25 POINTS',
        life: 0.95,
      });
      this.hooks.onSfx('gift');
      this.hooks.onHud(this.hud());
    });
    take(this.powerups, (p) => {
      if (p.kind === 'shield') this.shield += 1;
      if (p.kind === 'lane' || p.kind === 'spread') this.laneBoost = 7;
      if (p.kind === 'repair') this.hp = Math.min(this.maxHp, this.hp + 1);
      if (p.kind === 'rapid') this.rapidBoost = 6;
      if (p.kind === 'speed') this.speedBoost = 7;
      if (p.kind === 'pierce') this.pierce = 8;
      if (p.kind === 'cloak') this.invuln = Math.max(this.invuln, 2.6);
      if (p.kind === 'overdrive') this.overdrive = 7;
      if (p.kind === 'magnet') this.magnetBoost = 8;
      if (p.kind === 'nova') {
        this.enemies.forEach((enemy) => { enemy.hp -= 2; });
        this.eBullets = [];
        this.eMissiles = [];
      }
      if (p.kind === 'bomb') {
        this.enemies.forEach((enemy) => { enemy.hp -= 4; });
        this.eBullets = [];
        this.eMissiles = [];
      }
      this.burst(p.x, p.y, '#3de0ff', 10);
      this.floaters.push({
        x: clamp(this.player.x + (this.player.x > this.w * 0.55 ? -70 : 70), 56, this.w - 56),
        y: Math.max(this.hudSafeTop() + 24, this.player.y - 78),
        text: DROP_LABELS[p.kind] || p.kind,
        life: 0.85,
      });
      this.hooks.onSfx('gift');
      this.hooks.onHud(this.hud());
    });
    this.gifts = this.gifts.filter((g) => !g.dead);
    this.powerups = this.powerups.filter((g) => !g.dead);

    this.eBullets.forEach((b) => {
      if (!this.player || this.ended) return;
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < this.player.r + (b.r || 5) + 1) {
        b.dead = true;
        this.hitPlayer();
      }
    });
    this.eMissiles.forEach((m) => {
      if (!this.player || this.ended) return;
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < this.player.r + 8) {
        m.dead = true;
        this.hitPlayer();
      }
    });
    this.enemies.forEach((enemy) => {
      if (!this.player || this.ended) return;
      if (isGroundEnemyType(enemy.type) || enemy.hp <= 0 || enemy.stun > 0) return;
      if (Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < this.enemyHitR(enemy) + this.player.r) this.hitPlayer();
    });
    this.pBullets = this.pBullets.filter((b) => !b.dead && b.y > -20 && b.x > -20 && b.x < this.w + 20);
    this.eBullets = this.eBullets.filter((b) => !b.dead && b.y < this.h + 20 && b.y > -30 && b.x > -30 && b.x < this.w + 30);
    this.missiles = this.missiles.filter((m) => !m.dead && m.y > -30 && m.y < this.h + 30 && m.x > -30 && m.x < this.w + 30);
    this.eMissiles = this.eMissiles.filter((m) => !m.dead && m.y > -40 && m.y < this.h + 40 && m.x > -40 && m.x < this.w + 40);

    if (!this.ended && !this.spawning && this.waveIndex > 0 && this.enemies.every((e) => e.patrol) && this.waveTimer <= 0) {
      if (this.bossSpawned) {
        // Hold the win briefly so the boss explosion can play out.
        if (this.gifts.length === 0) {
          if (!this.winTimer) {
            this.winTimer = 1.4;
            this.eBullets = [];
            this.eMissiles = [];
          } else {
            this.winTimer -= dt;
            if (this.winTimer <= 0) this.finish(true);
          }
        }
      } else {
        this.waveTimer = this.cfg.waveBreak;
      }
    }
  }

  drawBattlefield(ctx) {
    const dark = this.settings.theme === 'dark';
    const index = this.map.biome;
    const biome = BIOMES[index];
    const key = `${index}:${this.map.seed}:${this.w}:${dark}`;
    if (!this.ground || this.groundKey !== key) {
      this.ground = buildGround(index, this.w, Math.min(this.canvas.width / this.w, 1.5), dark, this.map.seed);
      this.groundKey = key;
    }
    const scroll = this.groundScroll || 0;
    drawGround(ctx, this.ground, this.w, this.h, scroll);

    const route = (type) => {
      ctx.beginPath();
      for (let y = -20; y <= this.h + 20; y += 12) {
        const x = this.groundRouteXAt(type, y - scroll);
        if (y === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };
    route('gunboat');
    ctx.strokeStyle = biome.road;
    ctx.lineWidth = 76;
    ctx.stroke();
    route('gunboat');
    ctx.strokeStyle = biome.water;
    ctx.lineWidth = 62;
    ctx.stroke();
    route('gunboat');
    ctx.strokeStyle = dark ? 'rgba(172, 219, 190, 0.18)' : 'rgba(221, 248, 218, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    route('tank');
    ctx.strokeStyle = biome.road;
    ctx.lineWidth = 56;
    ctx.stroke();
    route('tank');
    ctx.strokeStyle = dark ? '#4b514a' : '#77796a';
    ctx.lineWidth = 44;
    ctx.stroke();
    route('tank');
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = -scroll;
    ctx.strokeStyle = dark ? 'rgba(233, 213, 153, 0.7)' : 'rgba(249, 232, 183, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  draw() {
    const ctx = this.ctx;
    // A boss kill hits hard and dies away; the picture zooms in a little so no edge shows.
    const impact = this.quake > 0 && !this.paused ? (this.quake / QUAKE_TIME) ** 1.5 : 0;
    const px = this.canvas.width / this.w;
    const py = this.canvas.height / this.h;
    const amp = impact * 18 * px;
    const zoom = 1 + (amp * 2.4) / this.canvas.width;
    const jitter = () => (Math.random() - 0.5) * 2 * amp + (this.shake > 0 ? (Math.random() - 0.5) * 6 : 0);
    ctx.setTransform(px * zoom, 0, 0, py * zoom,
      jitter() - (this.canvas.width * (zoom - 1)) / 2,
      jitter() - (this.canvas.height * (zoom - 1)) / 2);
    const dark = this.settings.theme === 'dark';
    this.drawBattlefield(ctx);
    if (this.settings.graphics !== 'low') drawClouds(ctx, this.map.biome, this.w, this.h, this.groundScroll || 0);
    const pulse = 1 + Math.sin((this.levelTime || 0) * 6) * 0.12;
    this.gifts.forEach((gift) => {
      drawGlow(ctx, '#ffd36a', gift.x, gift.y, 28 * pulse, 0.8);
      drawGift(ctx, gift.x, gift.y);
    });
    this.powerups.forEach((p) => {
      drawGlow(ctx, '#7af0ff', p.x, p.y, 24 * pulse, 0.75);
      drawPowerup(ctx, p.kind, p.x, p.y);
    });
    this.enemies.forEach((enemy) => {
      if (enemy.type === 'gunboat' || enemy.type === 'skiff') this.drawWake(ctx, enemy);
      if (isBossType(enemy.type)) drawGlow(ctx, '#ff4466', enemy.x, enemy.y, 76 * (enemy.scale || 1.5) * pulse, 0.45);
      if (enemy.cloaked) ctx.globalAlpha = 0.2;
      enemySprite(ctx, enemy.type, enemy.x, enemy.y, enemy.scale || 1.28, enemy.flash > 0, this.map.biome, enemy.heading || 0);
      if (enemy.type === 'tank' || enemy.type === 'tower') drawTurret(ctx, enemy);
      if (enemy.type === 'chopper') drawRotor(ctx, enemy, this.levelTime || 0);
      if (enemy.type === 'commander') drawHealth(ctx, enemy);
      if (enemy.type === 'kamikaze') drawDroneRotors(ctx, enemy, this.levelTime || 0);
      ctx.globalAlpha = 1;
    });
    drawWarfare(this, ctx);
    this.pBullets.forEach((b) => drawBullet(ctx, b.x, b.y, b.color || (this.overdrive > 0 ? '#ffe08a' : '#fff4a8'), false, false, Math.atan2(b.vy, b.vx) + Math.PI / 2, b.kind || 'forward', b.r));
    if (this.laserBeam && this.player) this.drawLaser(ctx);
    this.drawAllies(ctx);
    this.missiles.forEach((m) => drawMissile(ctx, m.x, m.y, Math.atan2(m.vy, m.vx) + Math.PI / 2, m.trail, m.color));
    if (this.player && this.playing) {
      const blink = this.invuln > 0 && Math.floor(this.invuln * 16) % 2 === 0;
      if (!blink) {
        if (this.wingmen) {
          const wingmanGap = 56 * this.fighterScale();
          [-1, 1].forEach((side) => {
            fighterSprite(
              ctx,
              this.save.selectedSkin,
              clamp(this.player.x + side * wingmanGap, 18, this.w - 18),
              this.player.y + 8,
              this.fighterScale() * 0.56,
              this.player.bank || 0,
              10,
            );
          });
        }
        const size = this.fighterScale();
        const flicker = 0.85 + Math.random() * 0.3;
        ctx.globalCompositeOperation = 'lighter';
        drawGlow(ctx, '#3db8ff', this.player.x, this.player.y + 22 * size, 15 * size * flicker, 0.9);
        ctx.globalCompositeOperation = 'source-over';
        fighterSprite(ctx, this.save.selectedSkin, this.player.x, this.player.y, size, this.player.bank || 0);
        (this.drones || []).forEach((drone) => {
          ctx.save();
          ctx.translate(drone.x, drone.y);
          ctx.scale(this.fighterScale() * 0.42, this.fighterScale() * 0.42);
          drawGlow(ctx, '#7af0ff', 0, 0, 16, 0.7);
          ctx.fillStyle = '#041820';
          ctx.beginPath();
          ctx.ellipse(0, 0, 10, 6.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e8fbff';
          ctx.beginPath();
          ctx.ellipse(0, 0, 8.2, 5.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#147a96';
          ctx.fillRect(-2, -1.6, 4, 3.2);
          ctx.fillStyle = '#3de0ff';
          ctx.fillRect(-12, -1.6, 3.2, 3.2);
          ctx.fillRect(8.8, -1.6, 3.2, 3.2);
          ctx.fillStyle = '#ffb15a';
          ctx.fillRect(-1.4, 5, 2.8, 5);
          ctx.restore();
        });
      }
      if (this.shield > 0) {
        ctx.strokeStyle = 'rgba(109,255,176,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (this.quantumTime > 0) {
        ctx.strokeStyle = 'rgba(255, 221, 122, 0.88)';
        ctx.lineWidth = 2.4;
        ctx.shadowColor = '#ffd36a';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, 34 * this.fighterScale(), 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      if (this.killSpeed > 1.08) {
        ctx.strokeStyle = 'rgba(255, 224, 138, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.player.x - 8, this.player.y + 22);
        ctx.lineTo(this.player.x, this.player.y + 30 + (this.killSpeed - 1) * 18);
        ctx.lineTo(this.player.x + 8, this.player.y + 22);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 248, 230, 0.95)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, Math.max(4, this.player.r * 0.28), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff8e6';
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    this.fx.draw(ctx);
    this.eBullets.forEach((b) => drawBullet(ctx, b.x, b.y, b.color || '#ff7a45', true, b.aimed, Math.atan2(b.vy, b.vx) + Math.PI / 2, b.kind || 'orb'));
    this.eMissiles.forEach((m) => drawMissile(ctx, m.x, m.y, Math.atan2(m.vy, m.vx) + Math.PI / 2, m.trail, m.color));
    const floaterSize = Math.max(13, Math.min(18, this.w * 0.042));
    ctx.font = `800 ${floaterSize}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.floaters.forEach((f) => {
      ctx.globalAlpha = Math.max(0, f.life);
      const width = ctx.measureText(f.text).width;
      const x = clamp(f.x, width * 0.5 + 10, this.w - width * 0.5 - 10);
      ctx.fillStyle = dark ? 'rgba(12, 10, 18, 0.88)' : 'rgba(255, 250, 236, 0.88)';
      ctx.fillRect(x - width * 0.5 - 6, f.y - floaterSize * 0.7, width + 12, floaterSize * 1.4);
      ctx.fillStyle = dark ? '#ffd089' : '#8a4a10';
      ctx.fillText(f.text, x, f.y);
    });
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
    if (this.paused) {
      ctx.fillStyle = dark ? 'rgba(4, 6, 14, 0.55)' : 'rgba(18, 80, 110, 0.38)';
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.fillStyle = dark ? '#f4efe6' : '#fff8e8';
      ctx.font = '700 28px Segoe UI, sans-serif';
      ctx.fillText('Paused', this.w / 2, this.h / 2);
    }
    const flash = this.quake > 0 ? (this.quake - (QUAKE_TIME - 0.25)) / 0.25 : 0; // burst in the first quarter second
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 244, 214, ${0.45 * Math.min(1, flash)})`;
      ctx.fillRect(-40, -40, this.w + 80, this.h + 80);
    }
  }

  loop(now) {
    const fpsLimit = Number(this.settings.fpsLimit) || 0;
    if (fpsLimit > 0) {
      // Screen refresh times jitter by a millisecond or so. Schedule against a running target
      // with some slack, or a 60 limit on a 60 Hz screen throws away every early frame.
      const frameInterval = 1000 / fpsLimit;
      const due = this.nextFrame || 0;
      if (now < due - 3) {
        requestAnimationFrame((t) => this.loop(t));
        return;
      }
      this.nextFrame = Math.max(due, now - frameInterval) + frameInterval;
    }
    const raw = Math.max(0.001, (now - this.last) / 1000);
    const dt = Math.min(MAX_DT, raw);
    this.last = now;
    this.frames += 1;
    this.fpsClock += raw;
    if (this.fpsClock >= 0.5) {
      this.fps = Math.round(this.frames / this.fpsClock);
      this.frames = 0;
      this.fpsClock = 0;
      if (this.playing) this.hooks.onHud(this.hud());
    }
    if (this.shake > 0) this.shake -= dt;
    if (this.quake > 0 && !this.paused) {
      this.quake -= dt;
    }
    this.update(dt);
    this.draw();
    requestAnimationFrame((t) => this.loop(t));
  }
}

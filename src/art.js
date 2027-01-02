import { isGroundEnemyType } from './levels.js';
import { PLAYER_SHOT_LOOK } from './combat-config.js';

export const SKIN_ART = {
  scout: { body: '#3de0ff', wing: '#d7fbff', engine: '#9af6ff', accent: '#147a96', glow: '#7af0ff' },
  vanguard: { body: '#6d8dff', wing: '#e4ebff', engine: '#b7c8ff', accent: '#2a3f8f', glow: '#9eb4ff' },
  eclipse: { body: '#2a2444', wing: '#c9a6ff', engine: '#e0c6ff', accent: '#6d4dff', glow: '#c9a6ff' },
  aurora: { body: '#2ad4a4', wing: '#ffe7a3', engine: '#8dffd8', accent: '#0d6e58', glow: '#7dffd0' },
  titan: { body: '#d4a24a', wing: '#ffefc8', engine: '#ffb347', accent: '#6d4a1c', glow: '#ffd27a' },
  nova: { body: '#ff8a3a', wing: '#ffe0b0', engine: '#ffd27a', accent: '#a34a12', glow: '#ffb060' },
  wraith: { body: '#ff4fd8', wing: '#ffd0f4', engine: '#ff9aee', accent: '#7a1d68', glow: '#ff8ae8' },
  helios: { body: '#ffe08a', wing: '#fff6d2', engine: '#fff1a8', accent: '#b8860b', glow: '#ffe7a0' },
  bastion: { body: '#4ec4d9', wing: '#d5f6ff', engine: '#9fe8f5', accent: '#1d5d6b', glow: '#8eecff' },
  comet: { body: '#ff5d73', wing: '#ffd0d8', engine: '#ff9aa8', accent: '#8a2030', glow: '#ff8a9a' },
};

export const ENEMY_ART = {
  skitter: { body: '#ff5d73', trim: '#ffd0d8', r: 16 },
  lance: { body: '#ff8a3a', trim: '#ffe0b0', r: 18 },
  dart: { body: '#ffe14a', trim: '#fff6c8', r: 15 },
  weaver: { body: '#f0c14a', trim: '#fff1c2', r: 18 },
  spiral: { body: '#b57bff', trim: '#efe0ff', r: 18 },
  mine: { body: '#ff6b4a', trim: '#ffd0c2', r: 17 },
  bulwark: { body: '#8ea4bb', trim: '#d5e2ee', r: 24 },
  prism: { body: '#5ce1ff', trim: '#e7fbff', r: 20 },
  hexwing: { body: '#ff4fd8', trim: '#ffd0f4', r: 22 },
  howler: { body: '#ff7a45', trim: '#ffd2b8', r: 20 },
  carrier: { body: '#2fd6a8', trim: '#c8ffe9', r: 26 },
  sentinel: { body: '#7aa2ff', trim: '#dce6ff', r: 22 },
  razor: { body: '#ff4d6d', trim: '#ffd0dc', r: 17 },
  wasp: { body: '#ffd23a', trim: '#fff3b0', r: 16 },
  viper: { body: '#3dffb0', trim: '#d4ffe9', r: 18 },
  talon: { body: '#ff7a3a', trim: '#ffd2b0', r: 19 },
  cobra: { body: '#7dff6a', trim: '#e4ffd8', r: 20 },
  rook: { body: '#9aa7ff', trim: '#e4e8ff', r: 21 },
  falcon: { body: '#ff9f43', trim: '#ffe0b8', r: 18 },
  hornet: { body: '#ffd000', trim: '#fff4b0', r: 16 },
  phantom: { body: '#6b5cff', trim: '#d8d2ff', r: 18 },
  striker: { body: '#3ec6ff', trim: '#d4f6ff', r: 19 },
  lynx: { body: '#ff6b9a', trim: '#ffd6e6', r: 17 },
  kestrel: { body: '#7dffb0', trim: '#e0ffe9', r: 17 },
  mantis: { body: '#b6ff4a', trim: '#f0ffc8', r: 18 },
  spectre: { body: '#8ad4ff', trim: '#e8f7ff', r: 18 },
  raptor: { body: '#ff4d2e', trim: '#ffd0c4', r: 19 },
  scythe: { body: '#d46bff', trim: '#f3d8ff', r: 18 },
  bomber: { body: '#c4a06a', trim: '#ffe6c2', r: 24 },
  vortex: { body: '#4d7cff', trim: '#d6e2ff', r: 18 },
  needle: { body: '#f4f7ff', trim: '#9af4ff', r: 15 },
  forge: { body: '#ff8a3a', trim: '#ffd2b0', r: 22 },
  mirage: { body: '#7af0e0', trim: '#d8fff8', r: 18 },
  harrier: { body: '#5aa0ff', trim: '#dcecff', r: 20 },
  gale: { body: '#5ce1ff', trim: '#e7fbff', r: 18 },
  obsidian: { body: '#2a2438', trim: '#ffd36a', r: 20 },
  manta: { body: '#1fa6a0', trim: '#bffff4', r: 21 },
  chopper: { body: '#6f8a3a', trim: '#e6f0a8', r: 19 },
  twinfang: { body: '#b8423a', trim: '#ffd9c2', r: 20 },
  saucer: { body: '#8a67d6', trim: '#eadcff', r: 19 },
  delta: { body: '#3d4a63', trim: '#ffcf5a', r: 17 },
  scorpion: { body: '#c2572f', trim: '#ffe0a8', r: 20 },
  kamikaze: { body: '#d9382f', trim: '#1c1f26', r: 15 },
  stealth: { body: '#2b3040', trim: '#6f7a99', r: 22 },
  shieldbot: { body: '#1f7f9c', trim: '#b8f4ff', r: 18 },
  launcher: { body: '#5c6b4a', trim: '#ff6a3a', r: 23 },
  tank: { body: '#657d69', trim: '#d2b56e', r: 25 },
  bunker: { body: '#84909a', trim: '#e2c17a', r: 24 },
  tower: { body: '#8d98a3', trim: '#c2604f', r: 21 },
  rover: { body: '#8a7a55', trim: '#e0604a', r: 19 },
  skiff: { body: '#5f7f91', trim: '#ffb347', r: 18 },
  gunboat: { body: '#55788a', trim: '#a7e4ef', r: 28 },
  commander: { body: '#ffb21f', trim: '#fff2c2', r: 24 },
  overseer: { body: '#ff3355', trim: '#ffd36a', r: 40 },
  hailstorm: { body: '#5f7f4a', trim: '#e8ff9a', r: 46 },
  trident: { body: '#1fb5a8', trim: '#c8fff4', r: 45 },
  novarack: { body: '#a23fd0', trim: '#ffc4fb', r: 46 },
  manticore: { body: '#c2462c', trim: '#ffd9a0', r: 48 },
  warden: { body: '#6aa8ff', trim: '#dcecff', r: 42 },
  hydra: { body: '#39d6a6', trim: '#d7fff2', r: 42 },
  reaper: { body: '#c45cff', trim: '#f0d8ff', r: 42 },
  queen: { body: '#c084ff', trim: '#f3e8ff', r: 44 },
  tempest: { body: '#4ad2ff', trim: '#d8f7ff', r: 43 },
  colossus: { body: '#c4a06a', trim: '#ffe6c2', r: 46 },
  crown: { body: '#ffd36a', trim: '#fff4cc', r: 46 },
  seraph: { body: '#ffe08a', trim: '#fff6d8', r: 44 },
  dread: { body: '#8ea0b8', trim: '#e4eef8', r: 48 },
  hollow: { body: '#7a6cff', trim: '#ddd8ff', r: 44 },
  leviathan: { body: '#2ec8b0', trim: '#d4fff6', r: 48 },
  omen: { body: '#ff6b9a', trim: '#ffd6e6', r: 45 },
  tyrant: { body: '#ff5a3a', trim: '#ffd0c4', r: 48 },
  apex: { body: '#f4f7ff', trim: '#9af4ff', r: 50 },
};

const BOSS_TYPES = new Set([
  'hailstorm', 'trident', 'novarack', 'manticore',
  'overseer', 'warden', 'hydra', 'reaper', 'queen', 'tempest', 'colossus', 'crown',
  'seraph', 'dread', 'hollow', 'leviathan', 'omen', 'tyrant', 'apex',
]);

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function strokePoly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.stroke();
}

function engines(ctx, color, spots) {
  ctx.fillStyle = color;
  spots.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function canopy(ctx, y = -8) {
  const glass = ctx.createLinearGradient(0, y - 5, 0, y + 5);
  glass.addColorStop(0, '#ffffff');
  glass.addColorStop(0.45, '#b8f4ff');
  glass.addColorStop(1, '#3a8aaa');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, y, 3.4, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-1, y - 1.4, 1.1, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function thrusterTrail(ctx, color, spots) {
  spots.forEach(([x, y]) => {
    const trail = ctx.createLinearGradient(x, y, x, y + 16);
    trail.addColorStop(0, color);
    trail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x - 2.2, y);
    ctx.lineTo(x + 2.2, y);
    ctx.lineTo(x + 0.6, y + 15);
    ctx.lineTo(x - 0.6, y + 15);
    ctx.closePath();
    ctx.fill();
  });
}

export function drawFighter(ctx, skinId, x, y, scale = 1, flash = false, drone = false) {
  const art = SKIN_ART[skinId] || SKIN_ART.scout;
  const body = flash ? '#ffffff' : art.body;
  const wing = flash ? '#ffffff' : art.wing;
  const engine = flash ? '#ffffff' : art.engine;
  const accent = flash ? '#ffffff' : art.accent;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.shadowColor = flash ? '#ffffff' : art.glow;
  ctx.shadowBlur = flash ? 10 : 8;

  if (skinId === 'vanguard') {
    thrusterTrail(ctx, engine, [[-12, 18], [0, 20], [12, 18]]);
    engines(ctx, engine, [[-12, 16, 3.2, 6.4], [0, 18, 3.6, 7.2], [12, 16, 3.2, 6.4]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[-4, -4], [-28, 4], [-24, 14], [-8, 8], [8, 8], [24, 14], [28, 4], [4, -4]]);
    ctx.fillStyle = accent;
    poly(ctx, [[-18, 4], [-12, 3], [-11, 12], [-16, 13]]);
    poly(ctx, [[18, 4], [12, 3], [11, 12], [16, 13]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -24], [8, -8], [9, 6], [6, 16], [0, 19], [-6, 16], [-9, 6], [-8, -8]]);
    ctx.strokeStyle = wing;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 14);
    ctx.stroke();
  } else if (skinId === 'eclipse') {
    thrusterTrail(ctx, engine, [[-5, 16], [5, 16]]);
    engines(ctx, engine, [[-5, 14, 2.4, 5.6], [5, 14, 2.4, 5.6]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[0, -10], [26, 0], [18, 6], [0, 1], [-18, 6], [-26, 0]]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, 1);
    ctx.lineTo(-22, 3);
    ctx.moveTo(10, 1);
    ctx.lineTo(22, 3);
    ctx.stroke();
    ctx.fillStyle = body;
    poly(ctx, [[0, -26], [4.5, -8], [5, 8], [3, 15], [0, 17], [-3, 15], [-5, 8], [-4.5, -8]]);
    ctx.fillStyle = accent;
    ctx.fillRect(-1.2, -4, 2.4, 12);
  } else if (skinId === 'aurora') {
    thrusterTrail(ctx, engine, [[-8, 18], [8, 18]]);
    engines(ctx, engine, [[-8, 16, 3, 6.5], [8, 16, 3, 6.5]]);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = wing;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 1, 17, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 1, 12, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    ctx.fillStyle = wing;
    poly(ctx, [[0, -3], [23, 12], [10, 8], [0, 5], [-10, 8], [-23, 12]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -22], [6.5, -6], [6, 12], [0, 18], [-6, 12], [-6.5, -6]]);
  } else if (skinId === 'titan') {
    thrusterTrail(ctx, engine, [[-10, 20], [10, 20]]);
    engines(ctx, engine, [[-10, 18, 4, 7], [10, 18, 4, 7]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    ctx.fillRect(-28, -1, 56, 11);
    ctx.fillStyle = accent;
    ctx.fillRect(-20, -5, 6, 16);
    ctx.fillRect(14, -5, 6, 16);
    ctx.fillStyle = body;
    poly(ctx, [[-8, -16], [8, -16], [11, 12], [0, 17], [-11, 12]]);
    ctx.fillStyle = wing;
    poly(ctx, [[-3, -22], [3, -22], [4, -14], [-4, -14]]);
    ctx.fillStyle = accent;
    ctx.fillRect(-4, -6, 8, 8);
  } else if (skinId === 'nova') {
    thrusterTrail(ctx, engine, [[-7, 18], [7, 18]]);
    engines(ctx, engine, [[-7, 16, 3, 6.5], [7, 16, 3, 6.5]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[0, -5], [8, 1], [26, -4], [13, 10], [17, 18], [0, 10], [-17, 18], [-13, 10], [-26, -4], [-8, 1]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -22], [6.5, -6], [5, 12], [0, 17], [-5, 12], [-6.5, -6]]);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'wraith') {
    thrusterTrail(ctx, engine, [[0, 18]]);
    engines(ctx, engine, [[0, 16, 4, 7]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[0, -8], [28, 2], [16, 16], [0, 7], [-16, 16], [-28, 2]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [5, -2], [11, 14], [0, 8], [-11, 14], [-5, -2]]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-18, 8);
    ctx.moveTo(8, 2);
    ctx.lineTo(18, 8);
    ctx.stroke();
  } else if (skinId === 'helios') {
    thrusterTrail(ctx, engine, [[-6, 19], [6, 19]]);
    engines(ctx, engine, [[-6, 17, 3, 6.5], [6, 17, 3, 6.5]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.arc(0, 2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = body;
    poly(ctx, [[0, -26], [5.5, -8], [5, 12], [0, 17], [-5, 12], [-5.5, -8]]);
  } else if (skinId === 'bastion') {
    thrusterTrail(ctx, engine, [[-9, 18], [9, 18]]);
    engines(ctx, engine, [[-9, 16, 3.4, 6.4], [9, 16, 3.4, 6.4]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[-4, -9], [23, -3], [27, 12], [10, 15], [-10, 15], [-27, 12], [-23, -3], [4, -9]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [12, -7], [13, 11], [0, 17], [-13, 11], [-12, -7]]);
    ctx.fillStyle = accent;
    ctx.fillRect(-7, -3, 14, 9);
    ctx.strokeStyle = wing;
    ctx.lineWidth = 1.2;
    strokePoly(ctx, [[0, -18], [10, -6], [11, 10], [0, 15], [-11, 10], [-10, -6]]);
  } else if (skinId === 'comet') {
    ctx.shadowBlur = 6;
    ctx.strokeStyle = engine;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, 16);
    ctx.lineTo(-6, 34);
    ctx.moveTo(2, 16);
    ctx.lineTo(6, 36);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[0, -1], [19, 10], [6, 8], [0, 13], [-6, 8], [-19, 10]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -24], [7.5, -2], [4, 16], [0, 21], [-4, 16], [-7.5, -2]]);
  } else {
    thrusterTrail(ctx, engine, [[-8, 20], [8, 20]]);
    engines(ctx, engine, [[-8, 17, 3.6, 8], [8, 17, 3.6, 8], [0, 19, 2.6, 7]]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = wing;
    poly(ctx, [[-4, -8], [-30, 2], [-26, 14], [-10, 8], [10, 8], [26, 14], [30, 2], [4, -8]]);
    ctx.fillStyle = accent;
    poly(ctx, [[-20, 2], [-12, 0], [-10, 12], [-18, 13]]);
    poly(ctx, [[20, 2], [12, 0], [10, 12], [18, 13]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -28], [7, -12], [8, 6], [5, 18], [0, 22], [-5, 18], [-8, 6], [-7, -12]]);
    ctx.fillStyle = wing;
    poly(ctx, [[-5, 8], [-12, 20], [-2, 14]]);
    poly(ctx, [[5, 8], [12, 20], [2, 14]]);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-16, 4);
    ctx.moveTo(6, -4);
    ctx.lineTo(16, 4);
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
  canopy(ctx, skinId === 'titan' ? -8 : -8);
  ctx.fillStyle = accent;
  ctx.fillRect(-5.5, 10, 3, 2);
  ctx.fillRect(2.5, 10, 3, 2);

  if (drone) drawAttachedDrone(ctx, 18, -2, art.glow);
  ctx.restore();
}

export function drawAttachedDrone(ctx, x, y, glow = '#7af0ff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#d7fbff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.2, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#147a96';
  ctx.fillRect(-1.4, -1.2, 2.8, 2.4);
  ctx.fillStyle = '#9af6ff';
  ctx.fillRect(-7, -1, 2.2, 2);
  ctx.fillRect(4.8, -1, 2.2, 2);
  ctx.fillStyle = '#ffb15a';
  ctx.fillRect(-0.8, 3.2, 1.6, 3.2);
  ctx.restore();
}

let showAura = true;

function drawBossAura(ctx, color, radius) {
  if (!showAura) return;
  const pulse = 0.55 + Math.sin(Date.now() / 180) * 0.2;
  ctx.save();
  ctx.globalAlpha = 0.18 * pulse;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 2, radius + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBossEyes(ctx, spots, color = '#ffef9a') {
  spots.forEach(([ex, ey, r]) => {
    ctx.fillStyle = '#1a0608';
    ctx.beginPath();
    ctx.ellipse(ex, ey, r + 1.4, r + 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(ex, ey, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - r * 0.25, ey - r * 0.2, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawOverseer(ctx, body, trim) {
  drawBossAura(ctx, '#ff3355', 52);
  ctx.fillStyle = '#2a0810';
  poly(ctx, [[-18, -10], [-58, -28], [-50, 4], [-62, 22], [-34, 16], [-22, 0]]);
  poly(ctx, [[18, -10], [58, -28], [50, 4], [62, 22], [34, 16], [22, 0]]);
  ctx.fillStyle = '#ff6b4a';
  poly(ctx, [[-48, -18], [-60, -34], [-38, -16]]);
  poly(ctx, [[48, -18], [60, -34], [38, -16]]);
  ctx.fillStyle = '#4a1420';
  poly(ctx, [[-28, 8], [-36, 28], [-18, 22]]);
  poly(ctx, [[28, 8], [36, 28], [18, 22]]);
  ctx.fillStyle = body;
  poly(ctx, [[0, -30], [28, -14], [34, 10], [18, 32], [-18, 32], [-34, 10], [-28, -14]]);
  ctx.fillStyle = '#5a1020';
  poly(ctx, [[0, -16], [16, -4], [14, 16], [0, 24], [-14, 16], [-16, -4]]);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.6;
  strokePoly(ctx, [[0, -30], [28, -14], [34, 10], [18, 32], [-18, 32], [-34, 10], [-28, -14]]);
  ctx.fillStyle = '#1a0608';
  ctx.fillRect(-22, -8, 8, 16);
  ctx.fillRect(14, -8, 8, 16);
  drawBossEyes(ctx, [[0, 0, 9]], '#ffe08a');
  ctx.fillStyle = '#1a0608';
  poly(ctx, [[-14, 18], [-8, 30], [-3, 20], [3, 20], [8, 30], [14, 18], [8, 24], [-8, 24]]);
  ctx.fillStyle = '#ff8a3a';
  ctx.fillRect(-26, 26, 10, 14);
  ctx.fillRect(16, 26, 10, 14);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(-23.5, 38, 5, 6);
  ctx.fillRect(18.5, 38, 5, 6);
  ctx.fillStyle = trim;
  poly(ctx, [[-10, -26], [0, -46], [10, -26]]);
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath();
  ctx.arc(0, -44, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawHydra(ctx, body, trim) {
  drawBossAura(ctx, '#39d6a6', 38);
  ctx.fillStyle = '#0d2a22';
  poly(ctx, [[-24, 4], [0, 18], [24, 4], [16, 22], [-16, 22]]);
  [[-20, 0, -0.28], [0, -14, 0], [20, 0, 0.28]].forEach(([hx, hy, tilt]) => {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tilt);
    ctx.fillStyle = body;
    poly(ctx, [[0, -16], [12, -4], [10, 12], [0, 18], [-10, 12], [-12, -4]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-7, -10], [-14, -24], [-2, -12]]);
    poly(ctx, [[7, -10], [14, -24], [2, -12]]);
    ctx.fillStyle = '#071610';
    poly(ctx, [[-7, 8], [-3, 16], [0, 10], [3, 16], [7, 8]]);
    drawBossEyes(ctx, [[-3.6, -2, 2.4], [3.6, -2, 2.4]], '#ffe08a');
    ctx.restore();
  });
  ctx.fillStyle = '#ff6b4a';
  ctx.fillRect(-5, 20, 10, 6);
}

function drawQueen(ctx, body, trim) {
  drawBossAura(ctx, '#c084ff', 40);
  ctx.fillStyle = '#4a2068';
  poly(ctx, [[-10, 0], [-40, -16], [-32, 8], [-42, 18], [-18, 12]]);
  poly(ctx, [[10, 0], [40, -16], [32, 8], [42, 18], [18, 12]]);
  ctx.fillStyle = body;
  poly(ctx, [[0, -8], [18, 2], [16, 20], [0, 28], [-16, 20], [-18, 2]]);
  ctx.fillStyle = '#2a1040';
  poly(ctx, [[0, 2], [9, 8], [7, 18], [0, 22], [-7, 18], [-9, 8]]);
  ctx.fillStyle = trim;
  poly(ctx, [[-16, -6], [-12, -28], [-4, -12], [0, -34], [4, -12], [12, -28], [16, -6]]);
  drawBossEyes(ctx, [[-5.5, 6, 2.8], [5.5, 6, 2.8]], '#ffd0ff');
  ctx.fillStyle = '#ff4fd8';
  ctx.fillRect(-4, 22, 8, 8);
  ctx.strokeStyle = '#ffd0f4';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-18, 14);
  ctx.lineTo(-30, 28);
  ctx.moveTo(18, 14);
  ctx.lineTo(30, 28);
  ctx.stroke();
}

function drawCrown(ctx, body, trim) {
  drawBossAura(ctx, '#ffb347', 42);
  ctx.fillStyle = '#3a2208';
  poly(ctx, [[-18, 0], [-44, -8], [-36, 14], [-42, 24], [-20, 16]]);
  poly(ctx, [[18, 0], [44, -8], [36, 14], [42, 24], [20, 16]]);
  ctx.fillStyle = body;
  poly(ctx, [[0, -6], [24, 4], [22, 24], [0, 32], [-22, 24], [-24, 4]]);
  ctx.fillStyle = '#4a280c';
  poly(ctx, [[0, 4], [12, 10], [10, 22], [0, 26], [-10, 22], [-12, 10]]);
  ctx.fillStyle = trim;
  poly(ctx, [[-24, -2], [-20, -30], [-10, -8], [0, -38], [10, -8], [20, -30], [24, -2], [12, 2], [-12, 2]]);
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath();
  ctx.arc(-20, -28, 3, 0, Math.PI * 2);
  ctx.arc(0, -36, 3.4, 0, Math.PI * 2);
  ctx.arc(20, -28, 3, 0, Math.PI * 2);
  ctx.fill();
  drawBossEyes(ctx, [[-7, 10, 3.2], [7, 10, 3.2]], '#fff4cc');
  ctx.fillStyle = '#1a0c04';
  poly(ctx, [[-8, 20], [-4, 28], [0, 22], [4, 28], [8, 20]]);
  ctx.fillStyle = '#ff8a3a';
  ctx.fillRect(-22, 24, 9, 8);
  ctx.fillRect(13, 24, 9, 8);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(-20, 30, 5, 4);
  ctx.fillRect(15, 30, 5, 4);
}

// A rocket seen in its tube, nose pointing down at the player.
function rocketTip(ctx, x, y, trim, size = 1) {
  ctx.fillStyle = '#141018';
  ctx.fillRect(x - 3.6 * size, y - 9 * size, 7.2 * size, 12 * size);
  ctx.fillStyle = trim;
  ctx.fillRect(x - 2.2 * size, y - 7 * size, 4.4 * size, 10 * size);
  ctx.fillStyle = '#ff4a2a';
  poly(ctx, [[x - 2.6 * size, y + 3 * size], [x + 2.6 * size, y + 3 * size], [x, y + 9 * size]]);
}

// The four rocket bosses, each with its own outline.
function drawRocketBoss(ctx, type, body, trim) {
  drawBossAura(ctx, body, 48);
  if (type === 'hailstorm') {
    // A wide flying launcher: two racks of tubes on a flat wing.
    ctx.fillStyle = '#1a1e14';
    poly(ctx, [[-62, -16], [62, -16], [56, 12], [-56, 12]]);
    [-1, 1].forEach((side) => {
      ctx.fillStyle = body;
      poly(ctx, [[side * 22, -24], [side * 58, -24], [side * 58, 16], [side * 22, 16]]);
      [30, 40, 50].forEach((x, i) => rocketTip(ctx, side * x, 20 + (i % 2) * 3, trim));
    });
    ctx.fillStyle = trim;
    ctx.fillRect(-58, -20, 36, 3);
    ctx.fillRect(22, -20, 36, 3);
    ctx.fillStyle = body;
    poly(ctx, [[-18, -30], [18, -30], [20, 12], [0, 32], [-20, 12]]);
    drawBossEyes(ctx, [[0, 2, 8]], '#ffe08a');
    return;
  }
  if (type === 'trident') {
    // Three long prongs, each carrying a heavy rocket.
    ctx.fillStyle = '#0d2624';
    poly(ctx, [[-52, -30], [-30, -8], [30, -8], [52, -30], [44, 8], [-44, 8]]);
    [-40, 0, 40].forEach((x) => {
      const reach = x ? 26 : 34;
      ctx.fillStyle = body;
      poly(ctx, [[x - 9, -18], [x + 9, -18], [x + 6, reach - 8], [x - 6, reach - 8]]);
      rocketTip(ctx, x, reach, trim, 1.5);
    });
    ctx.fillStyle = body;
    poly(ctx, [[-30, -20], [0, -38], [30, -20], [20, 6], [-20, 6]]);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.4;
    strokePoly(ctx, [[-30, -20], [0, -38], [30, -20], [20, 6], [-20, 6]]);
    drawBossEyes(ctx, [[-9, -12, 4], [9, -12, 4]], '#ffe08a');
    return;
  }
  if (type === 'novarack') {
    // A wheel of rockets pointing every way.
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = body;
      ctx.fillRect(-7, 18, 14, 18);
      rocketTip(ctx, 0, 38, trim, 1.15);
      ctx.restore();
    }
    ctx.fillStyle = '#220c2e';
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    drawBossEyes(ctx, [[0, 0, 9]], '#ffe08a');
    return;
  }
  // manticore: two tall silos joined by a narrow bridge.
  ctx.fillStyle = '#2a100c';
  ctx.fillRect(-30, -12, 60, 18);
  [-1, 1].forEach((side) => {
    ctx.fillStyle = body;
    poly(ctx, [[side * 24, -40], [side * 50, -32], [side * 54, 22], [side * 22, 22]]);
    ctx.fillStyle = trim;
    ctx.fillRect(side * 38 - 13, -24, 26, 3);
    ctx.fillRect(side * 38 - 13, -8, 26, 3);
    [31, 45].forEach((x) => {
      rocketTip(ctx, side * x, 8, trim);
      rocketTip(ctx, side * x, 28, trim);
    });
  });
  ctx.fillStyle = body;
  poly(ctx, [[-16, -24], [16, -24], [22, 6], [0, 26], [-22, 6]]);
  drawBossEyes(ctx, [[-7, -4, 3.6], [7, -4, 3.6]], '#ffe08a');
}

// Squad leader: a gold gunship with swept wings and a star.
function drawCommander(ctx, body, trim) {
  ctx.fillStyle = '#3a2200';
  poly(ctx, [[0, 30], [10, 4], [33, -18], [26, -24], [8, -14], [0, -26], [-8, -14], [-26, -24], [-33, -18], [-10, 4]]);
  ctx.fillStyle = body;
  poly(ctx, [[0, 26], [8, 2], [28, -18], [9, -9], [0, -22], [-9, -9], [-28, -18], [-8, 2]]);
  ctx.fillStyle = trim;
  poly(ctx, [[0, -11], [2.6, -3], [11, -3], [4.4, 2], [7, 10], [0, 5], [-7, 10], [-4.4, 2], [-11, -3], [-2.6, -3]]);
}

function drawVariantBoss(ctx, type, body, trim) {
  const specs = {
    warden: { wings: 36, spike: 28, guns: true, eyes: 1, plate: true },
    reaper: { wings: 58, spike: 22, guns: true, eyes: 2, plate: false },
    tempest: { wings: 40, spike: 18, guns: false, eyes: 1, plate: false },
    colossus: { wings: 30, spike: 16, guns: true, eyes: 2, plate: true },
    seraph: { wings: 62, spike: 34, guns: false, eyes: 2, plate: false },
    dread: { wings: 48, spike: 12, guns: true, eyes: 2, plate: true },
    hollow: { wings: 44, spike: 26, guns: false, eyes: 1, plate: false },
    leviathan: { wings: 54, spike: 14, guns: true, eyes: 2, plate: true },
    omen: { wings: 34, spike: 30, guns: true, eyes: 3, plate: false },
    tyrant: { wings: 50, spike: 36, guns: true, eyes: 2, plate: true },
    apex: { wings: 66, spike: 42, guns: true, eyes: 1, plate: true },
  };
  const spec = specs[type] || specs.warden;
  drawBossAura(ctx, body, 48);
  ctx.fillStyle = '#1a1020';
  poly(ctx, [[-16, -6], [-spec.wings, -22], [-spec.wings + 10, 8], [-spec.wings - 4, 20], [-22, 12]]);
  poly(ctx, [[16, -6], [spec.wings, -22], [spec.wings - 10, 8], [spec.wings + 4, 20], [22, 12]]);
  ctx.fillStyle = trim;
  poly(ctx, [[-spec.wings + 8, -16], [-spec.wings - 6, -32], [-spec.wings + 18, -14]]);
  poly(ctx, [[spec.wings - 8, -16], [spec.wings + 6, -32], [spec.wings - 18, -14]]);
  ctx.fillStyle = body;
  if (spec.plate) {
    poly(ctx, [[0, -28], [26, -12], [30, 12], [16, 32], [-16, 32], [-30, 12], [-26, -12]]);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 4, 26, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 4, 30, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = trim;
  poly(ctx, [[-8, -24], [0, -spec.spike], [8, -24]]);
  const eyeSpots = spec.eyes === 3
    ? [[-10, 0, 3], [0, -4, 3.4], [10, 0, 3]]
    : spec.eyes === 2
      ? [[-7, 2, 3.2], [7, 2, 3.2]]
      : [[0, 0, 8]];
  drawBossEyes(ctx, eyeSpots, '#ffe08a');
  if (spec.guns) {
    ctx.fillStyle = '#ff8a3a';
    ctx.fillRect(-24, 26, 9, 12);
    ctx.fillRect(15, 26, 9, 12);
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(-21.5, 36, 4, 5);
    ctx.fillRect(17.5, 36, 4, 5);
  }
  if (type === 'hollow') {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, 18, 0.4, Math.PI * 1.6);
    ctx.stroke();
  }
  if (type === 'apex') {
    ctx.fillStyle = '#9af4ff';
    ctx.fillRect(-3, 18, 6, 12);
  }
}

function drawGroundTarget(ctx, type, body, trim) {
  if (type === 'tower') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-12, -10, 34, 32);
    ctx.strokeStyle = '#3b4650';
    ctx.lineWidth = 4;
    ctx.beginPath();
    [[-18, -18, 18, 18], [18, -18, -18, 18]].forEach(([x1, y1, x2, y2]) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); });
    ctx.stroke();
    ctx.fillStyle = trim;
    poly(ctx, [[-13, -19], [13, -19], [13, 7], [-13, 7]]);
    ctx.fillStyle = body;
    poly(ctx, [[-10, -16], [10, -16], [10, 4], [-10, 4]]);
    return;
  }
  if (type === 'rover') {
    ctx.fillStyle = '#182226';
    [-13, 8].forEach((x) => [-15, 5].forEach((y) => ctx.fillRect(x, y, 5, 10)));
    ctx.fillStyle = body;
    poly(ctx, [[-10, -17], [10, -17], [11, 10], [6, 19], [-6, 19], [-11, 10]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-7, 2], [7, 2], [5, 12], [-5, 12]]);
    ctx.fillStyle = '#263237';
    ctx.fillRect(-2, 8, 4, 14);
    return;
  }
  if (type === 'skiff') {
    ctx.fillStyle = body;
    poly(ctx, [[0, 22], [10, 2], [8, -18], [-8, -18], [-10, 2]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 14], [5, 0], [4, -12], [-4, -12], [-5, 0]]);
    ctx.fillStyle = '#263237';
    ctx.fillRect(-2, 0, 4, 15);
    return;
  }
  if (type === 'tank') {
    ctx.fillStyle = '#182226';
    ctx.beginPath();
    ctx.roundRect(-27, -14, 54, 28, 7);
    ctx.fill();
    ctx.fillStyle = '#59675a';
    ctx.beginPath();
    ctx.roundRect(-24, -11, 48, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#98a98a';
    ctx.lineWidth = 1.5;
    [-19, -10, 0, 10, 19].forEach((wheelX) => {
      ctx.beginPath();
      ctx.arc(wheelX, 10.5, 4.1, 0, Math.PI * 2);
      ctx.fillStyle = '#263237';
      ctx.fill();
      ctx.strokeStyle = '#82907a';
      ctx.stroke();
    });
    ctx.fillStyle = body;
    poly(ctx, [[-19, -8], [-12, -16], [12, -16], [20, -8], [17, 6], [-17, 6]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-15, -6], [-9, -13], [9, -13], [15, -6], [12, 3], [-12, 3]]);
    ctx.fillStyle = '#7e9a6c';
    ctx.fillRect(-15, -3, 4, 5);
    ctx.fillRect(11, -3, 4, 5);
    ctx.strokeStyle = '#b6c79e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-16, -10);
    ctx.lineTo(16, -10);
    ctx.stroke();
    return;
  }
  if (type === 'bunker') {
    ctx.fillStyle = '#59636b';
    ctx.fillRect(-22, -17, 44, 34);
    ctx.fillStyle = body;
    ctx.fillRect(-18, -13, 36, 26);
    ctx.fillStyle = trim;
    ctx.fillRect(-11, -7, 22, 14);
    ctx.fillStyle = '#29343a';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -20, 4, 18);
    ctx.fillStyle = '#f4d988';
    ctx.fillRect(-1, -22, 2, 8);
    return;
  }
  ctx.fillStyle = '#27343c';
  poly(ctx, [[0, 34], [13, 16], [14, -20], [9, -28], [-9, -28], [-14, -20], [-13, 16]]);
  ctx.fillStyle = body;
  poly(ctx, [[0, 29], [10, 14], [11, -20], [-11, -20], [-10, 14]]);
  ctx.fillStyle = trim;
  ctx.fillRect(-7, -14, 14, 12);
  ctx.fillStyle = '#1d272d';
  ctx.fillRect(-4, -11, 8, 4);
  ctx.fillRect(-2, 8, 4, 18);
  ctx.fillRect(-2, -28, 4, 10);
  ctx.fillStyle = '#c24b3a';
  ctx.beginPath();
  ctx.arc(0, 9, 6, 0, Math.PI * 2);
  ctx.arc(0, -22, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawEnemy(ctx, type, x, y, scale = 1, flash = false, aura = true) {
  const art = ENEMY_ART[type] || ENEMY_ART.skitter;
  showAura = aura;
  const body = flash ? '#ffffff' : art.body;
  const trim = flash ? '#ffffff' : art.trim;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = body;

  if (type === 'launcher') {
    // Eight-wheeled truck carrying two missiles.
    ctx.fillStyle = '#15181c';
    [-16, -6, 4, 14].forEach((wy) => { ctx.fillRect(-15, wy, 5, 7); ctx.fillRect(10, wy, 5, 7); });
    ctx.fillStyle = body;
    ctx.fillRect(-11, -20, 22, 44);
    ctx.fillStyle = '#28303a';
    ctx.fillRect(-9, 13, 18, 8);
    ctx.fillStyle = '#e9eef2';
    ctx.fillRect(-8, -18, 6, 27);
    ctx.fillRect(2, -18, 6, 27);
    ctx.fillStyle = trim;
    poly(ctx, [[-8, -18], [-5, -26], [-2, -18]]);
    poly(ctx, [[2, -18], [5, -26], [8, -18]]);
  } else if (type === 'kamikaze') {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -8); ctx.lineTo(10, 8); ctx.moveTo(10, -8); ctx.lineTo(-10, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23a';
    poly(ctx, [[-3, 7], [0, 15], [3, 7]]);
  } else if (type === 'stealth') {
    poly(ctx, [[0, 22], [9, 4], [27, -10], [18, -14], [9, -8], [4, -16], [0, -10], [-4, -16], [-9, -8], [-18, -14], [-27, -10], [-9, 4]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 16], [4, 0], [-4, 0]]);
  } else if (type === 'shieldbot') {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) ctx.lineTo(Math.cos((i / 6) * Math.PI * 2) * 17, Math.sin((i / 6) * Math.PI * 2) * 17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.fillRect(-2, -22, 4, 8);
    ctx.fillRect(-2, 14, 4, 8);
  } else if (isGroundEnemyType(type)) {
    drawGroundTarget(ctx, type, body, trim);
  } else if (type === 'manta') {
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.quadraticCurveTo(10, 6, 25, -4);
    ctx.quadraticCurveTo(8, -4, 3, -12);
    ctx.lineTo(0, -23);
    ctx.lineTo(-3, -12);
    ctx.quadraticCurveTo(-8, -4, -25, -4);
    ctx.quadraticCurveTo(-10, 6, 0, 17);
    ctx.fill();
    ctx.fillStyle = trim;
    poly(ctx, [[-3, 4], [-15, -2], [-4, -4]]);
    poly(ctx, [[3, 4], [15, -2], [4, -4]]);
  } else if (type === 'chopper') {
    ctx.fillRect(-2, -23, 4, 18);
    ctx.fillRect(-8, -23, 16, 3);
    ctx.fillRect(-14, 0, 28, 5);
    ctx.beginPath();
    ctx.ellipse(0, 3, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-4, 7, 8, 7);
  } else if (type === 'twinfang') {
    ctx.fillStyle = trim;
    ctx.fillRect(-22, -4, 44, 7);
    ctx.fillStyle = body;
    poly(ctx, [[-13, 20], [-8, 4], [-10, -18], [-16, -18], [-18, 4]]);
    poly(ctx, [[13, 20], [8, 4], [10, -18], [16, -18], [18, 4]]);
    poly(ctx, [[0, 12], [6, -2], [0, -9], [-6, -2]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-19, -19, 12, 3);
    ctx.fillRect(7, -19, 12, 3);
  } else if (type === 'saucer') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    for (let i = 0; i < 8; i += 1) {
      const t = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(t) * 16, Math.sin(t) * 13, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'delta') {
    poly(ctx, [[0, 21], [21, -15], [6, -10], [0, -17], [-6, -10], [-21, -15]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 14], [5, -4], [-5, -4]]);
    ctx.fillRect(-17, -13, 8, 3);
    ctx.fillRect(9, -13, 8, 3);
  } else if (type === 'scorpion') {
    ctx.beginPath();
    ctx.ellipse(0, -2, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    poly(ctx, [[-6, 0], [-22, 4], [-20, 19], [-14, 9], [-8, 8]]);
    poly(ctx, [[6, 0], [22, 4], [20, 19], [14, 9], [8, 8]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-3, -12], [0, -24], [3, -12]]);
    ctx.fillRect(-12, -6, 24, 3);
  } else if (type === 'skitter') {
    ctx.fillStyle = trim;
    [[-10, -4], [10, -4], [-12, 6], [12, 6]].forEach(([lx, ly]) => {
      ctx.fillRect(lx - 1, ly, 3, 8);
    });
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'lance') {
    poly(ctx, [[0, 20], [5, -4], [3, -20], [-3, -20], [-5, -4]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-12, 2, 24, 3);
  } else if (type === 'dart') {
    poly(ctx, [[0, 16], [4, -8], [0, -18], [-4, -8]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 4], [10, 10], [0, 8], [-10, 10]]);
  } else if (type === 'weaver') {
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(18, -2, 20, 10);
    ctx.quadraticCurveTo(8, 6, 0, 14);
    ctx.quadraticCurveTo(-8, 6, -20, 10);
    ctx.quadraticCurveTo(-18, -2, 0, 8);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.ellipse(0, 2, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'spiral') {
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0.2, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 8, Math.PI, Math.PI * 2.2);
    ctx.stroke();
  } else if (type === 'mine') {
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      ctx.stroke();
    }
  } else if (type === 'bulwark') {
    ctx.fillRect(-22, -12, 44, 24);
    ctx.fillStyle = trim;
    ctx.fillRect(-14, -6, 28, 8);
    ctx.fillStyle = body;
    ctx.fillRect(-26, -4, 6, 12);
    ctx.fillRect(20, -4, 6, 12);
  } else if (type === 'prism') {
    poly(ctx, [[0, -18], [16, 0], [0, 18], [-16, 0]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, -8], [7, 0], [0, 8], [-7, 0]]);
  } else if (type === 'hexwing') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? trim : body;
      ctx.fillRect(-3, -20, 6, 14);
      ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'howler') {
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    poly(ctx, [[-8, -8], [-14, -18], [-2, -10]]);
    poly(ctx, [[8, -8], [14, -18], [2, -10]]);
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.ellipse(0, 8, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'carrier') {
    ctx.fillRect(-26, -10, 52, 20);
    ctx.fillStyle = trim;
    ctx.fillRect(-10, -4, 20, 10);
    ctx.fillStyle = body;
    ctx.fillRect(-30, -4, 8, 12);
    ctx.fillRect(22, -4, 8, 12);
    ctx.fillStyle = '#fff4cc';
    ctx.fillRect(-16, -2, 4, 4);
    ctx.fillRect(12, -2, 4, 4);
  } else if (type === 'sentinel') {
    ctx.fillRect(-8, -16, 16, 28);
    ctx.fillStyle = trim;
    ctx.fillRect(-16, -4, 32, 10);
    ctx.fillStyle = body;
    poly(ctx, [[0, -22], [7, -14], [-7, -14]]);
  } else if (type === 'razor') {
    ctx.fillStyle = trim;
    poly(ctx, [[-2, -4], [-22, 8], [-8, 6], [2, -4]]);
    poly(ctx, [[2, -4], [22, 8], [8, 6], [-2, -4]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 16], [4, -2], [0, -18], [-4, -2]]);
  } else if (type === 'wasp') {
    ctx.fillStyle = trim;
    poly(ctx, [[-4, 0], [-16, -8], [-10, 6]]);
    poly(ctx, [[4, 0], [16, -8], [10, 6]]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 2, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(-5, -2, 10, 2);
    ctx.fillRect(-5, 4, 10, 2);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 14], [3, 22], [-3, 22]]);
  } else if (type === 'viper') {
    ctx.strokeStyle = body;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.quadraticCurveTo(14, -4, -8, 6);
    ctx.quadraticCurveTo(12, 12, 0, 18);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.ellipse(0, 16, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'talon') {
    ctx.fillStyle = body;
    poly(ctx, [[0, -16], [8, 4], [4, 14], [-4, 14], [-8, 4]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-6, 0], [-20, 12], [-8, 8]]);
    poly(ctx, [[6, 0], [20, 12], [8, 8]]);
    poly(ctx, [[-4, 12], [-8, 22], [0, 16], [8, 22], [4, 12]]);
  } else if (type === 'cobra') {
    ctx.fillStyle = trim;
    poly(ctx, [[0, -6], [16, 2], [10, 10], [-10, 10], [-16, 2]]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 4, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a2010';
    ctx.fillRect(-6, 12, 12, 3);
  } else if (type === 'rook') {
    ctx.fillStyle = body;
    ctx.fillRect(-10, -8, 20, 24);
    ctx.fillStyle = trim;
    ctx.fillRect(-14, -16, 6, 10);
    ctx.fillRect(-3, -18, 6, 12);
    ctx.fillRect(8, -16, 6, 10);
    ctx.fillStyle = body;
    ctx.fillRect(-16, 8, 32, 6);
  } else if (type === 'falcon') {
    ctx.fillStyle = trim;
    poly(ctx, [[-4, -2], [-26, 6], [-18, 12], [-6, 6]]);
    poly(ctx, [[4, -2], [26, 6], [18, 12], [6, 6]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 18], [6, 2], [4, -16], [0, -22], [-4, -16], [-6, 2]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-10, 10, 5, 3);
    ctx.fillRect(5, 10, 5, 3);
  } else if (type === 'hornet') {
    ctx.fillStyle = trim;
    poly(ctx, [[-3, 0], [-18, -10], [-12, 8]]);
    poly(ctx, [[3, 0], [18, -10], [12, 8]]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 2, 6.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(-5, -4, 10, 2);
    ctx.fillRect(-5, 2, 10, 2);
    ctx.fillRect(-5, 8, 10, 2);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 15], [3, 23], [-3, 23]]);
  } else if (type === 'phantom') {
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = trim;
    poly(ctx, [[0, -8], [24, 2], [14, 8], [0, 2], [-14, 8], [-24, 2]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [5, -4], [4, 14], [0, 18], [-4, 14], [-5, -4]]);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.lineTo(-16, 12);
    ctx.moveTo(8, 4);
    ctx.lineTo(16, 12);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (type === 'striker') {
    ctx.fillStyle = trim;
    ctx.fillRect(-22, -2, 8, 18);
    ctx.fillRect(14, -2, 8, 18);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [7, -6], [8, 12], [0, 16], [-8, 12], [-7, -6]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-16, 4, 32, 3);
    ctx.fillStyle = '#ffb15a';
    ctx.fillRect(-20, 14, 4, 6);
    ctx.fillRect(16, 14, 4, 6);
  } else if (type === 'lynx') {
    ctx.fillStyle = trim;
    poly(ctx, [[-5, 0], [-20, -6], [-14, 10], [-6, 6]]);
    poly(ctx, [[5, 0], [20, -6], [14, 10], [6, 6]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 16], [5, 0], [3, -14], [0, -20], [-3, -14], [-5, 0]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-8, -10], [-12, -18], [-3, -12]]);
    poly(ctx, [[8, -10], [12, -18], [3, -12]]);
  } else if (type === 'kestrel') {
    ctx.fillStyle = trim;
    poly(ctx, [[-3, -6], [-24, -10], [-20, 2], [-6, 0]]);
    poly(ctx, [[3, -6], [24, -10], [20, 2], [6, 0]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 17], [5, 0], [4, -14], [0, -18], [-4, -14], [-5, 0]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-2, 12, 4, 8);
  } else if (type === 'mantis') {
    ctx.fillStyle = trim;
    poly(ctx, [[-4, -4], [-18, -16], [-10, 2]]);
    poly(ctx, [[4, -4], [18, -16], [10, 2]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 20], [4, 4], [3, -18], [0, -24], [-3, -18], [-4, 4]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-6, 8], [-14, 16], [-4, 12]]);
    poly(ctx, [[6, 8], [14, 16], [4, 12]]);
  } else if (type === 'spectre') {
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = trim;
    poly(ctx, [[0, -18], [6, -8], [-6, -8]]);
  } else if (type === 'raptor') {
    ctx.fillStyle = trim;
    poly(ctx, [[-4, -2], [-22, 10], [-8, 8], [0, 0]]);
    poly(ctx, [[4, -2], [22, 10], [8, 8], [0, 0]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 18], [7, 2], [5, -12], [0, -22], [-5, -12], [-7, 2]]);
    ctx.fillStyle = '#1a0608';
    ctx.fillRect(-3, -6, 6, 3);
    ctx.fillStyle = trim;
    poly(ctx, [[-5, 14], [0, 22], [5, 14]]);
  } else if (type === 'scythe') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(22, -4, 8, 16);
    ctx.quadraticCurveTo(0, 8, -8, 16);
    ctx.quadraticCurveTo(-22, -4, 0, -18);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0.4, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.ellipse(0, 2, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'bomber') {
    ctx.fillStyle = body;
    ctx.fillRect(-24, -8, 48, 18);
    ctx.fillStyle = trim;
    ctx.fillRect(-12, -4, 24, 8);
    ctx.fillStyle = body;
    poly(ctx, [[0, -16], [8, -8], [-8, -8]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-28, 0, 6, 10);
    ctx.fillRect(22, 0, 6, 10);
    ctx.fillStyle = '#ffb15a';
    ctx.fillRect(-8, 10, 5, 6);
    ctx.fillRect(3, 10, 5, 6);
  } else if (type === 'vortex') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0.3, Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 7, Math.PI * 0.8, Math.PI * 2.1);
    ctx.stroke();
    ctx.fillStyle = trim;
    poly(ctx, [[0, -18], [4, -10], [-4, -10]]);
  } else if (type === 'needle') {
    ctx.fillStyle = body;
    poly(ctx, [[0, 18], [3, -6], [0, -22], [-3, -6]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 2], [12, 8], [0, 6], [-12, 8]]);
    ctx.fillStyle = '#9af4ff';
    ctx.fillRect(-1, -16, 2, 10);
  } else if (type === 'forge') {
    ctx.fillStyle = body;
    poly(ctx, [[-10, -14], [10, -14], [14, 10], [0, 16], [-14, 10]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-18, -2, 8, 12);
    ctx.fillRect(10, -2, 8, 12);
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(-6, -6, 12, 8);
    ctx.fillStyle = '#ffd36a';
    ctx.fillRect(-3, 10, 6, 6);
  } else if (type === 'mirage') {
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = body;
    poly(ctx, [[0, -18], [16, 4], [8, 16], [-8, 16], [-16, 4]]);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.6;
    strokePoly(ctx, [[0, -18], [16, 4], [8, 16], [-8, 16], [-16, 4]]);
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(0, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'harrier') {
    ctx.fillStyle = trim;
    ctx.fillRect(-26, -4, 52, 8);
    ctx.fillStyle = body;
    poly(ctx, [[0, -18], [8, -4], [7, 14], [0, 18], [-7, 14], [-8, -4]]);
    ctx.fillStyle = '#ffb15a';
    ctx.beginPath();
    ctx.ellipse(-16, 8, 4, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(16, 8, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-3, 14, 6, 6);
  } else if (type === 'gale') {
    ctx.fillStyle = trim;
    poly(ctx, [[-2, -4], [-22, -2], [-16, 10], [-6, 6]]);
    poly(ctx, [[2, -4], [22, -2], [16, 10], [6, 6]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, 17], [6, 0], [4, -14], [0, -20], [-4, -14], [-6, 0]]);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(0, 10, 10, 2);
    ctx.stroke();
  } else if (type === 'obsidian') {
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [10, -6], [12, 12], [0, 18], [-12, 12], [-10, -6]]);
    ctx.fillStyle = trim;
    poly(ctx, [[-6, -2], [-24, 6], [-16, 12], [-8, 6]]);
    poly(ctx, [[6, -2], [24, 6], [16, 12], [8, 6]]);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.4;
    strokePoly(ctx, [[0, -18], [8, -5], [10, 11], [0, 16], [-10, 11], [-8, -5]]);
    ctx.fillStyle = '#ffd36a';
    ctx.fillRect(-2, 8, 4, 6);
  } else if (type === 'commander') {
    drawCommander(ctx, body, trim);
  } else if (['hailstorm', 'trident', 'novarack', 'manticore'].includes(type)) {
    drawRocketBoss(ctx, type, body, trim);
  } else if (type === 'overseer') {
    drawOverseer(ctx, body, trim);
  } else if (type === 'hydra') {
    drawHydra(ctx, body, trim);
  } else if (type === 'queen') {
    drawQueen(ctx, body, trim);
  } else if (type === 'crown') {
    drawCrown(ctx, body, trim);
  } else if (BOSS_TYPES.has(type)) {
    drawVariantBoss(ctx, type, body, trim);
  } else {
    poly(ctx, [[0, art.r], [art.r * 0.7, -art.r * 0.2], [0, -art.r], [-art.r * 0.7, -art.r * 0.2]]);
  }

  if (!BOSS_TYPES.has(type) && !isGroundEnemyType(type) && type !== 'commander') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGift(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd36a';
  ctx.fillRect(-11, -9, 22, 18);
  ctx.fillStyle = '#ff6b7a';
  ctx.fillRect(-11, -2, 22, 4);
  ctx.fillRect(-2, -9, 4, 18);
  ctx.restore();
}

const POWER_COLORS = {
  shield: '#6dffb0',
  repair: '#ff8aa0',
  bomb: '#ffb347',
  spread: '#3de0ff',
  lane: '#7af0ff',
  rapid: '#7af0ff',
  speed: '#ffe08a',
  pierce: '#c9a6ff',
  cloak: '#9ad7ff',
  overdrive: '#ff6b7a',
  nova: '#ff9a3a',
  magnet: '#8dffd8',
};

export function drawPowerup(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = POWER_COLORS[kind] || '#3de0ff';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(10, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#041018';
  ctx.font = '700 8px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const mark = {
    shield: 'S', repair: '+', bomb: 'B', spread: 'W', lane: 'L', rapid: 'R',
    speed: '»', pierce: 'P', cloak: 'C', overdrive: 'X', nova: 'N', magnet: 'M',
  }[kind] || '?';
  ctx.fillText(mark, 0, 0.5);
  ctx.restore();
}

export const BULLET_STYLES = {
  orb: { shape: 'orb', color: '#ff7a45', r: 5 },
  dart: { shape: 'dart', color: '#ffe14a', r: 5 },
  diamond: { shape: 'diamond', color: '#ff6a4a', r: 5.4 },
  ring: { shape: 'ring', color: '#d46bff', r: 6 },
  pellet: { shape: 'pellet', color: '#ff9ad2', r: 3.4 },
  beam: { shape: 'beam', color: '#ff8a3a', r: 4 },
  star: { shape: 'star', color: '#ffd36a', r: 6 },
  shard: { shape: 'shard', color: '#ff7a3a', r: 5.2 },
  needle: { shape: 'needle', color: '#ffe7c2', r: 4 },
  pulse: { shape: 'pulse', color: '#ff6b9a', r: 5.6 },
};

export function drawBullet(ctx, x, y, color, enemy, aimed = false, angle = Math.PI / 2, kind = 'orb', radius = 0) {
  if (enemy) {
    if (aimed) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = '#fff4b0';
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(4.5, -2);
      ctx.lineTo(0, -7);
      ctx.lineTo(-4.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff3355';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
      return;
    }
    const style = BULLET_STYLES[kind] || BULLET_STYLES.orb;
    const fill = color || style.color;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.strokeStyle = fill;
    if (style.shape === 'dart') {
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(3.6, -3);
      ctx.lineTo(0, -7);
      ctx.lineTo(-3.6, -3);
      ctx.closePath();
      ctx.fill();
    } else if (style.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, -7);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
    } else if (style.shape === 'ring') {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.shape === 'pellet') {
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.shape === 'beam') {
      ctx.fillRect(-1.6, -9, 3.2, 16);
    } else if (style.shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const b = a + Math.PI / 5;
        ctx.lineTo(Math.cos(a) * 6.2, Math.sin(a) * 6.2);
        ctx.lineTo(Math.cos(b) * 2.6, Math.sin(b) * 2.6);
      }
      ctx.closePath();
      ctx.fill();
    } else if (style.shape === 'shard') {
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(4.4, 1);
      ctx.lineTo(1.4, -7);
      ctx.lineTo(-4.2, -1);
      ctx.closePath();
      ctx.fill();
    } else if (style.shape === 'needle') {
      ctx.fillRect(-1.1, -10, 2.2, 18);
    } else if (style.shape === 'pulse') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.4, 8.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(8, 6, 14, 0.9)';
    ctx.stroke();
    ctx.fillStyle = '#fff8ee';
    ctx.beginPath();
    ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (kind === 'triple') {
    drawPlayerBolt(ctx, x, y, color, PLAYER_SHOT_LOOK.width * 0.82, PLAYER_SHOT_LOOK.length);
  } else if (kind === 'burst') {
    drawPlayerBolt(ctx, x, y, color, PLAYER_SHOT_LOOK.width * 0.9, PLAYER_SHOT_LOOK.length * 0.92);
  } else if (kind === 'cluster') {
    drawPlayerOrb(ctx, x, y, color, 5.2);
  } else if (kind === 'sonic') {
    const r = radius || 14;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(6, r - 7), Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  } else {
    drawPlayerBolt(ctx, x, y, color, PLAYER_SHOT_LOOK.width, PLAYER_SHOT_LOOK.length);
  }
}

function drawPlayerBolt(ctx, x, y, color, width, length) {
  const look = PLAYER_SHOT_LOOK;
  const pad = look.outlinePad;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color || '#b8ffff';
  ctx.shadowBlur = look.glow;
  ctx.fillStyle = look.outline;
  ctx.fillRect(-width / 2 - pad, -length / 2 - pad, width + pad * 2, length + pad * 2);
  ctx.globalAlpha = 0.45;
  ctx.fillRect(-width / 2, length / 2 - 2, width, look.trail);
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.fillStyle = color || '#b8ffff';
  ctx.fillRect(-width / 2, -length / 2, width, length);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-look.coreWidth / 2, -length / 2 + 3, look.coreWidth, length - 6);
  ctx.restore();
}

function drawPlayerOrb(ctx, x, y, color, radius) {
  const look = PLAYER_SHOT_LOOK;
  ctx.save();
  ctx.shadowColor = color || '#ff9ad2';
  ctx.shadowBlur = look.glow;
  ctx.fillStyle = look.outline;
  ctx.beginPath();
  ctx.arc(x, y, radius + look.outlinePad, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color || '#ff9ad2';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.6, radius * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawMissile(ctx, x, y, angle, trail = [], color = '#e8fbff') {
  if (trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i += 1) {
      const a = i / trail.length;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.15 + a * 0.7;
      ctx.lineWidth = 1.5 + a * 2.4;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(4.2, 2);
  ctx.lineTo(2.2, 8);
  ctx.lineTo(-2.2, 8);
  ctx.lineTo(-4.2, 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#147a96';
  ctx.fillRect(-1.4, -2, 2.8, 6);
  ctx.fillStyle = '#7af4ff';
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.lineTo(-8, 9);
  ctx.lineTo(-2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(8, 9);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb15a';
  ctx.fillRect(-1.6, 8, 3.2, 5);
  ctx.restore();
}

export function drawSkinIcon(canvas, skinId) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.floor(44 * dpr);
  canvas.height = Math.floor(44 * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, 44, 44);
  drawFighter(ctx, skinId, 22, 22, 0.82);
}

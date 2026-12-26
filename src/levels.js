export const MAX_LEVEL = 100;
export const TOKEN_SUPPLY = 1_000_000_000;
export const AIRDROP_POOL = 300_000_000;
export const AIRDROP_PLAYER_TARGET = 3_000;
export const CHECK_IN_REWARD = 25;

export const DIFFICULTY = {
  relaxed: { hp: 0.75, fire: 1.25, speed: 0.85, label: 'Relaxed' },
  standard: { hp: 1, fire: 1, speed: 1, label: 'Standard' },
  fierce: { hp: 1.3, fire: 0.78, speed: 1.15, label: 'Fierce' },
};

export function levelConfig(level) {
  const L = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  const t = (L - 1) / 99;
  const climb = t;
  return {
    level: L,
    waves: 6 + Math.floor(t * 8),
    enemyHpMul: 1 + climb * 1.5,
    waveStart: 2 + Math.floor(t * 2),
    wavePeak: 6 + Math.floor(t * 4),
    enemyFireMul: 1.7,
    missileCap: 2 + Math.floor(t * 3),
    hullBonus: Math.floor(L / 20),
    enemySpeedMul: 1 + climb * 0.58,
    fireInterval: Math.max(0.38, 1.78 - climb * 1.32),
    bulletSpeed: 184 + climb * 250,
    giftBudget: giftBudgetForLevel(L),
    spawnGap: Math.max(0.62, 0.92 - climb * 0.22),
    waveBreak: 1.8,
    aimedShare: 0.2 + climb * 0.08,
  };
}

// How far into the level a wave is: 0 for the first, 1 for the last.
export function waveProgress(level, waveIndex) {
  const { waves } = levelConfig(level);
  return Math.min(1, Math.max(0, (waveIndex - 1) / (waves - 1)));
}

// Enemies per wave: a few at first, more and more after, with an easier breather every fourth wave.
export function waveSizeFor(level, waveIndex) {
  const cfg = levelConfig(level);
  const size = cfg.waveStart + (cfg.wavePeak - cfg.waveStart) * waveProgress(level, waveIndex);
  const breather = waveIndex % 4 === 0 && waveIndex < cfg.waves;
  return Math.max(2, Math.round(size * (breather ? 0.6 : 1)));
}

export const NEW_ENEMY_TYPES = [
  'falcon', 'hornet', 'phantom', 'striker', 'lynx', 'kestrel',
  'mantis', 'spectre', 'raptor', 'scythe', 'bomber', 'vortex',
  'needle', 'forge', 'mirage', 'harrier', 'gale', 'obsidian',
];

export const GROUND_ENEMY_TYPES = ['tank', 'bunker', 'gunboat', 'tower', 'rover', 'skiff'];

export function isGroundEnemyType(type) {
  return GROUND_ENEMY_TYPES.includes(type);
}

export function enemyPoolForLevel(level) {
  let air;
  if (level <= 6) air = ['skitter', 'lance', 'razor', 'falcon', 'needle'];
  else if (level <= 14) air = ['skitter', 'lance', 'dart', 'razor', 'wasp', 'hornet', 'kestrel', 'falcon'];
  else if (level <= 24) air = ['skitter', 'lance', 'dart', 'weaver', 'wasp', 'viper', 'lynx', 'mantis', 'hornet'];
  else if (level <= 36) air = ['lance', 'dart', 'weaver', 'spiral', 'mine', 'viper', 'talon', 'striker', 'scythe', 'phantom'];
  else if (level <= 50) air = ['weaver', 'spiral', 'mine', 'bulwark', 'prism', 'talon', 'cobra', 'raptor', 'vortex', 'spectre'];
  else if (level <= 68) air = ['spiral', 'bulwark', 'prism', 'hexwing', 'howler', 'cobra', 'rook', 'bomber', 'forge', 'mirage'];
  else if (level <= 84) air = ['bulwark', 'hexwing', 'howler', 'carrier', 'sentinel', 'rook', 'talon', 'harrier', 'gale', 'obsidian'];
  else air = ['hexwing', 'howler', 'carrier', 'sentinel', 'prism', 'mine', 'cobra', 'viper', 'rook', 'raptor', 'gale', 'obsidian', 'harrier', 'bomber'];
  const ground = [];
  if (level >= 6) ground.push('tank');
  if (level >= 12) ground.push('bunker');
  if (level >= 18) ground.push('gunboat');
  const extra = ['delta', 'chopper', 'twinfang', 'manta', 'saucer', 'scorpion'];
  // Two new craft from level 1, one more every 12 levels, rotating which lead.
  const unlocked = extra.slice(0, Math.min(extra.length, 2 + Math.floor(level / 12)));
  const mixed = [];
  for (let i = 0; i < Math.max(air.length, unlocked.length); i += 1) {
    if (air[i]) mixed.push(air[i]);
    if (unlocked[i]) mixed.push(unlocked[i]);
  }
  return [...mixed, ...ground];
}

export const BOSSES = [
  { id: 'overseer', name: 'Ion Marshal', power: 1, hp: 48 },
  { id: 'hailstorm', name: 'Hail Battery', power: 1, hp: 52, rockets: true },
  { id: 'trident', name: 'Trident Fang', power: 2, hp: 60, rockets: true },
  { id: 'novarack', name: 'Nova Wheel', power: 4, hp: 70, rockets: true },
  { id: 'manticore', name: 'Twin Silo', power: 6, hp: 82, rockets: true },
  { id: 'warden', name: 'Dock Warden', power: 2, hp: 54 },
  { id: 'hydra', name: 'Coil Hydra', power: 3, hp: 62 },
  { id: 'reaper', name: 'Night Reaper', power: 4, hp: 68 },
  { id: 'queen', name: 'Hive Queen', power: 5, hp: 74 },
  { id: 'tempest', name: 'Arc Tempest', power: 6, hp: 78 },
  { id: 'colossus', name: 'Iron Hull', power: 7, hp: 84 },
  { id: 'crown', name: 'Sun Crown', power: 8, hp: 90 },
  { id: 'seraph', name: 'Glass Wing', power: 9, hp: 96 },
  { id: 'dread', name: 'Void Keel', power: 10, hp: 102 },
  { id: 'hollow', name: 'Null Hollow', power: 11, hp: 108 },
  { id: 'leviathan', name: 'Deep Tide', power: 12, hp: 114 },
  { id: 'omen', name: 'Red Omen', power: 13, hp: 120 },
  { id: 'tyrant', name: 'Ash Tyrant', power: 14, hp: 128 },
  { id: 'apex', name: 'Last Apex', power: 15, hp: 138 },
];

export const WAVE_PATTERNS = [
  { id: 'gate', name: 'Gate', banner: 'GATE · SLIP THE GAP' },
  { id: 'pincer', name: 'Pincer', banner: 'PINCER · BREAK A SIDE' },
  { id: 'sweep', name: 'Sweep', banner: 'SWEEP · WAIT THE TURN' },
  { id: 'dive', name: 'Dive', banner: 'DIVE · DODGE THE DROP' },
  { id: 'cross', name: 'Crossfire', banner: 'CROSSFIRE · SHIFT LANES' },
  { id: 'raid', name: 'Raider pass', banner: 'GUERRILLA PASS · TRACK THE FORMATION' },
];

export function wavePatternFor(waveIndex) {
  return WAVE_PATTERNS[(Math.max(1, waveIndex) - 1) % WAVE_PATTERNS.length];
}

export function bossPowerCap(level) {
  const L = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  return Math.min(15, 2 + Math.floor((L - 1) / 7));
}

export function bossesForLevel(level) {
  const cap = bossPowerCap(level);
  return BOSSES.filter((boss) => boss.power <= cap);
}

export function bossForLevel(level) {
  const pool = bossesForLevel(level);
  return pool[(Math.random() * pool.length) | 0];
}

export function bossById(id) {
  return BOSSES.find((boss) => boss.id === id) || BOSSES[0];
}

export function isBossType(type) {
  return BOSSES.some((boss) => boss.id === type);
}

export function formationSlots(count, waveIndex, width, height = 760, top = 72) {
  const slots = [];
  const pattern = wavePatternFor(waveIndex).id;
  const marginX = 26;
  const minY = top + 18;
  const maxY = Math.max(minY + 120, Math.min(height * 0.40, height - 260));
  const cols = Math.max(3, Math.min(count, Math.round(Math.sqrt(count * 1.7))));
  const rows = Math.max(2, Math.ceil(count / cols));
  const cells = [];
  for (let i = 0; i < rows * cols; i += 1) cells.push(i);
  const rot = (Math.max(1, waveIndex) * 3) % cells.length;
  const order = cells.slice(rot).concat(cells.slice(0, rot));
  if (waveIndex % 2 === 0) order.reverse();
  for (let i = 0; i < count; i += 1) {
    const cell = order[i % order.length];
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    const jitterX = ((i * 17 + waveIndex * 11) % 13) - 6;
    const jitterY = ((i * 13 + waveIndex * 7) % 11) - 5;
    const x = Math.max(marginX, Math.min(width - marginX, marginX + ((col + 0.5) / cols) * (width - marginX * 2) + jitterX));
    const y = Math.max(minY, Math.min(maxY, minY + ((row + 0.5) / rows) * (maxY - minY) + jitterY));
    let role = 'hold';
    if (pattern === 'gate') role = 'gate';
    else if (pattern === 'pincer') role = x < width * 0.5 ? 'left' : 'right';
    else if (pattern === 'sweep') role = 'sweep';
    else if (pattern === 'dive') role = i % 2 === 0 ? 'dive-a' : 'dive-b';
    else role = x < width * 0.5 ? 'cross-left' : 'cross-right';
    slots.push({ x, y, role });
  }
  return slots;
}

export function giftBudgetForLevel(level) {
  const L = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  const startCents = 30000;
  const endCents = 70000;
  const cents = startCents + Math.round(((L - 1) * (endCents - startCents)) / (MAX_LEVEL - 1));
  return cents / 100;
}

export function rewardPathTotal() {
  let total = 0;
  for (let level = 1; level <= MAX_LEVEL; level += 1) total += giftBudgetForLevel(level);
  return Number(total.toFixed(2));
}

export const MAX_AIRDROP_PER_PLAYER = rewardPathTotal();

export function fullPathPlayersInPool() {
  return Math.floor(AIRDROP_POOL / MAX_AIRDROP_PER_PLAYER);
}

export function splitGiftBudget(budget, count) {
  const n = Math.max(3, count);
  const parts = [];
  let left = budget;
  for (let i = 0; i < n - 1; i += 1) {
    const share = Number((budget / n * (0.75 + ((i * 17) % 10) / 20)).toFixed(2));
    const value = Math.max(0.2, Math.min(left - 0.2 * (n - i - 1), share));
    parts.push(Number(value.toFixed(2)));
    left = Number((left - value).toFixed(2));
  }
  parts.push(Number(Math.max(0.2, left).toFixed(2)));
  const sum = parts.reduce((a, b) => a + b, 0);
  parts[parts.length - 1] = Number((parts[parts.length - 1] + (budget - sum)).toFixed(2));
  return parts;
}

// Where the road and river run. Each level uses the next layout, so no two in a row look alike.
// Positions and swings are fractions of the screen width.
const LAYOUTS = [
  [0.30, 0.73, 0.09, 0.09, 1], [0.72, 0.28, 0.09, 0.09, 1], [0.20, 0.60, 0.06, 0.14, 1.5],
  [0.80, 0.42, 0.06, 0.14, 1.5], [0.16, 0.84, 0.05, 0.05, 0.6], [0.52, 0.85, 0.10, 0.04, 1.8],
  [0.48, 0.15, 0.10, 0.04, 1.8], [0.34, 0.70, 0.12, 0.06, 2.2], [0.82, 0.18, 0.07, 0.07, 1.2],
  [0.62, 0.24, 0.14, 0.05, 0.8],
];

export function layoutForLevel(level) {
  const [road, river, roadSwing, riverSwing, bend] = LAYOUTS[(Math.max(1, level | 0) - 1) % LAYOUTS.length];
  return { road, river, roadSwing, riverSwing, bend };
}

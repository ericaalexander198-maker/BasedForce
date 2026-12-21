export const MAX_LEVEL = 100;
export const ENTRY_COST = 5;
export const TOKEN_SUPPLY = 1_000_000_000;
export const AIRDROP_POOL = 100_000_000;
export const AIRDROP_PLAYER_TARGET = 50_000;
export const MAX_AIRDROP_PER_PLAYER = AIRDROP_POOL / AIRDROP_PLAYER_TARGET;

export const DIFFICULTY = {
  relaxed: { hp: 0.75, fire: 1.25, speed: 0.85, label: 'Relaxed' },
  standard: { hp: 1, fire: 1, speed: 1, label: 'Standard' },
  fierce: { hp: 1.3, fire: 0.78, speed: 1.15, label: 'Fierce' },
};

export function levelConfig(level) {
  const L = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  const t = (L - 1) / 99;
  return {
    level: L,
    waves: 4 + Math.floor(t * 6),
    enemiesPerWave: 4 + Math.floor(t * 12),
    enemyHpMul: 1 + t * 3.2,
    enemySpeedMul: 1 + t * 0.55,
    fireInterval: Math.max(0.4, 1.8 - t * 1.25),
    bulletSpeed: 180 + t * 220,
    giftBudget: giftBudgetForLevel(L),
    pointsClear: 80 + L * 6,
    spawnGap: Math.max(0.16, 0.5 - t * 0.28),
  };
}

export const NEW_ENEMY_TYPES = [
  'falcon', 'hornet', 'phantom', 'striker', 'lynx', 'kestrel',
  'mantis', 'spectre', 'raptor', 'scythe', 'bomber', 'vortex',
  'needle', 'forge', 'mirage', 'harrier', 'gale', 'obsidian',
];

export function enemyPoolForLevel(level) {
  if (level <= 6) return ['skitter', 'lance', 'razor', 'falcon', 'needle'];
  if (level <= 14) return ['skitter', 'lance', 'dart', 'razor', 'wasp', 'hornet', 'kestrel', 'falcon'];
  if (level <= 24) return ['skitter', 'lance', 'dart', 'weaver', 'wasp', 'viper', 'lynx', 'mantis', 'hornet'];
  if (level <= 36) return ['lance', 'dart', 'weaver', 'spiral', 'mine', 'viper', 'talon', 'striker', 'scythe', 'phantom'];
  if (level <= 50) return ['weaver', 'spiral', 'mine', 'bulwark', 'prism', 'talon', 'cobra', 'raptor', 'vortex', 'spectre'];
  if (level <= 68) return ['spiral', 'bulwark', 'prism', 'hexwing', 'howler', 'cobra', 'rook', 'bomber', 'forge', 'mirage'];
  if (level <= 84) return ['bulwark', 'hexwing', 'howler', 'carrier', 'sentinel', 'rook', 'talon', 'harrier', 'gale', 'obsidian'];
  return ['hexwing', 'howler', 'carrier', 'sentinel', 'prism', 'mine', 'cobra', 'viper', 'rook', 'raptor', 'gale', 'obsidian', 'harrier', 'bomber'];
}

export const BOSSES = [
  { id: 'overseer', name: 'Overseer', power: 1, hp: 36 },
  { id: 'warden', name: 'Warden', power: 2, hp: 40 },
  { id: 'hydra', name: 'Hydra', power: 3, hp: 48 },
  { id: 'reaper', name: 'Reaper', power: 4, hp: 52 },
  { id: 'queen', name: 'Queen', power: 5, hp: 58 },
  { id: 'tempest', name: 'Tempest', power: 6, hp: 60 },
  { id: 'colossus', name: 'Colossus', power: 7, hp: 64 },
  { id: 'crown', name: 'Crown', power: 8, hp: 70 },
  { id: 'seraph', name: 'Seraph', power: 9, hp: 74 },
  { id: 'dread', name: 'Dreadnought', power: 10, hp: 78 },
  { id: 'hollow', name: 'Hollow', power: 11, hp: 82 },
  { id: 'leviathan', name: 'Leviathan', power: 12, hp: 86 },
  { id: 'omen', name: 'Omen', power: 13, hp: 90 },
  { id: 'tyrant', name: 'Tyrant', power: 14, hp: 96 },
  { id: 'apex', name: 'Apex', power: 15, hp: 104 },
];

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

export function formationSlots(count, waveIndex, width) {
  const slots = [];
  const pattern = waveIndex % 5;
  const margin = 36;
  for (let i = 0; i < count; i += 1) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    let x = margin + ((col + 0.5) / 5) * (width - margin * 2);
    let y = -40 - row * 46;
    if (pattern === 1) {
      x = width * 0.5 + (i - (count - 1) / 2) * 42;
      y = -50 - Math.abs(i - (count - 1) / 2) * 18;
    } else if (pattern === 2) {
      x = ((i % 2) * 2 - 1) * (70 + row * 16) + width * 0.5;
      y = -40 - row * 40;
    } else if (pattern === 3) {
      const a = (i / Math.max(1, count)) * Math.PI * 2;
      x = width * 0.5 + Math.cos(a) * Math.min(140, width * 0.32);
      y = -70 + Math.sin(a) * 28;
    } else if (pattern === 4) {
      x = margin + ((i * 67) % Math.max(40, width - margin * 2));
      y = -30 - (i % 4) * 36;
    }
    slots.push({ x, y });
  }
  return slots;
}

export function giftBudgetForLevel(level) {
  const L = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  const startCents = 1200;
  const endCents = 2800;
  const cents = startCents + Math.round(((L - 1) * (endCents - startCents)) / (MAX_LEVEL - 1));
  return cents / 100;
}

export function rewardPathTotal() {
  let total = 0;
  for (let level = 1; level <= MAX_LEVEL; level += 1) total += giftBudgetForLevel(level);
  return Number(total.toFixed(2));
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

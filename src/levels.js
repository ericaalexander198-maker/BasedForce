export const MAX_LEVEL = 100;
export const ENTRY_COST = 5;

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
    giftBudget: Number((4.2 + t * 2.6).toFixed(2)),
    pointsClear: 80 + L * 6,
    spawnGap: Math.max(0.16, 0.5 - t * 0.28),
  };
}

export function enemyPoolForLevel(level) {
  if (level <= 6) return ['skitter', 'lance'];
  if (level <= 14) return ['skitter', 'lance', 'dart'];
  if (level <= 24) return ['skitter', 'lance', 'dart', 'weaver'];
  if (level <= 36) return ['lance', 'dart', 'weaver', 'spiral', 'mine'];
  if (level <= 50) return ['weaver', 'spiral', 'mine', 'bulwark', 'prism'];
  if (level <= 68) return ['spiral', 'bulwark', 'prism', 'hexwing', 'howler'];
  if (level <= 84) return ['bulwark', 'hexwing', 'howler', 'carrier', 'sentinel'];
  return ['hexwing', 'howler', 'carrier', 'sentinel', 'prism', 'mine'];
}

export function bossForLevel(level) {
  if (level >= 75) return 'crown';
  if (level >= 50) return 'queen';
  if (level >= 25) return 'hydra';
  return 'overseer';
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

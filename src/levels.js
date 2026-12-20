export const MAX_LEVEL = 100;
export const ENTRY_COST = 5;

export function levelConfig(level) {
  const L = Math.max(1, Math.min(MAX_LEVEL, level | 0));
  const t = (L - 1) / 99;
  const waves = 4 + Math.floor(t * 6);
  const enemiesPerWave = 4 + Math.floor(t * 14);
  return {
    level: L,
    waves,
    enemiesPerWave,
    enemyHpMul: 1 + t * 3.4,
    enemySpeedMul: 1 + t * 0.6,
    fireInterval: Math.max(0.38, 1.85 - t * 1.35),
    bulletSpeed: 5.5 + t * 8.5,
    giftBudget: Number((4.2 + t * 2.6).toFixed(2)),
    pointsClear: 80 + L * 6,
    spawnGap: Math.max(0.18, 0.55 - t * 0.3),
  };
}

export function enemyPoolForLevel(level) {
  if (level <= 8) return ['skitter', 'lance'];
  if (level <= 20) return ['skitter', 'lance', 'weaver'];
  if (level <= 40) return ['skitter', 'lance', 'weaver', 'spiral'];
  if (level <= 65) return ['lance', 'weaver', 'spiral', 'bulwark', 'hexwing'];
  return ['weaver', 'spiral', 'bulwark', 'hexwing', 'carrier'];
}

export function formationSlots(count, waveIndex) {
  const slots = [];
  const pattern = waveIndex % 4;
  for (let i = 0; i < count; i += 1) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    let x = (col - 2) * 2.1;
    let z = -14 - row * 1.6;
    if (pattern === 1) {
      x = (i - (count - 1) / 2) * 1.35;
      z = -13.5 - Math.abs(i - (count - 1) / 2) * 0.7;
    } else if (pattern === 2) {
      x = ((i % 2) * 2 - 1) * (2.2 + row * 0.4);
      z = -13 - row * 1.4;
    } else if (pattern === 3) {
      const a = (i / count) * Math.PI * 2;
      x = Math.cos(a) * 4.2;
      z = -14 + Math.sin(a) * 1.4;
    }
    slots.push({ x, z });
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

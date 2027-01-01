// Combat tunables in one place so gunplay, enemy HP, and frame timing stay consistent.
// Gameplay code should import from here instead of scattering magic numbers.

export const ENEMY_LIFE = 0.6; // one dial for every enemy and boss
export const FIGHTER_SIZE_MULTIPLIER = 0.7;
export const QUAKE_TIME = 1.2;
export const QUANTUM_WAIT = 10;
export const QUANTUM_TIME = 3;
export const ALLY_TIME = 3;
export const ALLY_WAIT = 15;
export const MAX_DT = 0.033; // cap a hitch so shots cannot tunnel through hulls
export const SQUAD_MIN_AIR = 2; // leader + at least one escort; never pad past the wave size

export const PLAYER_SHOT = {
  forward: 520,
  triple: 540,
  tripleOuter: 520,
  burst: 620,
  burstBoost: 600,
  clusterX: 80,
  clusterY: 420,
  missile: 180,
  sonic: 210,
  boostSide: 500,
  wingman: 500,
};

export const PLAYER_FIRE_INTERVAL = {
  forward: 0.16,
  triple: 0.16,
  cluster: 0.22,
  laser: 0.14,
  sonic: 0.4,
};

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

// Frame-rate independent lerp. `rate` is the old per-second follow strength.
export function approach(current, target, rate, dt) {
  const t = 1 - Math.exp(-Math.max(0, rate) * Math.max(0, dt));
  return current + (target - current) * t;
}

export function enemyBodyBase(artRadius, type) {
  if (type === 'commander') return 12;
  if (artRadius > 22) return 18;
  if (artRadius > 18) return 12;
  return 6;
}

export function enemyHp({
  wave,
  waves,
  artRadius,
  type,
  enemyHpMul,
  difficultyHp = 1,
  power = 1,
  progress: progressOverride,
} = {}) {
  const progress = Number.isFinite(progressOverride)
    ? Math.min(1, Math.max(0, progressOverride))
    : Math.min(1, Math.max(0, (wave - 1) / Math.max(1, waves - 1)));
  const toughness = (power ** 0.78) * (0.8 + 0.45 * progress);
  const base = enemyBodyBase(artRadius, type);
  return Math.max(1, Math.round(base * enemyHpMul * difficultyHp * 2.4 * toughness * ENEMY_LIFE));
}

export function bossFightSeconds(level, bossHpStat) {
  const t = (Math.max(1, Math.min(100, level)) - 1) / 99;
  return (22 + 18 * t) * (bossHpStat / 100 + 0.45) ** 0.35;
}

export function bossHp({
  level,
  bossHpStat,
  starterDamagePerSecond,
  difficultyHp = 1,
  power = 1,
} = {}) {
  const seconds = bossFightSeconds(level, bossHpStat);
  return Math.max(1, Math.round(starterDamagePerSecond * (power ** 0.85) * seconds * difficultyHp * ENEMY_LIFE));
}

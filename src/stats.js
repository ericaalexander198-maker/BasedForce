// One source for equipment numbers, so the hangar shows exactly what the game does.
// Damage is the same at every level; better gear is what makes you stronger.
import { PLAYER_FIRE_INTERVAL } from './combat-config.js';
import { skinById } from './save.js';

// Damage per second (every projectile hitting) at tier 1. Rises with price.
export const FIRE_DPS = { forward: 12.5, triple: 38, burst: 45, cluster: 52, laser: 60, missile: 68, sonic: 76 };
export const TIER_BONUS = 0.2;
export const RAPID_BONUS = 0.12;
export const HULL_PER_LEVEL = 2;
export const AFTERBURN_STEP = 4.5;
export const SAM_DAMAGE = [0.6, 1.5, 2.5, 4];
export const WINGMAN_DAMAGE = 9;
export const WINGMAN_INTERVAL = 0.28;
export const ALLY_DAMAGE = 16;
export const ALLY_INTERVAL = 0.3;

// Damage per hit, hits per volley and seconds between volleys.
export function fireStats(mode, tier = 0, rapid = 0, skinId = 'scout') {
  const t = Math.max(1, tier);
  let interval = PLAYER_FIRE_INTERVAL[mode] || PLAYER_FIRE_INTERVAL.forward;
  let hits = 1;
  if (mode === 'triple') hits = tier >= 3 ? 5 : 3;
  if (mode === 'cluster') hits = 3 + t;
  if (mode === 'missile') { hits = t >= 3 ? 2 : 1; interval = 0.52 - t * 0.04; }
  if (mode === 'burst') interval = ((1 + t) * 0.07 + 0.46) / (2 + t); // average over one burst
  const dps = (FIRE_DPS[mode] || FIRE_DPS.forward) * (1 + (t - 1) * TIER_BONUS) * (skinById(skinId).damage || 1);
  const perHit = (dps * interval) / hits;
  const speed = 1 + rapid * RAPID_BONUS;
  return { perHit, hits, rate: speed / interval, dps: dps * speed };
}

export function samStats(level) {
  const shots = level >= 2 ? 2 : 1;
  const interval = Math.max(0.32, 0.62 - level * 0.08);
  const damage = SAM_DAMAGE[level] || SAM_DAMAGE[0];
  return { damage, interval, shots, dps: (2 * shots * damage) / interval };
}

// How much stronger a loadout is than the free starter jet (1 = starter).
export function powerRatio(loadout, fireMode, skinId) {
  const starter = loadoutStats({ abilities: {} }, 'forward', 'scout').dps;
  return Math.max(1, loadoutStats(loadout, fireMode, skinId).dps / starter);
}

export function starterDps() {
  return loadoutStats({ abilities: {} }, 'forward', 'scout').dps;
}

export function loadoutStats(loadout, fireMode, skinId) {
  const ab = loadout.abilities || {};
  const skin = skinById(skinId);
  const tier = fireMode === 'forward' ? 0 : (loadout.fireModes?.[fireMode] || 1);
  const fire = fireStats(fireMode, tier, ab.rapid || 0, skinId);
  const sam = samStats(ab.sam || 0);
  const wing = loadout.wingmen ? (2 * WINGMAN_DAMAGE) / WINGMAN_INTERVAL : 0;
  return {
    fire,
    sam,
    wing,
    dps: fire.dps + sam.dps + wing,
    speed: Math.round(((18 + (ab.afterburn || 0) * AFTERBURN_STEP) / 18) * skin.speed * 100),
    hull: 5 + (ab.hull || 0) * HULL_PER_LEVEL + skin.hull,
    shield: ab.aegis || 0,
  };
}

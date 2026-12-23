import { isAdminUsername } from './weekly.js';
import { cleanCountry } from './countries.js';
import { cleanWalletAddress, cleanXHandle } from './profile.js';

const KEY = 'basedforce.save.v2';
const LEGACY = 'basedforce.save.v1';

export const POINTS_PER_TOKEN = 10;
export const WINGMEN_COST = 515;

export const SKINS = [
  { id: 'scout', name: 'Scout', cost: 0, unlockLevel: 0, blurb: 'Balanced starter interceptor.', hull: 0, speed: 1 },
  { id: 'vanguard', name: 'Vanguard', cost: 45, unlockLevel: 4, blurb: 'Twin-engine fighter. +1 hull.', hull: 1, speed: 1 },
  { id: 'eclipse', name: 'Eclipse', cost: 75, unlockLevel: 10, blurb: 'Stealth dart. Faster handling.', hull: 0, speed: 1.12 },
  { id: 'aurora', name: 'Aurora', cost: 110, unlockLevel: 18, blurb: 'Energy-wing striker.', hull: 0, speed: 1.06 },
  { id: 'titan', name: 'Titan', cost: 150, unlockLevel: 28, blurb: 'Heavy gunship. +2 hull.', hull: 2, speed: 0.92 },
  { id: 'nova', name: 'Nova', cost: 200, unlockLevel: 40, blurb: 'Starburst fighter with bright shots.', hull: 0, speed: 1.08 },
  { id: 'wraith', name: 'Wraith', cost: 265, unlockLevel: 52, blurb: 'Crescent craft. Fast and sharp.', hull: 0, speed: 1.16 },
  { id: 'helios', name: 'Helios', cost: 340, unlockLevel: 66, blurb: 'Solar lancer. +1 hull.', hull: 1, speed: 1.04 },
  { id: 'bastion', name: 'Bastion', cost: 425, unlockLevel: 80, blurb: 'Armored escort. +3 hull.', hull: 3, speed: 0.88 },
  { id: 'comet', name: 'Comet', cost: 535, unlockLevel: 92, blurb: 'Red interceptor with a long trail.', hull: 1, speed: 1.18 },
];

export const FIRE_MODES = [
  { id: 'forward', name: 'Forward shot', max: 0, blurb: 'Starter single shot straight ahead.', costs: [], gates: [] },
  { id: 'triple', name: 'Triple lane fire', max: 3, blurb: 'Three parallel lanes. Wider with each tier.', costs: [35, 65, 105], gates: [2, 14, 28] },
  { id: 'burst', name: 'Burst lane fire', max: 3, blurb: 'A tight burst down one lane, then a pause.', costs: [55, 95, 145], gates: [9, 22, 38] },
  { id: 'cluster', name: 'Cluster fire', max: 3, blurb: 'A diamond cluster of short-range pellets.', costs: [90, 135, 195], gates: [18, 34, 50] },
  { id: 'laser', name: 'Laser fire', max: 3, blurb: 'A piercing beam that ticks damage.', costs: [130, 190, 260], gates: [30, 46, 64] },
  { id: 'missile', name: 'Missile fire', max: 3, blurb: 'Slow homing missiles from the fighter.', costs: [180, 245, 325], gates: [44, 60, 78] },
  { id: 'sonic', name: 'Sonic wave fire', max: 3, blurb: 'A rising arc that hits a wide band.', costs: [230, 310, 400], gates: [58, 74, 90] },
];

export const ABILITIES = [
  { id: 'rapid', name: 'Rapid pulse', max: 4, blurb: 'Raises automatic fire rate.', costs: [40, 70, 105, 150], gates: [3, 12, 24, 40] },
  { id: 'aegis', name: 'Aegis shield', max: 3, blurb: 'Starts each level with shield hits.', costs: [45, 85, 135], gates: [5, 18, 36] },
  { id: 'magnet', name: 'Crate magnet', max: 3, blurb: 'Pulls gift crates toward your fighter.', costs: [45, 80, 125], gates: [4, 16, 32] },
  { id: 'hull', name: 'Reinforced hull', max: 4, blurb: 'Adds maximum hull.', costs: [50, 90, 145, 205], gates: [6, 18, 34, 52] },
  { id: 'afterburn', name: 'Afterburn', max: 3, blurb: 'Makes the fighter follow your drag faster.', costs: [40, 75, 120], gates: [3, 14, 28] },
  { id: 'repair', name: 'Field repair', max: 2, blurb: 'Restores hull once or twice each level.', costs: [65, 115], gates: [8, 26] },
  { id: 'sam', name: 'SAM drone', max: 3, blurb: 'Upgrades the wing drone: faster fire, then twin missiles, then heavier hits.', costs: [70, 120, 185], gates: [7, 22, 44] },
];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function emptyFireModes() {
  return { triple: 0, burst: 0, cluster: 0, laser: 0, missile: 0, sonic: 0 };
}

function defaults() {
  return {
    version: 4,
    testBalance: 50,
    points: 0,
    highestCleared: 0,
    username: '',
    country: '',
    xHandle: '',
    sessionToken: '',
    progressResetV1: true,
    lastCheckIn: null,
    checkInStreak: 0,
    selectedSkin: 'scout',
    unlockedSkins: ['scout'],
    abilities: { rapid: 0, aegis: 0, magnet: 0, hull: 0, afterburn: 0, repair: 0, sam: 0 },
    fireModes: emptyFireModes(),
    equippedFire: 'forward',
    pointsConverted: true,
    sound: true,
    music: true,
    wallet: '',
    walletChainId: null,
    wingmen: false,
    airdropEarned: 0,
    chainCheckins: {},
    settings: {
      graphics: 'medium',
      difficulty: 'standard',
      shake: true,
      showFps: false,
      theme: 'dark',
      fpsLimit: 60,
    },
  };
}

function migrateFire(raw) {
  const modes = { ...emptyFireModes(), ...(raw.fireModes || {}) };
  const spread = Math.max(0, Number(raw.abilities?.spread) || 0);
  if (spread > 0 && !modes.triple) modes.triple = Math.min(3, spread);
  FIRE_MODES.forEach((mode) => {
    if (mode.id === 'forward') return;
    modes[mode.id] = Math.max(0, Math.min(mode.max, Number(modes[mode.id]) || 0));
  });
  let equipped = raw.equippedFire || 'forward';
  if (equipped !== 'forward' && !(modes[equipped] > 0)) equipped = modes.triple > 0 ? 'triple' : 'forward';
  return { modes, equipped };
}

function migrate(raw) {
  const base = defaults();
  const fire = migrateFire(raw || {});
  let testBalance = Number(raw.testBalance);
  if (!Number.isFinite(testBalance)) testBalance = base.testBalance;
  const leftoverPoints = Math.max(0, Number(raw.points) || 0);
  if (leftoverPoints > 0 && raw.pointsConverted !== true) {
    testBalance = Number((testBalance + leftoverPoints / POINTS_PER_TOKEN).toFixed(2));
  }
  const abilities = { ...base.abilities };
  ABILITIES.forEach((ability) => {
    abilities[ability.id] = Math.max(0, Math.min(ability.max, Number(raw.abilities?.[ability.id]) || 0));
  });
  const progressReset = raw.progressResetV1 === true;
  return {
    ...base,
    ...raw,
    version: 4,
    testBalance: Number(testBalance.toFixed(2)),
    points: Math.max(0, Math.floor(Number(raw.leaderboardPoints ?? raw.runPoints) || 0)),
    highestCleared: progressReset ? Math.max(0, Math.floor(Number(raw.highestCleared) || 0)) : 0,
    progressResetV1: true,
    username: typeof raw.username === 'string' ? raw.username : '',
    country: cleanCountry(raw.country),
    xHandle: cleanXHandle(raw.xHandle),
    sessionToken: typeof raw.sessionToken === 'string' ? raw.sessionToken : '',
    unlockedSkins: Array.isArray(raw.unlockedSkins) ? raw.unlockedSkins : ['scout'],
    abilities,
    fireModes: fire.modes,
    equippedFire: fire.equipped,
    pointsConverted: true,
    settings: {
      ...base.settings,
      ...(raw.settings || {}),
      theme: raw.settings?.theme === 'dark' ? 'dark' : 'light',
      fpsLimit: [45, 60].includes(Number(raw.settings?.fpsLimit))
        ? Number(raw.settings.fpsLimit)
        : 60,
    },
    sound: raw.sound !== false,
    music: raw.music !== false,
    wallet: cleanWalletAddress(raw.wallet),
    walletChainId: raw.walletChainId == null
      ? null
      : Number.isInteger(Number(raw.walletChainId)) ? Number(raw.walletChainId) : null,
    wingmen: raw.wingmen === true,
    chainCheckins: raw.chainCheckins && typeof raw.chainCheckins === 'object' ? raw.chainCheckins : {},
    airdropEarned: Math.max(0, Number(raw.airdropEarned) || 0),
  };
}

export function loadSave() {
  try {
    const current = localStorage.getItem(KEY);
    if (current) {
      const migrated = migrate(JSON.parse(current));
      writeSave(migrated);
      return migrated;
    }
    const legacy = localStorage.getItem(LEGACY);
    if (legacy) {
      const migrated = migrate(JSON.parse(legacy));
      writeSave(migrated);
      return migrated;
    }
    return defaults();
  } catch {
    return defaults();
  }
}

export function writeSave(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function formatTokens(value) {
  return `${Number(value).toFixed(2)} $BLUST`;
}

export function skinById(id) {
  return SKINS.find((skin) => skin.id === id) || SKINS[0];
}

export function fireModeById(id) {
  return FIRE_MODES.find((mode) => mode.id === id) || FIRE_MODES[0];
}

export function nextCost(item, currentLevel) {
  return item.costs[currentLevel] ?? null;
}

export function nextGate(item, currentLevel) {
  return item.gates[currentLevel] ?? null;
}

export function applyAdminUnlocks(state) {
  if (!state || !isAdminUsername(state.username)) return state;
  const fireModes = { ...emptyFireModes() };
  FIRE_MODES.forEach((mode) => {
    if (mode.id === 'forward') return;
    fireModes[mode.id] = mode.max;
  });
  const abilities = {};
  ABILITIES.forEach((ability) => {
    abilities[ability.id] = ability.max;
  });
  return {
    ...state,
    unlockedSkins: SKINS.map((skin) => skin.id),
    fireModes,
    abilities,
  };
}

export function sanitizeLoadout(state) {
  if (!state || isAdminUsername(state.username)) return state;
  if (!state.unlockedSkins.includes(state.selectedSkin)) state.selectedSkin = 'scout';
  if (state.equippedFire !== 'forward' && !(state.fireModes?.[state.equippedFire] > 0)) {
    state.equippedFire = 'forward';
  }
  return state;
}

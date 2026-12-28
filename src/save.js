import { isAdminUsername } from './weekly.js';
import { cleanCountry } from './countries.js';
import { cleanXHandle } from './profile.js';

const KEY = 'basedforce.save.v2';
const LEGACY = 'basedforce.save.v1';

export const POINTS_PER_TOKEN = 10;
export const WINGMEN_COST = 2575;
export const QUANTUM_COST = 1500;
export const ALLY_COST = 2000;

export const SKINS = [
  { id: 'scout', damage: 1, name: 'Scout', cost: 0, unlockLevel: 0, blurb: 'Balanced starter interceptor.', hull: 0, speed: 1 },
  { id: 'vanguard', damage: 1.05, name: 'Vanguard', cost: 225, unlockLevel: 0, blurb: 'Twin-engine fighter. +1 hull.', hull: 1, speed: 1 },
  { id: 'eclipse', damage: 1.1, name: 'Eclipse', cost: 375, unlockLevel: 0, blurb: 'Stealth dart. Faster handling.', hull: 0, speed: 1.12 },
  { id: 'aurora', damage: 1.15, name: 'Aurora', cost: 550, unlockLevel: 0, blurb: 'Energy-wing striker.', hull: 0, speed: 1.06 },
  { id: 'titan', damage: 1.2, name: 'Titan', cost: 750, unlockLevel: 0, blurb: 'Heavy gunship. +2 hull.', hull: 2, speed: 0.92 },
  { id: 'nova', damage: 1.25, name: 'Nova', cost: 1000, unlockLevel: 0, blurb: 'Starburst fighter with bright shots.', hull: 0, speed: 1.08 },
  { id: 'wraith', damage: 1.3, name: 'Wraith', cost: 1325, unlockLevel: 0, blurb: 'Crescent craft. Fast and sharp.', hull: 0, speed: 1.16 },
  { id: 'helios', damage: 1.35, name: 'Helios', cost: 1700, unlockLevel: 0, blurb: 'Solar lancer. +1 hull.', hull: 1, speed: 1.04 },
  { id: 'bastion', damage: 1.4, name: 'Bastion', cost: 2125, unlockLevel: 0, blurb: 'Armored escort. +3 hull.', hull: 3, speed: 0.88 },
  { id: 'comet', damage: 1.5, name: 'Comet', cost: 2675, unlockLevel: 0, blurb: 'Red interceptor with a long trail.', hull: 1, speed: 1.18 },
];

export const FIRE_MODES = [
  { id: 'forward', name: 'Forward shot', max: 0, blurb: 'Starter single shot straight ahead.', costs: [], gates: [] },
  { id: 'triple', name: 'Triple lane fire', max: 3, blurb: 'Three parallel lanes. Wider with each tier.', costs: [175, 325, 525], gates: [0, 0, 0] },
  { id: 'burst', name: 'Burst lane fire', max: 3, blurb: 'A tight burst down one lane, then a pause.', costs: [275, 475, 725], gates: [0, 0, 0] },
  { id: 'cluster', name: 'Cluster fire', max: 3, blurb: 'A diamond cluster of short-range pellets.', costs: [450, 675, 975], gates: [0, 0, 0] },
  { id: 'laser', name: 'Laser fire', max: 3, blurb: 'A piercing beam that ticks damage.', costs: [650, 950, 1300], gates: [0, 0, 0] },
  { id: 'missile', name: 'Missile fire', max: 3, blurb: 'Slow homing missiles from the fighter.', costs: [900, 1225, 1625], gates: [0, 0, 0] },
  { id: 'sonic', name: 'Sonic wave fire', max: 3, blurb: 'A rising arc that hits a wide band.', costs: [1150, 1550, 2000], gates: [0, 0, 0] },
];

export const ABILITIES = [
  { id: 'rapid', name: 'Rapid pulse', max: 4, blurb: '+12% fire rate and weapon damage per second per level.', costs: [200, 350, 525, 750], gates: [0, 0, 0, 0] },
  { id: 'aegis', name: 'Aegis shield', max: 3, blurb: 'Starts each level with shield hits.', costs: [225, 425, 675], gates: [0, 0, 0] },
  { id: 'magnet', name: 'Crate magnet', max: 3, blurb: 'Pulls gift crates toward your fighter.', costs: [225, 400, 625], gates: [0, 0, 0] },
  { id: 'hull', name: 'Reinforced hull', max: 4, blurb: '+2 hull per level.', costs: [250, 450, 725, 1025], gates: [0, 0, 0, 0] },
  { id: 'afterburn', name: 'Afterburn', max: 3, blurb: 'Makes the fighter follow your drag faster.', costs: [200, 375, 600], gates: [0, 0, 0] },
  { id: 'repair', name: 'Field repair', max: 2, blurb: 'Restores hull once or twice each level.', costs: [325, 575], gates: [0, 0] },
  { id: 'sam', name: 'SAM drone', max: 3, blurb: 'Upgrades the wing drone: faster fire, then twin missiles, then heavier hits.', costs: [350, 600, 925], gates: [0, 0, 0] },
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
    testBalance: 0,
    claimableBlust: 0,
    chainBalance: 0,
    points: 0,
    highestCleared: 0,
    cleared: null,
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
    wingmen: false,
    quantum: false,
    allies: false,
    airdropEarned: 0,
    week: null,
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
  // Old in-game credits were not the BLUST token. They are retired and are not claimable.
  const claimableBlust = Math.max(0, Number(raw.claimableBlust) || 0);
  const chainBalance = Math.max(0, Number(raw.chainBalance) || 0);
  const testBalance = chainBalance;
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
    claimableBlust: Number(claimableBlust.toFixed(2)),
    chainBalance: Number(chainBalance.toFixed(2)),
    tokenLedgerV1: true,
    points: Math.max(0, Math.floor(Number(raw.leaderboardPoints ?? raw.runPoints) || 0)),
    highestCleared: progressReset ? Math.max(0, Math.floor(Number(raw.highestCleared) || 0)) : 0,
    cleared: progressReset && Array.isArray(raw.cleared) ? raw.cleared.filter((n) => Number.isInteger(n) && n >= 1 && n <= 100) : null,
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
    wingmen: raw.wingmen === true,
    quantum: raw.quantum === true,
    allies: raw.allies === true,
    serverBalance: Number.isFinite(raw.serverBalance) ? raw.serverBalance : null,
    week: raw.week && Array.isArray(raw.week.claimed) ? raw.week : null,
    airdropEarned: Math.max(0, Number(raw.airdropEarned) || 0),
  };
}

// Accounts now need a password. Anything saved by the old name-only accounts is dropped once.
const ACCOUNTS_VERSION = 2;

function dropOldAccounts(save) {
  if (save.accountsVersion === ACCOUNTS_VERSION) return save;
  const fresh = defaults();
  ACCOUNT_KEYS.forEach((key) => { save[key] = fresh[key]; });
  save.accounts = {};
  save.serverBalance = null;
  save.accountsVersion = ACCOUNTS_VERSION;
  return save;
}

// What the account owns, sent to the server so it follows the player to another device.
export function pickLoadout(save) {
  const { unlockedSkins, abilities, fireModes, selectedSkin, equippedFire, wingmen, quantum, allies } = save;
  return { unlockedSkins, abilities, fireModes, selectedSkin, equippedFire, wingmen, quantum, allies };
}

// Adds what the account owns to this device. Nothing already owned here is taken away.
export function mergeLoadout(save, loadout, useSelection = true) {
  if (!loadout) return;
  save.unlockedSkins = [...new Set([...(save.unlockedSkins || []), ...(loadout.unlockedSkins || [])])];
  ['abilities', 'fireModes'].forEach((group) => {
    Object.entries(loadout[group] || {}).forEach(([id, level]) => {
      save[group] = { ...save[group], [id]: Math.max(Number(save[group]?.[id]) || 0, level) };
    });
  });
  ['wingmen', 'quantum', 'allies'].forEach((key) => { save[key] = Boolean(save[key] || loadout[key]); });
  if (!useSelection) return;
  if (loadout.selectedSkin) save.selectedSkin = loadout.selectedSkin;
  if (loadout.equippedFire) save.equippedFire = loadout.equippedFire;
}

// Everything that belongs to one pilot. Sound, graphics and other settings stay with the device.
const ACCOUNT_KEYS = ['testBalance', 'claimableBlust', 'chainBalance', 'points', 'highestCleared', 'cleared', 'username', 'country', 'xHandle', 'sessionToken',
  'lastCheckIn', 'checkInStreak', 'selectedSkin', 'unlockedSkins', 'abilities', 'fireModes', 'equippedFire',
  'wingmen', 'quantum', 'allies', 'airdropEarned', 'week', 'serverBalance', 'season', 'walletAddress'];

// Puts the current pilot away on this device and brings out another one (or a brand new one).
// The kept login is what lets a pilot sign back in without a password.
export function switchAccount(save, username, keepLogin = true) {
  const accounts = { ...(save.accounts || {}) };
  if (save.username) {
    const stored = {};
    ACCOUNT_KEYS.forEach((key) => { stored[key] = save[key]; });
    if (!keepLogin) stored.sessionToken = '';
    accounts[save.username.toLowerCase()] = stored;
  }
  const fresh = { ...defaults(), serverBalance: null, season: save.season };
  const next = accounts[String(username || '').toLowerCase()] || fresh;
  ACCOUNT_KEYS.forEach((key) => { save[key] = next[key] === undefined ? fresh[key] : next[key]; });
  save.accounts = accounts;
}

// Clears this browser's progress and purchases when the server starts a new season.
export function resetProgress(save, season) {
  const fresh = defaults();
  ['testBalance', 'claimableBlust', 'chainBalance', 'points', 'highestCleared', 'cleared', 'lastCheckIn', 'checkInStreak', 'selectedSkin', 'unlockedSkins', 'abilities',
    'fireModes', 'equippedFire', 'wingmen', 'quantum', 'allies', 'airdropEarned', 'week'].forEach((key) => { save[key] = fresh[key]; });
  save.serverBalance = null;
  save.season = season;
}

export function loadSave() {
  const save = dropOldAccounts(readSave());
  try { writeSave(save); } catch { /* private mode */ }
  return save;
}

function readSave() {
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
    wingmen: true,
    quantum: true,
    allies: true,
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

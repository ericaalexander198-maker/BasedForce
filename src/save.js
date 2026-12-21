const KEY = 'basedforce.save.v2';
const LEGACY = 'basedforce.save.v1';

export const SKINS = [
  { id: 'scout', name: 'Scout', cost: 0, blurb: 'Balanced starter interceptor.', hull: 0, speed: 1 },
  { id: 'vanguard', name: 'Vanguard', cost: 320, blurb: 'Twin-engine fighter. +1 hull.', hull: 1, speed: 1 },
  { id: 'eclipse', name: 'Eclipse', cost: 580, blurb: 'Stealth dart. Faster handling.', hull: 0, speed: 1.12 },
  { id: 'aurora', name: 'Aurora', cost: 900, blurb: 'Energy-wing striker.', hull: 0, speed: 1.06 },
  { id: 'titan', name: 'Titan', cost: 1320, blurb: 'Heavy gunship. +2 hull.', hull: 2, speed: 0.92 },
  { id: 'nova', name: 'Nova', cost: 1840, blurb: 'Starburst fighter with bright shots.', hull: 0, speed: 1.08 },
  { id: 'wraith', name: 'Wraith', cost: 2460, blurb: 'Crescent craft. Fast and sharp.', hull: 0, speed: 1.16 },
  { id: 'helios', name: 'Helios', cost: 3180, blurb: 'Solar lancer. +1 hull.', hull: 1, speed: 1.04 },
  { id: 'bastion', name: 'Bastion', cost: 4000, blurb: 'Armored escort. +3 hull.', hull: 3, speed: 0.88 },
  { id: 'comet', name: 'Comet', cost: 4920, blurb: 'Red interceptor with a long trail.', hull: 1, speed: 1.18 },
];

export const ABILITIES = [
  { id: 'spread', name: 'Spread fire', max: 4, blurb: 'Adds extra forward shots.' },
  { id: 'rapid', name: 'Rapid pulse', max: 4, blurb: 'Raises automatic fire rate.' },
  { id: 'aegis', name: 'Aegis shield', max: 3, blurb: 'Starts each level with shield hits.' },
  { id: 'magnet', name: 'Crate magnet', max: 3, blurb: 'Pulls gift crates toward your fighter.' },
  { id: 'hull', name: 'Reinforced hull', max: 4, blurb: 'Adds maximum hull points.' },
  { id: 'afterburn', name: 'Afterburn', max: 3, blurb: 'Makes the fighter follow your drag faster.' },
  { id: 'repair', name: 'Field repair', max: 2, blurb: 'Restores hull once or twice each level.' },
  { id: 'sam', name: 'SAM drone', max: 3, blurb: 'Upgrades the wing drone: faster fire, then twin missiles, then heavier hits.' },
];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaults() {
  return {
    version: 2,
    testBalance: 50,
    points: 0,
    highestCleared: 0,
    lastCheckIn: null,
    checkInStreak: 0,
    selectedSkin: 'scout',
    unlockedSkins: ['scout'],
    abilities: { spread: 0, rapid: 0, aegis: 0, magnet: 0, hull: 0, afterburn: 0, repair: 0, sam: 0 },
    sound: true,
    music: true,
    wallet: null,
    walletChainId: null,
    airdropEarned: 0,
    settings: {
      graphics: 'medium',
      difficulty: 'standard',
      shake: true,
      showFps: false,
    },
  };
}

function migrate(raw) {
  const base = defaults();
  return {
    ...base,
    ...raw,
    version: 2,
    unlockedSkins: Array.isArray(raw.unlockedSkins) ? raw.unlockedSkins : ['scout'],
    abilities: { ...base.abilities, ...(raw.abilities || {}) },
    settings: { ...base.settings, ...(raw.settings || {}) },
    sound: raw.sound !== false,
    music: raw.music !== false,
    wallet: raw.wallet || null,
    walletChainId: raw.walletChainId ?? null,
    airdropEarned: Math.max(0, Number(raw.airdropEarned) || 0),
  };
}

export function loadSave() {
  try {
    const current = localStorage.getItem(KEY);
    if (current) return migrate(JSON.parse(current));
    const legacy = localStorage.getItem(LEGACY);
    if (legacy) return migrate(JSON.parse(legacy));
    return defaults();
  } catch {
    return defaults();
  }
}

export function writeSave(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function abilityCost(level) {
  return 140 + level * 90;
}

export function formatTokens(value) {
  return `${Number(value).toFixed(2)} test tokens`;
}

export function skinById(id) {
  return SKINS.find((skin) => skin.id === id) || SKINS[0];
}

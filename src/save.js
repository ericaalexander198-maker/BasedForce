const KEY = 'basedforce.save.v1';

export const SKINS = [
  { id: 'scout', name: 'Scout', cost: 0, blurb: 'Balanced starter interceptor.' },
  { id: 'vanguard', name: 'Vanguard', cost: 180, blurb: 'Twin-engine fighter with a wider hull.' },
  { id: 'eclipse', name: 'Eclipse', cost: 420, blurb: 'Angular stealth craft with dark plating.' },
  { id: 'aurora', name: 'Aurora', cost: 760, blurb: 'Energy-wing striker with bright thrusters.' },
  { id: 'titan', name: 'Titan', cost: 1200, blurb: 'Heavy gunship built to soak fire.' },
];

export const ABILITIES = [
  { id: 'spread', name: 'Spread fire', max: 4, blurb: 'Adds extra forward shots.' },
  { id: 'rapid', name: 'Rapid pulse', max: 4, blurb: 'Raises automatic fire rate.' },
  { id: 'aegis', name: 'Aegis shield', max: 3, blurb: 'Starts each level with shield hits.' },
  { id: 'magnet', name: 'Crate magnet', max: 3, blurb: 'Pulls gift crates toward your fighter.' },
  { id: 'hull', name: 'Reinforced hull', max: 4, blurb: 'Adds maximum hull points.' },
];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaults() {
  return {
    version: 1,
    testBalance: 50,
    points: 0,
    highestCleared: 0,
    lastCheckIn: null,
    checkInStreak: 0,
    selectedSkin: 'scout',
    unlockedSkins: ['scout'],
    abilities: { spread: 0, rapid: 0, aegis: 0, magnet: 0, hull: 0 },
    sound: true,
    wallet: null,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    return { ...defaults(), ...parsed, abilities: { ...defaults().abilities, ...(parsed.abilities || {}) } };
  } catch {
    return defaults();
  }
}

export function writeSave(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function abilityCost(level) {
  return 60 + level * 40;
}

export function formatTokens(value) {
  return `${Number(value).toFixed(2)} test tokens`;
}

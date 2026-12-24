// The 300,000,000 community pool is released over CAMPAIGN_WEEKS weeks, never all at once.
// Change CAMPAIGN_START to the Monday you launch. Weeks roll over Monday 00:00 UTC.
export const CAMPAIGN_START = Date.UTC(2026, 11, 21);
export const CAMPAIGN_WEEKS = 40;
// While true, anyone with a username earns test $BLUST without a wallet or X handle.
// Set to false before a real token.
export const TEST_MODE = true;
export const WEEKLY_LEVEL_CAP = 1250;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function campaignWeek(now = Date.now()) {
  return Math.max(1, Math.floor((now - CAMPAIGN_START) / WEEK_MS) + 1);
}

export function campaignOver(now = Date.now()) {
  return campaignWeek(now) > CAMPAIGN_WEEKS;
}

// This week's counters. They start again from zero when a new week begins.
export function weekState(save) {
  const n = campaignWeek();
  if (save.week?.n !== n) save.week = { n, levels: 0, wins: 0, kills: 0, bosses: 0, claimed: [] };
  save.week.bosses = Number(save.week.bosses) || 0;
  return save.week;
}

// With 7 daily check-ins of 25 these add up to 625 per player per week.
export const WEEKLY_TASKS = [
  { id: 'wins', name: 'Win 5 levels', stat: 'wins', goal: 5, reward: 200 },
  { id: 'kills', name: 'Destroy 300 enemies', stat: 'kills', goal: 300, reward: 150 },
  { id: 'bosses', name: 'Defeat 5 final bosses', stat: 'bosses', goal: 5, reward: 100 },
];

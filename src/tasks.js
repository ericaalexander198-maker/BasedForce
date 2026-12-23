// One-time tasks, each checked against the player's own game state.
// With the daily check-in (CHECK_IN_CAP) they add up to TASK_CAP per player.
export const TASK_CAP = 25_000;
export const CHECK_IN_CAP = 3_000;

const cleared = (level, reward) => ({
  id: `clear-${level}`, name: `Clear level ${level}`, reward, done: (save) => save.highestCleared >= level,
});

const upgrades = (save) => Object.values({ ...save.abilities, ...save.fireModes }).some((tier) => tier > 0);

export const TASKS = [
  { id: 'profile', name: 'Add X handle and Base wallet', reward: 1000, done: () => true },
  cleared(1, 500),
  { id: 'upgrade', name: 'Buy your first upgrade', reward: 500, done: upgrades },
  cleared(10, 1500),
  { id: 'fleet', name: 'Own 3 jets', reward: 1000, done: (save) => save.unlockedSkins.length >= 3 },
  cleared(25, 2500),
  cleared(50, 4000),
  cleared(75, 5000),
  cleared(100, 6000),
];

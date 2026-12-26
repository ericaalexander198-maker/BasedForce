// A new season wipes the player data once. The old data is backed up first.
// Change SEASON to reset again.
export const SEASON = 3;

// Season 3 starts accounts with passwords, so every old account is removed.
export function applySeason(store) {
  store.players = {};
  store.sessions = {};
  store.nonces = {};
  store.limits = {};
  store.codes = {};
  store.season = SEASON;
}

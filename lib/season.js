import { clearedLevels } from '../src/campaign.js';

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

// Raise BOARD_RESET to clear the leaderboard and lock the levels again.
// Accounts, $BLUST and hangar items are kept.
export const BOARD_RESET = 1;

export function applyBoardReset(store) {
  Object.values(store.players).forEach((player) => {
    // Levels already paid for never pay $BLUST again, even after they are locked.
    player.paid = [...new Set([...(player.paid || []), ...clearedLevels(player)])];
    player.cleared = [];
    player.highestCleared = 0;
    player.points = 0;
    player.run = null;
  });
  store.boardReset = BOARD_RESET;
}

// A new season wipes everyone's progress once. Usernames, countries, X handles and wallets stay.
// Change SEASON to reset again. The old data is backed up first.
export const SEASON = 2;

export function applySeason(store) {
  Object.values(store.players).forEach((player) => {
    Object.assign(player, { points: 0, blustBalance: 250, highestCleared: 0, airdropEarned: 0, week: null, lastCheckIn: '', flags: 0, lastFlag: '' });
    delete player.run;
  });
  store.season = SEASON;
}

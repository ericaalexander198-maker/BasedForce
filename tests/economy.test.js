import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECK_IN_REWARD, giftBudgetForLevel, MAX_LEVEL } from '../src/levels.js';
import { expectedKills, runReward, KILL_SHARE } from '../src/rewards.js';
import { WEEKLY_TASKS } from '../src/campaign.js';
import { finishRun, startRun, claim, MAX_RUN_MS } from '../lib/economy.js';
import { SKINS, FIRE_MODES, ABILITIES, WINGMEN_COST, QUANTUM_COST, ALLY_COST } from '../src/save.js';
import { cleanUsername } from '../src/errors.js';
import { todayKey } from '../src/save.js';

test('level rewards rise from 300.00 to 700.00', () => {
  assert.equal(giftBudgetForLevel(1), 300);
  assert.equal(giftBudgetForLevel(100), 700);
  assert.ok(giftBudgetForLevel(50) > giftBudgetForLevel(1));
});

test('full clear pays about the level budget, split 30% kills and 70% boss', () => {
  assert.equal(KILL_SHARE, 0.3);
  const kills = expectedKills(1) - 1;
  const full = runReward(1, kills, true);
  assert.ok(full > 290 && full <= 300);
  assert.equal(runReward(1, 0, true), 210);
  assert.equal(runReward(1, kills, false), 86.25);
});

test('daily check-in and weekly tasks keep their published payouts', () => {
  assert.equal(CHECK_IN_REWARD, 25);
  assert.deepEqual(WEEKLY_TASKS.map((task) => task.reward), [200, 150, 100]);
});

test('hangar catalog still has a full-shop sink near 43,550 $BLUST', () => {
  let shop = 0;
  SKINS.forEach((skin) => { shop += skin.cost; });
  FIRE_MODES.forEach((mode) => mode.costs.forEach((cost) => { shop += cost; }));
  ABILITIES.forEach((ability) => ability.costs.forEach((cost) => { shop += cost; }));
  shop += WINGMEN_COST + QUANTUM_COST + ALLY_COST;
  assert.equal(shop, 43550);
});

test('usernames stay 3 to 16 letters, numbers, or underscores', () => {
  assert.equal(cleanUsername('ab'), '');
  assert.equal(cleanUsername('pilot_1'), 'pilot_1');
  assert.equal(cleanUsername('bad name'), '');
});

test('startRun rejects unknown levels and rapid restarts', () => {
  const player = { highestCleared: 0 };
  assert.equal(startRun(player, 0, false).status, 400);
  const first = startRun(player, 1, false);
  assert.ok(first.runId);
  const again = startRun(player, 1, false);
  assert.equal(again.status, 429);
});

test('finishRun pays a first clear and refuses a replay payout', () => {
  const player = { highestCleared: 0, points: 0, claimableBlust: 0, airdropEarned: 0 };
  const started = startRun(player, 1, false);
  player.run.at -= 40_000;
  const kills = expectedKills(1) - 1;
  const win = finishRun(player, { runId: started.runId, won: true, kills, score: 1200 });
  assert.equal(win.reward, runReward(1, kills, true));
  assert.equal(player.claimableBlust, win.reward);
  assert.equal(player.highestCleared, 1);
  player.run = { id: 'replay', level: 1, at: Date.now() - 40_000 };
  const replay = finishRun(player, { runId: 'replay', won: true, kills: 10, score: 800 });
  assert.equal(replay.reward, 0);
  assert.match(replay.note, /already cleared/);
});

test('a second finish of the same runId pays 0', () => {
  const player = { highestCleared: 0, points: 0, claimableBlust: 0, airdropEarned: 0 };
  const started = startRun(player, 1, false);
  player.run.at -= 40_000;
  const kills = expectedKills(1) - 1;
  const first = finishRun(player, { runId: started.runId, won: true, kills, score: 1200 });
  const paid = player.claimableBlust;
  assert.equal(first.reward, runReward(1, kills, true));
  const second = finishRun(player, { runId: started.runId, won: true, kills, score: 1200 });
  assert.equal(second.status, 409);
  assert.equal(player.claimableBlust, paid);
});

test('a stale runId is rejected and pays nothing', () => {
  const player = { highestCleared: 0, points: 0, claimableBlust: 0, airdropEarned: 0 };
  const started = startRun(player, 1, false);
  player.run.at -= MAX_RUN_MS + 1;
  const stale = finishRun(player, { runId: started.runId, won: true, kills: expectedKills(1) - 1, score: 1200 });
  assert.equal(stale.status, 409);
  assert.match(stale.error, /expired/);
  assert.equal(player.claimableBlust, 0);
  assert.equal(player.highestCleared, 0);
  assert.equal(player.points, 0);
});

test('finishRun rejects automated browsers and impossible clear times', () => {
  const bot = { highestCleared: 0, points: 0 };
  const started = startRun(bot, 1, false);
  bot.run.at -= 40_000;
  const flagged = finishRun(bot, { runId: started.runId, won: true, kills: 8, score: 10, automated: true });
  assert.equal(flagged.reward, 0);
  assert.equal(flagged.rejected, 'automated browser');

  const rusher = { highestCleared: 0, points: 0 };
  const run = startRun(rusher, 1, false);
  rusher.run.at -= 4_000;
  const fast = finishRun(rusher, { runId: run.runId, won: true, kills: 8, score: 10 });
  assert.equal(fast.rejected, 'level cleared too fast');
});

test('check-in day keys use UTC so the client matches the server', () => {
  assert.equal(todayKey(new Date('2027-01-01T23:30:00.000Z')), '2027-01-01');
  assert.equal(todayKey(new Date('2027-01-02T00:10:00.000Z')), '2027-01-02');
});

test('check-in can be claimed once per UTC day', () => {
  const player = { claimableBlust: 0, airdropEarned: 0 };
  const first = claim(player, 'checkin');
  assert.equal(first.reward, 25);
  const second = claim(player, 'checkin');
  assert.equal(second.status, 409);
});

test('the campaign path has 100 levels', () => {
  assert.equal(MAX_LEVEL, 100);
});

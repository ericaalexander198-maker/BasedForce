// Every $BLUST increase is decided here, on the server.
import { randomBytes } from 'node:crypto';
import { TEST_MODE, WEEKLY_TASKS, campaignOver, clearedLevels, weekState } from '../src/campaign.js';
import { CHECK_IN_REWARD, levelConfig } from '../src/levels.js';
import { expectedKills, runReward } from '../src/rewards.js';

const MIN_START_GAP_MS = 3000;
const MIN_SECONDS_PER_WAVE = 3;
const MAX_KILLS_PER_SECOND = 4;
export const MAX_RUN_MS = 30 * 60 * 1000;

const money = (value) => Number((Number(value) || 0).toFixed(2));

function pay(player, amount) {
  player.claimableBlust = money((Number(player.claimableBlust) || 0) + amount);
  player.airdropEarned = money((Number(player.airdropEarned) || 0) + amount);
}

// Old in-game credits were not the BLUST token. They are retired and are not claimable.
export function retireTestLedger(player) {
  if (player.tokenLedgerV1) return false;
  player.claimableBlust = money(Number(player.claimableBlust) || 0);
  player.blustBalance = 0;
  player.testGrant = true;
  player.tokenLedgerV1 = true;
  return true;
}

export function grantTestBlust(player) {
  return retireTestLedger(player);
}

export function startRun(player, rawLevel, isAdmin) {
  const level = Math.floor(Number(rawLevel));
  if (!(level >= 1 && level <= 100)) return { status: 400, error: 'Unknown level.' };
  if (!TEST_MODE && !isAdmin && level > (Number(player.highestCleared) || 0) + 1) return { status: 403, error: 'That level is still locked.' };
  if (player.run && Date.now() - player.run.at < MIN_START_GAP_MS) return { status: 429, error: 'Too many runs. Wait a moment.' };
  player.run = { id: randomBytes(12).toString('hex'), level, at: Date.now() };
  return { runId: player.run.id };
}

function flag(player, reason) {
  player.flags = (Number(player.flags) || 0) + 1;
  player.lastFlag = reason;
}

export function finishRun(player, body) {
  const run = player.run;
  if (!run || run.id !== body.runId) return { status: 409, error: 'This run was already counted or has expired.' };
  if (Date.now() - Number(run.at) > MAX_RUN_MS) {
    player.run = { ...run, id: '' };
    return { status: 409, error: 'This run was already counted or has expired.' };
  }
  player.run = { ...run, id: '' }; // one payment per run

  const seconds = (Date.now() - run.at) / 1000;
  const kills = Math.max(0, Math.floor(Number(body.kills) || 0));
  const won = body.won === true;
  let reason = '';
  if (body.automated) reason = 'automated browser';
  else if (kills > expectedKills(run.level) * 6) reason = 'too many kills';
  else if (kills > seconds * MAX_KILLS_PER_SECOND + 3) reason = 'kills too fast';
  else if (won && seconds < levelConfig(run.level).waves * MIN_SECONDS_PER_WAVE) reason = 'level cleared too fast';
  if (reason) {
    flag(player, reason);
    return { reward: 0, rejected: reason };
  }

  const cleared = clearedLevels(player);
  const replay = cleared.includes(run.level);
  player.points = (Number(player.points) || 0) + Math.min(500_000, Math.max(0, Math.floor(Number(body.score) || 0)));
  if (replay) return { reward: 0, note: 'you already cleared this level' };
  if (won) player.cleared = [...cleared, run.level];
  if (won) player.highestCleared = Math.max(Number(player.highestCleared) || 0, run.level);

  if (campaignOver()) return { reward: 0, note: 'the campaign has ended' };
  const week = weekState(player);
  const reward = runReward(run.level, kills, won);
  week.levels = money(week.levels + reward);
  week.wins += won ? 1 : 0;
  week.bosses += won ? 1 : 0;
  week.kills += kills;
  pay(player, reward);
  return { reward };
}

export function claim(player, id) {
  if (campaignOver()) return { status: 403, error: 'The campaign has ended.' };
  if (id === 'checkin') {
    const today = new Date().toISOString().slice(0, 10);
    if (player.lastCheckIn === today) return { status: 409, error: 'Already checked in today.' };
    player.lastCheckIn = today;
    pay(player, CHECK_IN_REWARD);
    return { reward: CHECK_IN_REWARD };
  }
  const task = WEEKLY_TASKS.find((item) => item.id === id);
  const week = weekState(player);
  if (!task || week.claimed.includes(id) || week[task.stat] < task.goal) return { status: 409, error: 'This task is not ready.' };
  week.claimed.push(id);
  pay(player, task.reward);
  return { reward: task.reward };
}

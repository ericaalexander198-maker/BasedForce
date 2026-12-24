// Every $BLUST increase is decided here, on the server.
import { randomBytes } from 'node:crypto';
import { TEST_MODE, WEEKLY_LEVEL_CAP, WEEKLY_TASKS, campaignOver, weekState } from '../src/campaign.js';
import { CHECK_IN_REWARD, levelConfig } from '../src/levels.js';
import { expectedKills, runReward } from '../src/rewards.js';
import { BASE_CHAIN_ID, cleanWalletAddress, cleanXHandle } from '../src/profile.js';

const MIN_START_GAP_MS = 3000;
const MIN_SECONDS_PER_WAVE = 5;
const MAX_KILLS_PER_SECOND = 4;

const money = (value) => Number((Number(value) || 0).toFixed(2));

export function eligible(player) {
  return TEST_MODE || Boolean(cleanXHandle(player.xHandle) && cleanWalletAddress(player.wallet)
    && Number(player.walletChainId) === BASE_CHAIN_ID);
}

function pay(player, amount) {
  player.blustBalance = money((Number(player.blustBalance) || 0) + amount);
  player.airdropEarned = money((Number(player.airdropEarned) || 0) + amount);
}

export function startRun(player, rawLevel, isAdmin) {
  const level = Math.floor(Number(rawLevel));
  if (!(level >= 1 && level <= 100)) return { status: 400, error: 'Unknown level.' };
  if (!isAdmin && level > (Number(player.highestCleared) || 0) + 1) return { status: 403, error: 'That level is still locked.' };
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

  player.points = (Number(player.points) || 0) + Math.min(500_000, Math.max(0, Math.floor(Number(body.score) || 0)));
  if (won) player.highestCleared = Math.max(Number(player.highestCleared) || 0, run.level);

  if (!eligible(player)) return { reward: 0, note: 'add your X handle and Base wallet in Profile, then tap Save profile' };
  if (campaignOver()) return { reward: 0, note: 'the campaign has ended' };
  const week = weekState(player);
  const reward = money(Math.max(0, Math.min(runReward(run.level, kills, won), WEEKLY_LEVEL_CAP - week.levels)));
  week.levels = money(week.levels + reward);
  week.wins += won ? 1 : 0;
  week.bosses += won ? 1 : 0;
  week.kills += kills;
  pay(player, reward);
  return week.levels >= WEEKLY_LEVEL_CAP ? { reward, note: 'weekly level limit reached' } : { reward };
}

export function claim(player, id) {
  if (!eligible(player)) return { status: 403, error: 'Add your X handle and Base wallet first.' };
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

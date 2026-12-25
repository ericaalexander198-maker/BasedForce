// How a run turns into $BLUST. The browser uses this for the live counter; the server uses
// the same numbers to decide what is actually paid. 30% comes from ordinary kills and 70%
// from the final boss of the level.
import { giftBudgetForLevel, levelConfig, waveSizeFor } from './levels.js';

export const KILL_SHARE = 0.3;

export function expectedKills(level) {
  const cfg = levelConfig(level);
  let total = 1; // the boss
  for (let wave = 1; wave <= cfg.waves; wave += 1) total += waveSizeFor(level, wave);
  return total;
}

export function runReward(level, kills, bossDown) {
  const budget = giftBudgetForLevel(level);
  const fromKills = budget * KILL_SHARE * Math.min(1, Math.max(0, kills) / expectedKills(level));
  const fromBoss = bossDown ? budget * (1 - KILL_SHARE) : 0;
  return Number((fromKills + fromBoss).toFixed(2));
}

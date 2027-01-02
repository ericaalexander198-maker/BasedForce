// Player-facing HUD, result, and hangar copy. Reward math and hangar spend stay elsewhere.
import { CLAIM_OPEN, TEST_MODE } from './campaign.js';

export const CRATE_SCORE = 25;

export function hudCrateLine(giftsTaken, giftTotal) {
  const taken = Math.max(0, Math.floor(Number(giftsTaken) || 0));
  const total = Math.max(0, Math.floor(Number(giftTotal) || 0));
  return `${taken}/${total} crates · +${taken * CRATE_SCORE} score`;
}

export function hudBlustLine(tokens) {
  const amount = Math.max(0, Math.round(Number(tokens) || 0));
  return `${amount} $B · 30% kills, 70% boss`;
}

export function resultSplitNote() {
  return 'Kills pay 30% of this level\'s $BLUST. The final boss pays the other 70%. Crates add score.';
}

export function resultCrateLine(giftsTaken, giftTotal) {
  const taken = Math.max(0, Math.floor(Number(giftsTaken) || 0));
  const total = Math.max(0, Math.floor(Number(giftTotal) || 0));
  return `Crates: ${taken}/${total} · +${taken * CRATE_SCORE} score`;
}

export function hangarBuyReason(pilot, cost, gate, testMode = TEST_MODE) {
  const unlocked = Boolean(testMode) || (Number(pilot?.highestCleared) || 0) >= (Number(gate) || 0);
  if (!unlocked) return `Clear level ${gate}`;
  const wallet = Number(pilot?.chainBalance) || 0;
  const claimable = Number(pilot?.claimableBlust) || 0;
  const price = Number(cost) || 0;
  if (wallet >= price || claimable >= price) return '';
  // Neither balance is enough alone, but claiming would put them together.
  if (CLAIM_OPEN && claimable > 0 && wallet + claimable >= price) return 'Claim first';
  return 'Need more $BLUST';
}

export function hangarBuyLabel(pilot, cost, gate, { owned = false, maxed = false, testMode = TEST_MODE, keepPrice = false } = {}) {
  if (owned) return 'Owned';
  if (maxed) return 'Maxed';
  const priced = `Buy ${Number(cost).toFixed(2)}`;
  const reason = hangarBuyReason(pilot, cost, gate, testMode);
  if (reason) return keepPrice ? `${priced} · ${reason}` : reason;
  return priced;
}

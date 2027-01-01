import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hangarBuyLabel,
  hangarBuyReason,
  hudBlustLine,
  hudCrateLine,
  resultCrateLine,
  resultSplitNote,
} from '../src/play-copy.js';

test('HUD crate line shows score pickups, not $BLUST', () => {
  assert.equal(hudCrateLine(0, 5), '0/5 crates · +0 score');
  assert.equal(hudCrateLine(2, 5), '2/5 crates · +50 score');
  assert.doesNotMatch(hudCrateLine(2, 5), /\$B/);
});

test('HUD $B line explains the 30/70 kill and boss split', () => {
  assert.equal(hudBlustLine(90), '90 $B · 30% kills, 70% boss');
  assert.match(resultSplitNote(), /30%/);
  assert.match(resultSplitNote(), /70%/);
  assert.equal(resultCrateLine(3, 5), 'Crates: 3/5 · +75 score');
});

test('hangar buy buttons say why they are disabled', () => {
  const broke = { chainBalance: 0, claimableBlust: 0, highestCleared: 0 };
  const claimShort = { chainBalance: 10, claimableBlust: 40, highestCleared: 0 };
  const claimCovers = { chainBalance: 10, claimableBlust: 220, highestCleared: 0 };
  const funded = { chainBalance: 300, claimableBlust: 0, highestCleared: 0 };
  assert.equal(hangarBuyReason(broke, 225, 0), 'Need wallet $BLUST');
  assert.equal(hangarBuyLabel(broke, 225, 0), 'Need wallet $BLUST');
  assert.equal(hangarBuyReason(claimShort, 225, 0), 'Need wallet $BLUST');
  assert.equal(hangarBuyLabel(claimShort, 225, 0), 'Need wallet $BLUST');
  assert.equal(hangarBuyReason(claimCovers, 225, 0), 'Claim first');
  assert.equal(hangarBuyLabel(claimCovers, 225, 0), 'Claim first');
  assert.equal(hangarBuyReason({ chainBalance: 0, claimableBlust: 225, highestCleared: 0 }, 225, 0), 'Claim first');
  assert.equal(hangarBuyReason({ chainBalance: 0, claimableBlust: 224.99, highestCleared: 0 }, 225, 0), 'Need wallet $BLUST');
  assert.equal(hangarBuyReason(funded, 225, 0), '');
  assert.equal(hangarBuyLabel(funded, 225, 0), 'Buy 225.00');
  assert.equal(hangarBuyLabel(funded, 225, 0, { owned: true }), 'Owned');
  assert.equal(hangarBuyLabel(funded, 225, 0, { maxed: true }), 'Maxed');
  assert.equal(hangarBuyReason({ ...funded, highestCleared: 2 }, 225, 8, false), 'Clear level 8');
});

test('disabled hangar skin buttons keep the price next to the reason', () => {
  const broke = { chainBalance: 0, claimableBlust: 0, highestCleared: 0 };
  const claimShort = { chainBalance: 10, claimableBlust: 40, highestCleared: 0 };
  const claimCovers = { chainBalance: 25, claimableBlust: 200, highestCleared: 0 };
  assert.equal(hangarBuyLabel(broke, 225, 0, { keepPrice: true }), 'Buy 225.00 · Need wallet $BLUST');
  assert.equal(hangarBuyLabel(claimShort, 225, 0, { keepPrice: true }), 'Buy 225.00 · Need wallet $BLUST');
  assert.equal(hangarBuyLabel(claimCovers, 225, 0, { keepPrice: true }), 'Buy 225.00 · Claim first');
  assert.equal(hangarBuyLabel(broke, 200, 0), 'Need wallet $BLUST');
  assert.equal(hangarBuyLabel(claimCovers, 200, 0), 'Claim first');
});

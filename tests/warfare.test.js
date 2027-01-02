import test from 'node:test';
import assert from 'node:assert/strict';
import { fireEmp, resetWarfare, threatsForLevel, updateWarfare } from '../src/warfare.js';

function fakeGame(extra = {}) {
  const game = {
    playing: true, level: 6, unit: 1, w: 700, eBullets: [{}], eMissiles: [{}], blasts: [],
    hooks: { onSfx() {}, onHud() {}, onWave() {} }, hud: () => ({}), ...extra,
  };
  resetWarfare(game);
  game.threatTimer = 99;
  return game;
}

test('new threats join one level at a time', () => {
  assert.equal(threatsForLevel(1).length, 0);
  assert.deepEqual(threatsForLevel(3).map((t) => t.type), ['kamikaze', 'stealth']);
  assert.equal(threatsForLevel(5).length, 4);
});

test('EMP clears incoming fire, drops small drones and needs to recharge', () => {
  const drone = { type: 'kamikaze', r: 15, hp: 5 };
  const game = fakeGame({ enemies: [drone] });
  assert.equal(fireEmp(game), false);
  game.empCooldown = 0;
  assert.equal(fireEmp(game), true);
  assert.deepEqual([game.eBullets.length, game.eMissiles.length, drone.hp], [0, 0, 0]);
  assert.equal(fireEmp(game), false);
});

test('a shield drone covers only enemies near it', () => {
  const enemy = (type, x) => ({ type, x, y: 100, r: 18, hp: 5 });
  const game = fakeGame({ enemies: [enemy('shieldbot', 100), enemy('dart', 150), enemy('dart', 600)] });
  updateWarfare(game, 0.016);
  assert.deepEqual(game.enemies.map((e) => e.shielded), [false, true, false]);
});

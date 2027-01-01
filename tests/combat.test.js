import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENEMY_LIFE,
  MAX_DT,
  PLAYER_FIRE_INTERVAL,
  PLAYER_SHOT,
  SQUAD_MIN_AIR,
  approach,
  bossHp,
  enemyBodyBase,
  enemyHp,
} from '../src/combat-config.js';
import { fireStats, loadoutStats, samStats, starterDps } from '../src/stats.js';
import { levelConfig, waveSizeFor, formationSlots } from '../src/levels.js';

test('starter forward shot still deals 2 damage at 6.25 volleys per second', () => {
  const shot = fireStats('forward', 0, 0, 'scout');
  assert.equal(shot.perHit, 2);
  assert.equal(Number(shot.rate.toFixed(2)), 6.25);
  assert.equal(shot.dps, 12.5);
  assert.equal(PLAYER_FIRE_INTERVAL.forward, 0.16);
  assert.equal(PLAYER_SHOT.forward, 520);
});

test('starter loadout DPS includes both SAM drones', () => {
  const sam = samStats(0);
  const loadout = loadoutStats({ abilities: {} }, 'forward', 'scout');
  assert.equal(Number(sam.dps.toFixed(3)), 1.935);
  assert.equal(Number(loadout.dps.toFixed(3)), Number((12.5 + sam.dps).toFixed(3)));
  assert.equal(Number(starterDps().toFixed(3)), Number(loadout.dps.toFixed(3)));
});

test('enemy body HP bands match the art radius rules', () => {
  assert.equal(enemyBodyBase(16, 'skitter'), 6);
  assert.equal(enemyBodyBase(20, 'prism'), 12);
  assert.equal(enemyBodyBase(24, 'bulwark'), 18);
  assert.equal(enemyBodyBase(24, 'commander'), 12);
});

test('level 1 small enemy HP stays on the post-nerf curve', () => {
  const cfg = levelConfig(1);
  const hp = enemyHp({
    wave: 1,
    waves: cfg.waves,
    artRadius: 16,
    type: 'skitter',
    enemyHpMul: cfg.enemyHpMul,
  });
  assert.equal(hp, 7);
  assert.equal(ENEMY_LIFE, 0.6);
});

test('enemy HP and wave size climb from level 1 to 100', () => {
  const early = levelConfig(1);
  const late = levelConfig(100);
  const earlyHp = enemyHp({ wave: 1, waves: early.waves, artRadius: 16, type: 'skitter', enemyHpMul: early.enemyHpMul });
  const lateHp = enemyHp({ wave: 1, waves: late.waves, artRadius: 16, type: 'skitter', enemyHpMul: late.enemyHpMul });
  assert.ok(lateHp > earlyHp);
  assert.ok(late.waves > early.waves);
  assert.ok(waveSizeFor(100, 1) >= waveSizeFor(1, 1));
  assert.ok(late.bulletSpeed > early.bulletSpeed);
  assert.ok(late.fireInterval < early.fireInterval);
});

test('boss HP uses starter DPS and the shared ENEMY_LIFE dial', () => {
  const hp = bossHp({ level: 1, bossHpStat: 48, starterDamagePerSecond: starterDps() });
  assert.equal(hp, 186);
  const late = bossHp({ level: 100, bossHpStat: 138, starterDamagePerSecond: starterDps() });
  assert.ok(late > hp);
});

test('squads need a leader and an escort, and never invent extra craft', () => {
  assert.equal(SQUAD_MIN_AIR, 2);
});

test('approach() covers the same distance at 30 FPS and 60 FPS', () => {
  const run = (fps, seconds = 0.5) => {
    let x = 0;
    const dt = 1 / fps;
    const steps = Math.round(seconds * fps);
    for (let i = 0; i < steps; i += 1) x = approach(x, 100, 18, dt);
    return x;
  };
  const a = run(30);
  const b = run(60);
  assert.ok(Math.abs(a - b) < 0.05, `${a} vs ${b}`);
});


test('simulation dt is capped so a hitch cannot skip a full second', () => {
  assert.equal(MAX_DT, 0.033);
});

test('formation slots stay inside the playfield', () => {
  const slots = formationSlots(8, 2, 390, 760, 72);
  assert.equal(slots.length, 8);
  slots.forEach((slot) => {
    assert.ok(slot.x >= 26 && slot.x <= 364);
    assert.ok(slot.y >= 90);
  });
});

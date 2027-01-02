// Modern warfare: drones, stealth jets, missile trucks and shield drones on the enemy side,
// EMP blast and air strike on the player's side.
import { approach, clamp } from './combat-config.js';
import { drawGlow, fighterSprite } from './sprites.js';

export const EMP_FIRST = 8;
export const EMP_WAIT = 20;
export const EMP_STUN = 3;
export const STRIKE_FIRST = 15;
export const STRIKE_WAIT = 30;
export const STRIKE_TIME = 1.4;
const SHIELD_RADIUS = 110;

// Each new threat joins at its own level.
export const THREATS = [
  { type: 'kamikaze', level: 2, banner: 'KAMIKAZE DRONES · SHOOT THEM DOWN' },
  { type: 'stealth', level: 3, banner: 'STEALTH JET · HIT IT WHEN IT SHOWS' },
  { type: 'launcher', level: 4, banner: 'MISSILE TRUCK ON THE ROAD' },
  { type: 'shieldbot', level: 5, banner: 'SHIELD DRONE · DESTROY IT FIRST' },
];
export const isAirThreat = (type) => type === 'kamikaze' || type === 'stealth' || type === 'shieldbot';

export function threatsForLevel(level) {
  return THREATS.filter((threat) => level >= threat.level);
}

export function resetWarfare(game) {
  game.threatTimer = 6;
  game.threatIndex = 0;
  game.threatSeen = new Set();
  game.empCooldown = EMP_FIRST;
  game.empFlash = 0;
  game.strikeCooldown = STRIKE_FIRST;
  game.strikeTime = 0;
  game.strikeHit = false;
}

function spawnThreat(game, type, x, y) {
  game.spawnEnemy(type, x, y);
  const unit = game.enemies[game.enemies.length - 1];
  unit.patrol = true; // like other patrols it never holds up a wave
  unit.y = y;
  unit.x = x;
  unit.fire = 1.5 + Math.random();
  return unit;
}

function nextThreat(game) {
  const list = threatsForLevel(game.level);
  if (!list.length) return;
  // A newly unlocked threat comes first, so the player meets it early.
  const threat = list[list.length - 1 - (game.threatIndex % list.length)];
  game.threatIndex += 1;
  if (!game.threatSeen.has(threat.type)) {
    game.threatSeen.add(threat.type);
    game.hooks.onWave(threat.banner);
  }
  const lane = () => 50 + Math.random() * Math.max(40, game.w - 100);
  if (threat.type === 'kamikaze') {
    const count = game.level >= 20 ? 4 : game.level >= 8 ? 3 : 2;
    const x = lane();
    for (let i = 0; i < count; i += 1) spawnThreat(game, 'kamikaze', clamp(x + (i - (count - 1) / 2) * 46, 30, game.w - 30), -30 - i * 26);
  } else if (threat.type === 'launcher') {
    game.spawnPatrol('launcher');
  } else {
    spawnThreat(game, threat.type, lane(), -40);
  }
}

// Moves and fires one of the new air threats.
export function updateAirThreat(game, enemy, dt) {
  const player = game.player;
  const speed = game.diff.speed;
  const top = game.hudSafeTop() + 70;
  if (enemy.type === 'kamikaze') {
    enemy.y += (enemy.y < top ? 150 : 175) * speed * dt;
    // Steers after the player until it is close, so a late dodge works.
    if (enemy.y < player.y - 90) enemy.x = approach(enemy.x, player.x, 1.1, dt);
    if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < game.enemyHitR(enemy) + player.r) {
      enemy.hp = 0;
      enemy.escaped = true; // it blew itself up: no kill reward
      game.destroyFx(enemy);
      game.hitPlayer();
    }
  } else if (enemy.type === 'stealth') {
    enemy.cloaked = (enemy.age % 4) > 2.2;
    enemy.y = Math.min(top + 60, enemy.y + 90 * speed * dt);
    enemy.x = clamp(enemy.x + Math.sin(enemy.age * 1.1) * 90 * dt, 30, game.w - 30);
    enemy.fire -= dt;
    if (!enemy.cloaked && enemy.fire <= 0 && enemy.y > 30) {
      enemy.fire = Math.max(1.1, game.cfg.fireInterval * game.diff.fire * 1.6);
      const shot = game.aimShot(enemy, game.cfg.bulletSpeed * speed * 0.8);
      game.pushEnemyShot(enemy, shot.vx, shot.vy, true);
    }
    if (enemy.age > 14) enemy.y -= 260 * dt; // leaves the fight
  } else {
    enemy.y = Math.min(top + 30, enemy.y + 70 * speed * dt);
    enemy.x = clamp(enemy.x + Math.cos(enemy.age * 0.8) * 55 * dt, 40, game.w - 40);
    if (enemy.age > 16) enemy.y -= 260 * dt;
  }
  if (enemy.y > game.h + 30 || (enemy.age > 10 && enemy.y < -50)) {
    enemy.hp = 0;
    enemy.escaped = true;
  }
}

export function launcherFire(game, enemy) {
  game.hooks.onSfx('shoot', 'vanguard');
  if (game.eMissiles.length >= game.cfg.missileCap + 1) return;
  game.shotStats.total += 1;
  game.eMissiles.push({ x: enemy.x, y: enemy.y - 8, vx: 0, vy: -140, speed: 165, turn: 1.5, life: 3.6, color: '#ff4d2e', trail: [] });
}

export function shieldRadius(game) {
  return SHIELD_RADIUS * game.unit;
}

export function updateWarfare(game, dt) {
  game.empCooldown = Math.max(0, game.empCooldown - dt);
  game.empFlash = Math.max(0, game.empFlash - dt);
  game.strikeCooldown = Math.max(0, game.strikeCooldown - dt);
  if (game.strikeTime > 0) {
    game.strikeTime = Math.max(0, game.strikeTime - dt);
    if (!game.strikeHit && game.strikeTime < STRIKE_TIME - 0.5) strikeLands(game);
  }
  game.threatTimer -= dt;
  if (game.threatTimer <= 0 && !game.bossSpawned && !game.pace?.skipGround) {
    game.threatTimer = Math.max(5, 9 - game.level * 0.05);
    nextThreat(game);
  }
  const bots = game.enemies.filter((enemy) => enemy.type === 'shieldbot' && enemy.hp > 0 && !(enemy.stun > 0));
  const radius = shieldRadius(game);
  game.enemies.forEach((enemy) => {
    enemy.shielded = enemy.type !== 'shieldbot' && enemy.r <= 30
      && bots.some((bot) => Math.hypot(bot.x - enemy.x, bot.y - enemy.y) < radius);
  });
}

// Wipes incoming fire and freezes every enemy for a moment.
export function fireEmp(game) {
  if (!game.playing || game.paused || game.ended || game.empCooldown > 0) return false;
  game.empCooldown = EMP_WAIT;
  game.empFlash = 0.6;
  game.eBullets = [];
  game.eMissiles = [];
  game.enemies.forEach((enemy) => {
    const boss = enemy.r > 30;
    enemy.stun = boss ? EMP_STUN / 2 : EMP_STUN;
    enemy.cloaked = false;
    if (enemy.type === 'kamikaze') enemy.hp = 0; // small drones fry
  });
  game.hooks.onSfx('shield');
  game.hooks.onHud(game.hud());
  return true;
}

export function callAirStrike(game) {
  if (!game.playing || game.paused || game.ended || game.strikeCooldown > 0) return false;
  game.strikeCooldown = STRIKE_WAIT;
  game.strikeTime = STRIKE_TIME;
  game.strikeHit = false;
  game.hooks.onWave('AIR STRIKE INCOMING');
  game.hooks.onSfx('gift');
  game.hooks.onHud(game.hud());
  return true;
}

function strikeLands(game) {
  game.strikeHit = true;
  for (let i = 0; i < 12; i += 1) {
    game.blasts.push({
      delay: i * 0.05,
      x: game.w * (0.12 + 0.38 * (i % 3)) + (Math.random() - 0.5) * 50,
      y: game.h * (0.66 - 0.17 * Math.floor(i / 3)),
      size: 1.6,
    });
  }
  game.enemies.forEach((enemy) => {
    if (enemy.y < 0) return;
    enemy.cloaked = false;
    // Bosses only lose a small slice; damageEnemy also caps it.
    game.damageEnemy(enemy, enemy.r > 30 ? enemy.maxHp * 0.07 : enemy.maxHp * 0.75, enemy.x, enemy.y);
  });
}

// Drawn over the battlefield: shields, stun sparks, the EMP ring and the strike jets.
export function drawWarfare(game, ctx) {
  const time = game.levelTime || 0;
  game.enemies.forEach((enemy) => {
    if (enemy.hp <= 0) return;
    if (enemy.type === 'shieldbot' && !(enemy.stun > 0)) {
      ctx.strokeStyle = 'rgba(90, 220, 255, 0.5)';
      ctx.fillStyle = 'rgba(90, 220, 255, 0.07)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, shieldRadius(game) + Math.sin(time * 5) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (enemy.stun > 0) drawGlow(ctx, '#7af0ff', enemy.x + Math.sin(time * 31 + enemy.phase) * 10, enemy.y + Math.cos(time * 27) * 8, 9, 0.9);
  });
  const player = game.player;
  if (player && game.empFlash > 0) {
    const grown = 1 - game.empFlash / 0.6;
    ctx.strokeStyle = `rgba(122, 240, 255, ${1 - grown})`;
    ctx.lineWidth = 10 * (1 - grown) + 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 30 + grown * Math.max(game.w, game.h), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (game.strikeTime > 0) {
    const done = 1 - game.strikeTime / STRIKE_TIME;
    [0.18, 0.5, 0.82].forEach((lane, i) => {
      const y = game.h + 60 + (i === 1 ? 0 : 60) - done * (game.h + 260);
      drawGlow(ctx, '#ffb15a', game.w * lane, y + 20, 20, 0.9);
      fighterSprite(ctx, 'vanguard', game.w * lane, y, game.fighterScale() * 0.75);
    });
  }
}

// The two spinning rotors of a small drone, drawn live.
export function drawDroneRotors(ctx, enemy, time) {
  const scale = enemy.scale || 1.28;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = 'rgba(225, 240, 245, 0.75)';
  ctx.lineWidth = 1.4;
  [[-10, -8], [10, -8], [-10, 8], [10, 8]].forEach(([x, y]) => {
    const a = time * 30 + x + y;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * 7, y - Math.sin(a) * 7);
    ctx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
    ctx.stroke();
  });
  ctx.restore();
}

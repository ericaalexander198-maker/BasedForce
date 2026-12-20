import { drawBullet, drawEnemy, drawFighter, drawGift, drawPowerup, ENEMY_ART } from './art.js';
import { bossForLevel, DIFFICULTY, enemyPoolForLevel, formationSlots, levelConfig, splitGiftBudget } from './levels.js';
import { skinById } from './save.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function randomGiftTimes(count, waves) {
  const start = 6;
  const end = 24 + waves * 7;
  const times = [];
  let guard = 0;
  while (times.length < count && guard < 80) {
    guard += 1;
    const t = start + Math.random() * (end - start);
    if (times.every((other) => Math.abs(other - t) >= 3.2)) times.push(t);
  }
  while (times.length < count) times.push(start + (times.length + 1) * ((end - start) / (count + 1)));
  return times.sort((a, b) => a - b);
}

export class Game {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.playing = false;
    this.paused = false;
    this.pointer = { active: false, x: 0, y: 0 };
    this.keys = new Set();
    this.stars = [];
    this.particles = [];
    this.floaters = [];
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.gifts = [];
    this.powerups = [];
    this.hazards = [];
    this.last = performance.now();
    this.fps = 60;
    this.frames = 0;
    this.fpsClock = 0;
    this.settings = { graphics: 'medium', difficulty: 'standard', shake: true, showFps: false };

    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    canvas.addEventListener('pointermove', (e) => this.onPointer(e));
    canvas.addEventListener('pointerup', () => { this.pointer.active = false; });
    canvas.addEventListener('pointercancel', () => { this.pointer.active = false; });
    window.addEventListener('keydown', (e) => this.keys.add(e.key.toLowerCase()));
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.seedStars();
    requestAnimationFrame((t) => this.loop(t));
  }

  setSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    this.seedStars();
    this.resize();
  }

  resize() {
    const dprCap = this.settings.graphics === 'low' ? 1 : this.settings.graphics === 'high' ? 2 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    this.unit = Math.max(0.78, Math.min(1.2, Math.min(w / 390, h / 760)));
  }

  seedStars() {
    const count = this.settings.graphics === 'low' ? 36 : this.settings.graphics === 'high' ? 110 : 70;
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.6 + Math.random() * 1.6,
      v: 18 + Math.random() * 40,
    }));
  }

  onPointer(event) {
    if (!this.playing || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = event.clientX - rect.left;
    this.pointer.y = event.clientY - rect.top;
    this.pointer.active = true;
  }

  startLevel(level, save) {
    this.save = save;
    this.cfg = levelConfig(level);
    this.diff = DIFFICULTY[save.settings?.difficulty] || DIFFICULTY.standard;
    this.level = this.cfg.level;
    this.waveIndex = 0;
    this.waveTimer = 1.1;
    this.spawning = false;
    this.spawnQueue = [];
    this.kills = 0;
    this.collected = 0;
    const giftCount = this.cfg.level < 40 ? 5 : 4;
    const giftValues = splitGiftBudget(this.cfg.giftBudget, giftCount);
    const dropTimes = randomGiftTimes(giftCount, this.cfg.waves);
    this.giftPlan = giftValues.map((value, i) => ({
      value,
      at: dropTimes[i],
      dropped: false,
    }));
    this.giftTotal = giftCount;
    this.giftsTaken = 0;
    this.levelTime = 0;
    this.score = 0;
    this.hazards = [];
    this.hazardTimer = 2.4;
    this.hint = 2.4;
    this.fireCd = 0;
    this.invuln = 1;
    this.ended = false;
    this.bossSpawned = false;
    this.paused = false;
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.gifts = [];
    this.powerups = [];
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    const skin = skinById(save.selectedSkin);
    this.skin = skin;
    this.maxHp = 5 + (save.abilities.hull || 0) + (skin.hull || 0);
    this.hp = this.maxHp;
    this.shield = save.abilities.aegis || 0;
    this.repairs = save.abilities.repair || 0;
    this.player = { x: this.w * 0.5, y: this.h - 86 * this.unit, r: 16 * this.unit };
    this.pointer.x = this.player.x;
    this.pointer.y = this.player.y;
    this.runSpread = save.abilities.spread || 0;
    this.playing = true;
    this.hooks.onHud(this.hud());
    this.hooks.onWave(`LEVEL ${this.level}`);
  }

  hud() {
    return {
      level: this.level,
      wave: this.bossSpawned ? 'Boss' : `Wave ${Math.max(1, this.waveIndex)} / ${this.cfg.waves}`,
      hp: this.hp,
      maxHp: this.maxHp,
      shield: this.shield,
      gifts: this.collected,
      giftsTaken: this.giftsTaken || 0,
      giftTotal: this.giftTotal || 0,
      score: this.score || 0,
      fps: this.fps,
      hint: this.hint > 0,
    };
  }

  stop() {
    this.playing = false;
    this.paused = false;
  }

  togglePause() {
    if (!this.playing) return false;
    this.paused = !this.paused;
    return this.paused;
  }

  beginWave() {
    this.waveIndex += 1;
    if (this.waveIndex > this.cfg.waves) {
      if (!this.bossSpawned) {
        this.bossSpawned = true;
        const type = bossForLevel(this.level);
        this.hooks.onWave(type.toUpperCase());
        this.spawnEnemy(type, this.w * 0.5, -50);
        this.hooks.onHud(this.hud());
      }
      return;
    }
    this.hooks.onWave(`WAVE ${this.waveIndex}`);
    const pool = enemyPoolForLevel(this.level);
    const count = this.cfg.enemiesPerWave + (this.waveIndex % 3);
    this.spawnQueue = formationSlots(count, this.waveIndex, this.w).map((slot, i) => ({
      type: pool[i % pool.length],
      x: slot.x,
      y: slot.y,
      delay: i * this.cfg.spawnGap,
    }));
    this.spawning = true;
    this.hooks.onHud(this.hud());
  }

  hudSafeTop() {
    const hud = document.getElementById('hud');
    if (!hud || hud.classList.contains('hidden')) return 12;
    let bottom = 12;
    hud.querySelectorAll('.hud-bar, .hud-bar > *').forEach((el) => {
      bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    });
    return bottom + 16;
  }

  spawnEnemy(type, x, y) {
    const art = ENEMY_ART[type] || ENEMY_ART.skitter;
    const base = type === 'crown' ? 70 : type === 'queen' ? 58 : type === 'hydra' ? 48 : type === 'overseer' ? 36 : art.r > 22 ? 10 : art.r > 18 ? 6 : 3;
    const hp = Math.round(base * this.cfg.enemyHpMul * this.diff.hp);
    const scale = (art.r > 30 ? 1.15 : 1.28) * this.unit;
    const minY = this.hudSafeTop() + art.r * scale + 6;
    const boss = type === 'overseer' || type === 'hydra' || type === 'queen' || type === 'crown';
    this.enemies.push({
      type,
      x,
      y: Math.max(y, minY),
      r: art.r,
      hp,
      maxHp: hp,
      fire: 0.35 + Math.random() * this.cfg.fireInterval,
      phase: Math.random() * Math.PI * 2,
      holdY: Math.max(minY + 8, boss ? minY + 18 : minY + 24 + Math.random() * 50),
      flash: 0,
      scale,
    });
  }

  burst(x, y, color, n) {
    const cap = this.settings.graphics === 'low' ? 8 : this.settings.graphics === 'high' ? 18 : 12;
    for (let i = 0; i < Math.min(n, cap); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, color });
    }
  }

  enemyFire(enemy) {
    const spd = this.cfg.bulletSpeed * this.diff.speed;
    const dx = this.player.x - enemy.x;
    const dy = this.player.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    const shot = (vx, vy) => this.eBullets.push({ x: enemy.x, y: enemy.y + 8, vx, vy, r: 5 });
    const t = enemy.type;
    if (t === 'skitter' || t === 'dart') shot(0, spd * 0.75);
    else if (t === 'lance' || t === 'sentinel') shot((dx / len) * spd, (dy / len) * spd);
    else if (t === 'weaver' || t === 'howler') {
      shot(-70, spd * 0.8);
      shot(70, spd * 0.8);
    } else if (t === 'spiral' || t === 'prism') {
      shot(Math.cos(enemy.phase) * spd * 0.7, Math.sin(enemy.phase) * spd * 0.45 + spd * 0.45);
      shot(Math.cos(enemy.phase + Math.PI) * spd * 0.7, Math.sin(enemy.phase + Math.PI) * spd * 0.45 + spd * 0.45);
    } else if (t === 'mine') {
      for (let i = 0; i < 6; i += 1) {
        const a = enemy.phase + (i * Math.PI) / 3;
        shot(Math.cos(a) * spd * 0.55, Math.abs(Math.sin(a)) * spd * 0.45 + 80);
      }
    } else if (t === 'bulwark') {
      shot(-80, spd * 0.75);
      shot(0, spd * 0.8);
      shot(80, spd * 0.75);
    } else if (t === 'hexwing') {
      for (let i = 0; i < 5; i += 1) shot((i - 2) * 55, spd * 0.7);
    } else if (t === 'carrier') shot((dx / len) * spd * 0.85, (dy / len) * spd * 0.85);
    else {
      const n = t === 'crown' ? 10 : t === 'queen' ? 8 : 6;
      for (let i = 0; i < n; i += 1) {
        const a = enemy.phase + (i * Math.PI * 2) / n;
        shot(Math.cos(a) * spd * 0.55, Math.abs(Math.sin(a)) * spd * 0.4 + 110);
      }
      shot((dx / len) * spd, (dy / len) * spd);
    }
  }

  dropLoot(enemy) {
    if (Math.random() < 0.16) {
      const kinds = ['shield', 'spread', 'repair', 'bomb', 'rapid'];
      this.powerups.push({ x: enemy.x, y: enemy.y, kind: kinds[(Math.random() * kinds.length) | 0], vy: 64, r: 11 });
    }
  }

  hitPlayer() {
    if (this.invuln > 0 || this.ended) return;
    if (this.shield > 0) {
      this.shield -= 1;
      this.invuln = 0.4;
      this.burst(this.player.x, this.player.y, '#6dffb0', 8);
      this.hooks.onSfx('hit');
      this.hooks.onHud(this.hud());
      return;
    }
    this.hp -= 1;
    this.invuln = 0.7;
    if (this.settings.shake) this.shake = 0.25;
    this.burst(this.player.x, this.player.y, '#ff6b7a', 10);
    this.hooks.onSfx('hurt');
    this.hooks.onHud(this.hud());
    if (this.hp <= 0) {
      if (this.repairs > 0) {
        this.repairs -= 1;
        this.hp = Math.ceil(this.maxHp * 0.5);
        this.invuln = 1.2;
        this.hooks.onHud(this.hud());
        return;
      }
      this.finish(false);
    }
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.playing = false;
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.gifts = [];
    this.powerups = [];
    this.hazards = [];
    this.player = null;
    this.hooks.onSfx(won ? 'win' : 'lose');
    this.hooks.onEnd({
      won,
      level: this.level,
      kills: this.kills,
      gifts: this.collected,
      giftsTaken: this.giftsTaken,
      giftTotal: this.giftTotal,
      score: this.score,
    });
  }

  update(dt) {
    this.stars.forEach((star) => {
      star.y += (star.v * dt) / this.h;
      if (star.y > 1.05) {
        star.y = -0.05;
        star.x = Math.random();
      }
    });
    this.particles.forEach((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
    this.particles = this.particles.filter((p) => p.life > 0);
    this.floaters.forEach((f) => { f.life -= dt; f.y -= 28 * dt; });
    this.floaters = this.floaters.filter((f) => f.life > 0);

    if (!this.playing || this.paused || !this.player) return;

    this.levelTime += dt;
    this.hint = Math.max(0, this.hint - dt);
    this.giftPlan.forEach((gift) => {
      if (!gift.dropped && this.levelTime >= gift.at) {
        gift.dropped = true;
        const safe = this.hudSafeTop() + 28;
        this.gifts.push({
          x: 36 + Math.random() * Math.max(40, this.w - 72),
          y: safe,
          value: gift.value,
          vy: 78,
          r: 12,
        });
      }
    });
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.hazardTimer = Math.max(0.7, 2.2 - this.level * 0.012);
      this.hazards.push({
        x: 24 + Math.random() * Math.max(40, this.w - 48),
        y: this.hudSafeTop() + 18,
        vy: 90 + this.level * 0.8,
        r: 11 * this.unit,
        spin: Math.random() * 6,
      });
    }

    this.invuln = Math.max(0, this.invuln - dt);
    const follow = 8 + (this.save.abilities.afterburn || 0) * 2.2;
    const speed = follow * (this.skin.speed || 1);
    let tx = this.pointer.active ? this.pointer.x : this.player.x;
    let ty = this.pointer.active ? this.pointer.y : this.player.y;
    const key = 260 * dt;
    if (this.keys.has('arrowleft') || this.keys.has('a')) tx -= key * 8;
    if (this.keys.has('arrowright') || this.keys.has('d')) tx += key * 8;
    if (this.keys.has('arrowup') || this.keys.has('w')) ty -= key * 8;
    if (this.keys.has('arrowdown') || this.keys.has('s')) ty += key * 8;
    tx = clamp(tx, 22, this.w - 28);
    ty = clamp(ty, this.h * 0.48, this.h - 42 - 8);
    if (!this.pointer.active) {
      this.pointer.x = tx;
      this.pointer.y = ty;
    }
    this.player.x += (tx - this.player.x) * Math.min(1, dt * speed);
    this.player.y += (ty - this.player.y) * Math.min(1, dt * speed);

    const rapid = (this.save.abilities.rapid || 0) + (this.rapidBoost || 0);
    this.fireCd -= dt;
    if (this.fireCd <= 0) {
      this.fireCd = Math.max(0.07, 0.16 - rapid * 0.018);
      const shots = this.runSpread;
      this.pBullets.push({ x: this.player.x, y: this.player.y - 18, vx: 0, vy: -520 });
      for (let i = 1; i <= shots; i += 1) {
        this.pBullets.push({ x: this.player.x, y: this.player.y - 16, vx: -i * 70, vy: -500 });
        this.pBullets.push({ x: this.player.x, y: this.player.y - 16, vx: i * 70, vy: -500 });
      }
      this.hooks.onSfx('shoot');
    }

    if (this.waveTimer > 0) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.beginWave();
    }
    if (this.spawning) {
      this.spawnQueue.forEach((item) => { item.delay -= dt; });
      this.spawnQueue.filter((item) => item.delay <= 0).forEach((item) => this.spawnEnemy(item.type, item.x, item.y));
      this.spawnQueue = this.spawnQueue.filter((item) => item.delay > 0);
      if (!this.spawnQueue.length) this.spawning = false;
    }

    this.enemies.forEach((enemy) => {
      enemy.phase += dt * 1.6;
      enemy.flash = Math.max(0, enemy.flash - dt);
      const fall = (enemy.r > 30 ? 70 : 110) * this.cfg.enemySpeedMul * this.diff.speed;
      if (enemy.y < enemy.holdY) enemy.y += fall * dt;
      if (enemy.type === 'weaver' || enemy.type === 'skitter' || enemy.type === 'dart') {
        enemy.x += Math.sin(enemy.phase) * 70 * dt;
      }
      if (enemy.r > 30) enemy.x = this.w * 0.5 + Math.sin(enemy.phase * 0.7) * Math.min(120, this.w * 0.28);
      enemy.x = clamp(enemy.x, 20, this.w - 20);
      const floorY = this.hudSafeTop() + enemy.r * (enemy.scale || 1.28) + 4;
      if (enemy.y < floorY) enemy.y = floorY;
      enemy.fire -= dt;
      if (enemy.fire <= 0 && enemy.y > 20) {
        enemy.fire = (this.cfg.fireInterval * this.diff.fire) * (enemy.r > 30 ? 0.55 : 0.9 + Math.random() * 0.35);
        this.enemyFire(enemy);
      }
      if (enemy.y > this.h + 20) {
        enemy.y = this.h + 20;
        if (this.level > 12) this.hitPlayer();
        enemy.hp = 0;
      }
    });

    this.pBullets.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; });
    this.eBullets.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; });

    this.pBullets.forEach((b) => {
      this.enemies.forEach((enemy) => {
        if (enemy.hp <= 0) return;
        if (Math.hypot(b.x - enemy.x, b.y - enemy.y) < enemy.r + 4) {
          enemy.hp -= 1;
          enemy.flash = 0.08;
          b.dead = true;
          this.burst(b.x, b.y, '#9af4ff', 4);
          this.hooks.onSfx('hit');
        }
      });
    });

    this.enemies.filter((e) => e.hp <= 0).forEach((enemy) => {
      this.kills += 1;
      this.score += enemy.r > 30 ? 250 : 40;
      this.hooks.onSfx('explode');
      this.burst(enemy.x, enemy.y, '#ffb15a', 12);
      this.dropLoot(enemy);
    });
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    const magnet = 70 + (this.save.abilities.magnet || 0) * 36;
    const take = (arr, onTake) => {
      arr.forEach((item) => {
        item.y += item.vy * dt;
        const dx = this.player.x - item.x;
        const dy = this.player.y - item.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < magnet) {
          item.x += (dx / dist) * 160 * dt;
          item.y += (dy / dist) * 160 * dt;
        }
        if (dist < item.r + 16) {
          item.dead = true;
          onTake(item);
        }
        if (item.y > this.h + 20) item.dead = true;
      });
    };
    take(this.gifts, (gift) => {
      this.collected = Number((this.collected + gift.value).toFixed(2));
      this.giftsTaken += 1;
      this.score += 25;
      this.burst(gift.x, gift.y, '#ffd36a', 10);
      const side = this.player.x > this.w * 0.55 ? -78 : 78;
      this.floaters.push({
        x: clamp(this.player.x + side, 70, this.w - 70),
        y: Math.max(this.hudSafeTop() + 24, this.player.y - 86),
        text: `+${gift.value.toFixed(2)} test tokens`,
        life: 0.95,
      });
      this.hooks.onSfx('gift');
      this.hooks.onHud(this.hud());
    });
    take(this.powerups, (p) => {
      if (p.kind === 'shield') this.shield += 1;
      if (p.kind === 'spread') this.runSpread = Math.min(4, this.runSpread + 1);
      if (p.kind === 'repair') this.hp = Math.min(this.maxHp, this.hp + 1);
      if (p.kind === 'rapid') this.rapidBoost = 2;
      if (p.kind === 'bomb') {
        this.enemies.forEach((enemy) => { enemy.hp -= 4; });
        this.eBullets = [];
      }
      this.burst(p.x, p.y, '#3de0ff', 10);
      this.floaters.push({
        x: clamp(this.player.x + (this.player.x > this.w * 0.55 ? -70 : 70), 56, this.w - 56),
        y: Math.max(this.hudSafeTop() + 24, this.player.y - 78),
        text: p.kind,
        life: 0.75,
      });
      this.hooks.onSfx('gift');
      this.hooks.onHud(this.hud());
    });
    this.gifts = this.gifts.filter((g) => !g.dead);
    this.powerups = this.powerups.filter((g) => !g.dead);

    this.eBullets.forEach((b) => {
      if (!this.player || this.ended) return;
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < 16) {
        b.dead = true;
        this.hitPlayer();
      }
    });
    this.enemies.forEach((enemy) => {
      if (!this.player || this.ended) return;
      if (Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < enemy.r + 12) this.hitPlayer();
    });
    this.hazards.forEach((rock) => {
      if (!this.player || this.ended) return;
      rock.y += rock.vy * dt;
      rock.spin += dt * 3;
      if (Math.hypot(rock.x - this.player.x, rock.y - this.player.y) < rock.r + this.player.r) {
        rock.dead = true;
        this.hitPlayer();
      }
      if (rock.y > this.h + 20) rock.dead = true;
    });
    this.hazards = this.hazards.filter((rock) => !rock.dead);

    this.pBullets = this.pBullets.filter((b) => !b.dead && b.y > -20 && b.x > -20 && b.x < this.w + 20);
    this.eBullets = this.eBullets.filter((b) => !b.dead && b.y < this.h + 20 && b.y > -30 && b.x > -30 && b.x < this.w + 30);

    if (!this.ended && !this.spawning && this.waveIndex > 0 && this.enemies.length === 0 && this.waveTimer <= 0) {
      if (this.bossSpawned) {
        const waiting = this.giftPlan.some((gift) => !gift.dropped) || this.gifts.length > 0;
        if (!waiting) this.finish(true);
      } else {
        this.waveTimer = 0.9;
      }
    }
  }

  draw() {
    const ctx = this.ctx;
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    ctx.setTransform(this.canvas.width / this.w, 0, 0, this.canvas.height / this.h, shakeX, shakeY);
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, '#1a1450');
    g.addColorStop(0.45, '#10244a');
    g.addColorStop(1, '#071426');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.fillStyle = '#7b5cff';
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.arc(this.w * 0.2, this.h * 0.18, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2ec8c0';
    ctx.beginPath();
    ctx.arc(this.w * 0.82, this.h * 0.12, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#d7ecff';
    this.stars.forEach((star) => {
      ctx.globalAlpha = 0.45 + star.s * 0.2;
      ctx.fillRect(star.x * this.w, star.y * this.h, star.s, star.s);
    });
    ctx.globalAlpha = 1;

    (this.hazards || []).forEach((rock) => {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.spin);
      ctx.fillStyle = '#8d97a8';
      ctx.beginPath();
      ctx.moveTo(0, -rock.r);
      ctx.lineTo(rock.r * 0.8, -rock.r * 0.2);
      ctx.lineTo(rock.r * 0.5, rock.r);
      ctx.lineTo(-rock.r * 0.7, rock.r * 0.6);
      ctx.lineTo(-rock.r, -rock.r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    this.gifts.forEach((gift) => drawGift(ctx, gift.x, gift.y));
    this.powerups.forEach((p) => drawPowerup(ctx, p.kind, p.x, p.y));
    this.enemies.forEach((enemy) => drawEnemy(ctx, enemy.type, enemy.x, enemy.y, enemy.scale || 1.28, enemy.flash > 0));
    this.pBullets.forEach((b) => drawBullet(ctx, b.x, b.y, '#b8ffff', false));
    this.eBullets.forEach((b) => drawBullet(ctx, b.x, b.y, '#ff7a45', true));
    if (this.player && this.playing) {
      const blink = this.invuln > 0 && Math.floor(this.invuln * 16) % 2 === 0;
      if (!blink) drawFighter(ctx, this.save.selectedSkin, this.player.x, this.player.y, 1.2 * this.unit);
      if (this.shield > 0) {
        ctx.strokeStyle = 'rgba(109,255,176,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    this.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    });
    ctx.globalAlpha = 1;
    ctx.font = '800 18px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#041018';
    this.floaters.forEach((f) => {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = '#ffe7a0';
      ctx.fillText(f.text, f.x, f.y);
    });
    ctx.globalAlpha = 1;
    if (this.paused) {
      ctx.fillStyle = 'rgba(4,8,18,0.45)';
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.fillStyle = '#ffe7a0';
      ctx.font = '700 28px Segoe UI, sans-serif';
      ctx.fillText('Paused', this.w / 2, this.h / 2);
    }
  }

  loop(now) {
    const raw = Math.max(0.001, (now - this.last) / 1000);
    const dt = Math.min(0.033, raw);
    this.last = now;
    this.frames += 1;
    this.fpsClock += raw;
    if (this.fpsClock >= 0.5) {
      this.fps = Math.round(this.frames / this.fpsClock);
      this.frames = 0;
      this.fpsClock = 0;
      if (this.playing) this.hooks.onHud(this.hud());
    }
    if (this.shake > 0) this.shake -= dt;
    this.update(dt);
    this.draw();
    requestAnimationFrame((t) => this.loop(t));
  }
}

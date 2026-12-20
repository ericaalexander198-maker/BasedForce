import * as THREE from 'three';
import { Effects } from './effects.js';
import { createBullet, createEnemy, createFighter, createGift, createPowerup, enemySpec, pulseFlames } from './ships.js';
import { enemyPoolForLevel, formationSlots, levelConfig, splitGiftBudget } from './levels.js';

const BOUNDS = { x: 6.4, zMin: -0.4, zMax: 5.6 };

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function makeGlowTexture(inner, outer) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  glow.addColorStop(0, inner);
  glow.addColorStop(0.4, inner);
  glow.addColorStop(1, outer);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function makeStarTexture() {
  return makeGlowTexture('rgba(255,255,255,1)', 'rgba(190,230,255,0)');
}

export class Game {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x071428, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a1a33, 0.012);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
    this.camera.position.set(0, 15.2, 12.8);
    this.camera.lookAt(0, 0, 0.1);
    this.bounds = { ...BOUNDS };

    this.scene.add(new THREE.HemisphereLight(0xb9dcff, 0x243044, 0.85));
    const key = new THREE.DirectionalLight(0xfff4e0, 1.7);
    key.position.set(8, 18, 6);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x6ad0ff, 0.85);
    rim.position.set(-10, 8, -8);
    this.scene.add(rim);
    const fill = new THREE.PointLight(0x3de0ff, 10, 32);
    fill.position.set(0, 7, 5);
    this.scene.add(fill);

    this.clock = new THREE.Clock();
    this.playing = false;
    this.pointer = { active: false, x: 0, z: 4.6 };
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.ndc = new THREE.Vector2();
    this.tmp = new THREE.Vector3();

    this.player = null;
    this.enemies = [];
    this.pBullets = [];
    this.eBullets = [];
    this.gifts = [];
    this.powerups = [];
    this.shake = 0;
    this.fx = new Effects(this.scene);

    this._onResize = () => this.resize();
    this._onPointer = (e) => this.onPointer(e);
    window.addEventListener('resize', this._onResize);
    canvas.addEventListener('pointerdown', this._onPointer);
    canvas.addEventListener('pointermove', this._onPointer);
    canvas.addEventListener('pointerup', this._onPointer);
    canvas.addEventListener('pointercancel', this._onPointer);
    this.keys = new Set();
    window.addEventListener('keydown', (e) => this.keys.add(e.key.toLowerCase()));
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));

    this.buildBackdrop();
    this.resize();
    this.loop();
  }

  buildBackdrop() {
    const starGeo = new THREE.BufferGeometry();
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 1] = 2 + Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const starTex = makeStarTexture();
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xe8f4ff,
      size: 0.42,
      map: starTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.scene.add(this.stars);

    const nebulaTex = makeGlowTexture('rgba(180,140,255,0.95)', 'rgba(80,40,160,0)');
    const nebulaColors = [0x8a5cff, 0x3d7dff, 0x2ec8c0, 0xd45cff];
    this.nebulae = nebulaColors.map((color, i) => {
      const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
        map: nebulaTex,
        color,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }));
      cloud.scale.set(18 + i * 2, 11 + i, 1);
      cloud.position.set((i - 1.5) * 6.5, 4.2 + (i % 2) * 0.6, -13 - i * 0.4);
      cloud.material.opacity = 0.5;
      this.scene.add(cloud);
      return cloud;
    });

    this.planet = new THREE.Mesh(
      new THREE.SphereGeometry(3.1, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0x6aa7d8 }),
    );
    this.planet.position.set(-5.8, 2.6, -10.2);
    this.scene.add(this.planet);
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(3.45, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xb7e6ff, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    atmosphere.position.copy(this.planet.position);
    this.scene.add(atmosphere);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.12, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xd7ecff, transparent: true, opacity: 0.6 }),
    );
    band.position.copy(this.planet.position);
    band.rotation.x = 1.15;
    this.scene.add(band);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xe4ebf4 }),
    );
    moon.position.set(6.2, 3.1, -10.6);
    this.scene.add(moon);

    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 90),
      new THREE.MeshStandardMaterial({
        color: 0x14324c,
        metalness: 0.28,
        roughness: 0.5,
        transparent: true,
        opacity: 0.38,
      }),
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = -0.62;
    this.scene.add(deck);
    this.deck = deck;

    [-7.4, 7.4].forEach((x) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.04, 36),
        new THREE.MeshStandardMaterial({ color: 0x3de0ff, emissive: 0x3de0ff, emissiveIntensity: 0.55 }),
      );
      rail.position.set(x, -0.5, 0);
      this.scene.add(rail);
    });
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    if (aspect < 0.85) {
      this.camera.fov = 64;
      this.camera.position.set(0, 18.8, 14.2);
      this.bounds = { x: 3.5, zMin: -0.2, zMax: 5.2 };
    } else {
      this.camera.fov = 50;
      this.camera.position.set(0, 15.2, 12.8);
      this.bounds = { ...BOUNDS };
    }
    this.camera.lookAt(0, 0, 0.1);
    this.camera.updateProjectionMatrix();
  }

  onPointer(event) {
    if (!this.playing) return;
    if (event.type === 'pointerup' || event.type === 'pointercancel') {
      this.pointer.active = false;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.plane, this.tmp)) {
      this.pointer.x = clamp(this.tmp.x, -this.bounds.x, this.bounds.x);
      this.pointer.z = clamp(this.tmp.z + 1.1, this.bounds.zMin, this.bounds.zMax);
      this.pointer.active = true;
    }
  }

  startLevel(level, save) {
    this.clearActors();
    this.cfg = levelConfig(level);
    this.save = save;
    this.level = this.cfg.level;
    this.waveIndex = 0;
    this.waveTimer = 1.6;
    this.spawning = false;
    this.spawnQueue = [];
    this.kills = 0;
    this.collected = 0;
    this.giftQueue = splitGiftBudget(this.cfg.giftBudget, 4 + Math.floor(this.cfg.level / 20));
    this.fireCd = 0;
    this.invuln = 1.2;
    this.ended = false;
    this.bossSpawned = false;

    const hull = 5 + (save.abilities.hull || 0);
    this.maxHp = hull;
    this.hp = hull;
    this.shield = save.abilities.aegis || 0;
    this.player = createFighter(save.selectedSkin);
    this.player.scale.multiplyScalar(1.42);
    this.player.position.set(0, 0.4, 4.6);
    this.pointer.x = 0;
    this.pointer.z = 4.6;
    this.scene.add(this.player);
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x6dffb0, transparent: true, opacity: 0.22 }),
    );
    this.player.add(this.shieldMesh);
    this.shieldMesh.visible = this.shield > 0;

    this.playing = true;
    this.hooks.onHud(this.hudState('Ready'));
    this.hooks.onWave(`LEVEL ${this.level}`);
  }

  hudState(waveLabel) {
    return {
      level: this.level,
      wave: waveLabel,
      hp: this.hp,
      maxHp: this.maxHp,
      shield: this.shield,
      gifts: this.collected,
    };
  }

  clearActors() {
    const dump = (arr) => {
      arr.forEach((o) => this.scene.remove(o.mesh || o));
      arr.length = 0;
    };
    dump(this.enemies);
    dump(this.pBullets);
    dump(this.eBullets);
    dump(this.gifts);
    dump(this.powerups);
    this.fx.clear();
    if (this.player) {
      this.scene.remove(this.player);
      this.player = null;
    }
  }

  stop() {
    this.playing = false;
    this.clearActors();
  }

  beginWave() {
    this.waveIndex += 1;
    const last = this.waveIndex > this.cfg.waves;
    if (last && !this.bossSpawned) {
      this.bossSpawned = true;
      this.hooks.onWave('OVERSEER');
      this.spawnEnemy('overseer', 0, -14);
      this.hooks.onHud(this.hudState('Boss'));
      return;
    }
    if (last && this.bossSpawned) return;
    this.hooks.onWave(`WAVE ${this.waveIndex}`);
    const pool = enemyPoolForLevel(this.level);
    const count = this.cfg.enemiesPerWave + (this.waveIndex % 3);
    const slots = formationSlots(count, this.waveIndex);
    this.spawnQueue = slots.map((slot, i) => ({
      type: pool[i % pool.length],
      x: slot.x,
      z: slot.z,
      delay: i * this.cfg.spawnGap,
    }));
    this.spawning = true;
    this.hooks.onHud(this.hudState(`Wave ${this.waveIndex} / ${this.cfg.waves}`));
  }

  spawnEnemy(type, x, z) {
    const mesh = createEnemy(type);
    const spec = enemySpec(type);
    const hp = Math.round(spec.hp * this.cfg.enemyHpMul * (type === 'overseer' ? 1.4 : 1));
    mesh.scale.setScalar(type === 'overseer' ? 1.7 : 1.9);
    mesh.position.set(x, 0.45, z);
    this.scene.add(mesh);
    this.enemies.push({
      mesh,
      type,
      hp,
      maxHp: hp,
      radius: mesh.userData.radius * mesh.scale.x,
      fire: 0.4 + Math.random() * this.cfg.fireInterval,
      phase: Math.random() * Math.PI * 2,
      holdZ: type === 'overseer' ? -5.6 : -2.6 - Math.random() * 1.6,
      baseScale: type === 'overseer' ? 1.7 : 1.9,
    });
  }

  spawnPlayerShot(x, z, vx = 0) {
    const mesh = createBullet(0xb8ffff, 0.15);
    mesh.position.set(x, 0.3, z);
    mesh.rotation.y = Math.atan2(vx, -18);
    this.scene.add(mesh);
    this.pBullets.push({ mesh, vx, vz: -18, radius: 0.12 });
  }

  spawnEnemyShot(x, z, vx, vz, radius = 0.15) {
    const mesh = createBullet(0xff6b4a, radius);
    mesh.position.set(x, 0.3, z);
    mesh.rotation.y = Math.atan2(vx, vz);
    this.scene.add(mesh);
    this.eBullets.push({ mesh, vx, vz, radius: radius + 0.04 });
  }

  enemyFire(enemy) {
    const { x, z } = enemy.mesh.position;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const dx = px - x;
    const dz = pz - z;
    const len = Math.hypot(dx, dz) || 1;
    const spd = this.cfg.bulletSpeed;
    const t = enemy.type;
    if (t === 'skitter') {
      this.spawnEnemyShot(x, z, 0, spd * 0.7);
    } else if (t === 'lance') {
      this.spawnEnemyShot(x, z, (dx / len) * spd, (dz / len) * spd);
    } else if (t === 'weaver') {
      this.spawnEnemyShot(x - 0.25, z, -1.2, spd * 0.85);
      this.spawnEnemyShot(x + 0.25, z, 1.2, spd * 0.85);
    } else if (t === 'spiral') {
      const a = enemy.phase;
      this.spawnEnemyShot(x, z, Math.cos(a) * spd * 0.7, Math.sin(a) * spd * 0.7 + 2);
      this.spawnEnemyShot(x, z, Math.cos(a + Math.PI) * spd * 0.7, Math.sin(a + Math.PI) * spd * 0.7 + 2);
    } else if (t === 'bulwark') {
      for (let i = -1; i <= 1; i += 1) this.spawnEnemyShot(x, z, i * 2.2, spd * 0.8);
    } else if (t === 'hexwing') {
      for (let i = 0; i < 6; i += 1) {
        const a = enemy.phase + (i * Math.PI) / 3;
        this.spawnEnemyShot(x, z, Math.cos(a) * spd * 0.65, Math.abs(Math.sin(a)) * spd * 0.55 + 2.2);
      }
    } else if (t === 'carrier') {
      this.spawnEnemyShot(x, z, (dx / len) * spd * 0.8, (dz / len) * spd * 0.8, 0.14);
    } else if (t === 'overseer') {
      const n = 8 + Math.floor(this.level / 20);
      for (let i = 0; i < n; i += 1) {
        const a = enemy.phase + (i * Math.PI * 2) / n;
        this.spawnEnemyShot(x, z, Math.cos(a) * spd * 0.7, Math.sin(a) * spd * 0.55 + 3);
      }
      this.spawnEnemyShot(x, z, (dx / len) * spd, (dz / len) * spd, 0.16);
    }
  }

  dropLoot(enemy) {
    if (this.giftQueue.length) {
      const value = this.giftQueue.shift();
      const mesh = createGift();
      mesh.scale.setScalar(1.25);
      mesh.position.copy(enemy.mesh.position);
      this.scene.add(mesh);
      this.gifts.push({ mesh, value, radius: 0.55, vz: 2.4 });
    } else if (Math.random() < 0.12) {
      const kind = Math.random() < 0.5 ? 'shield' : 'spread';
      const mesh = createPowerup(kind);
      mesh.position.copy(enemy.mesh.position);
      this.scene.add(mesh);
      this.powerups.push({ mesh, kind, radius: 0.34, vz: 2.2 });
    }
  }

  hitPlayer() {
    if (this.invuln > 0 || this.ended) return;
    if (this.shield > 0) {
      this.shield -= 1;
      this.shieldMesh.visible = this.shield > 0;
      this.invuln = 0.45;
      this.fx.hit(this.player.position, 0x6dffb0);
      this.hooks.onSfx('hit');
      this.hooks.onHud(this.hudState(this.currentWaveLabel()));
      return;
    }
    this.hp -= 1;
    this.invuln = 0.7;
    this.shake = 0.35;
    this.fx.hit(this.player.position, 0xff6b7a);
    this.hooks.onSfx('hurt');
    this.hooks.onHud(this.hudState(this.currentWaveLabel()));
    if (this.hp <= 0) this.finish(false);
  }

  currentWaveLabel() {
    if (this.bossSpawned) return 'Boss';
    return `Wave ${Math.max(1, this.waveIndex)} / ${this.cfg.waves}`;
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.playing = false;
    this.clearActors();
    this.hooks.onSfx(won ? 'win' : 'lose');
    this.hooks.onEnd({
      won,
      level: this.level,
      kills: this.kills,
      gifts: this.collected,
      leftoverGifts: this.gifts.reduce((s, g) => s + g.value, 0) + this.giftQueue.reduce((s, v) => s + v, 0),
    });
  }

  update(dt) {
    const t = this.clock.elapsedTime;
    if (this.stars) this.stars.rotation.y += dt * 0.012;
    if (this.planet) this.planet.rotation.y += dt * 0.03;
    this.nebulae.forEach((cloud, i) => {
      cloud.position.x += Math.sin(t * 0.15 + i) * dt * 0.12;
    });

    this.fx.update(dt);
    if (!this.playing || !this.player) return;

    this.invuln = Math.max(0, this.invuln - dt);
    this.player.visible = this.invuln <= 0 || Math.floor(this.invuln * 16) % 2 === 0;
    pulseFlames(this.player, t);

    let targetX = this.pointer.active ? this.pointer.x : this.player.position.x;
    let targetZ = this.pointer.active ? this.pointer.z : this.player.position.z;
    const keySpeed = 9 * dt;
    if (this.keys.has('arrowleft') || this.keys.has('a')) targetX -= keySpeed * 8;
    if (this.keys.has('arrowright') || this.keys.has('d')) targetX += keySpeed * 8;
    if (this.keys.has('arrowup') || this.keys.has('w')) targetZ -= keySpeed * 8;
    if (this.keys.has('arrowdown') || this.keys.has('s')) targetZ += keySpeed * 8;
    targetX = clamp(targetX, -this.bounds.x, this.bounds.x);
    targetZ = clamp(targetZ, this.bounds.zMin, this.bounds.zMax);
    if (!this.pointer.active) {
      this.pointer.x = targetX;
      this.pointer.z = targetZ;
    }
    this.player.position.x += (targetX - this.player.position.x) * Math.min(1, dt * 10);
    this.player.position.z += (targetZ - this.player.position.z) * Math.min(1, dt * 10);
    this.player.rotation.z = clamp((this.player.position.x - targetX) * 0.08, -0.35, 0.35);
    this.player.rotation.x = clamp((targetZ - this.player.position.z) * 0.04, -0.2, 0.2);

    const rapid = this.save.abilities.rapid || 0;
    const spread = this.save.abilities.spread || 0;
    this.fireCd -= dt;
    if (this.fireCd <= 0) {
      this.fireCd = Math.max(0.07, 0.16 - rapid * 0.02);
      const z = this.player.position.z - 0.9;
      const x = this.player.position.x;
      this.spawnPlayerShot(x, z, 0);
      for (let i = 1; i <= spread; i += 1) {
        this.spawnPlayerShot(x, z, -i * 1.6);
        this.spawnPlayerShot(x, z, i * 1.6);
      }
      this.hooks.onSfx('shoot');
    }

    if (this.waveTimer > 0) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.beginWave();
    }
    if (this.spawning) {
      this.spawnQueue.forEach((item) => { item.delay -= dt; });
      const ready = this.spawnQueue.filter((item) => item.delay <= 0);
      ready.forEach((item) => this.spawnEnemy(item.type, item.x, item.z));
      this.spawnQueue = this.spawnQueue.filter((item) => item.delay > 0);
      if (!this.spawnQueue.length) this.spawning = false;
    }

    this.enemies.forEach((enemy) => {
      enemy.phase += dt * (1.4 + this.level * 0.01);
      const mesh = enemy.mesh;
      pulseFlames(mesh, t + enemy.phase);
      const speed = (enemy.type === 'overseer' ? 2.2 : 3.4) * this.cfg.enemySpeedMul;
      if (mesh.position.z < enemy.holdZ) mesh.position.z += speed * dt;
      if (enemy.type === 'weaver' || enemy.type === 'skitter') {
        mesh.position.x += Math.sin(enemy.phase) * dt * 2.4;
      }
      if (enemy.type === 'spiral' || enemy.type === 'hexwing' || enemy.type === 'overseer') {
        mesh.rotation.y += dt * (enemy.type === 'overseer' ? 0.6 : 1.4);
      }
      if (enemy.type === 'overseer') {
        mesh.position.x = Math.sin(enemy.phase * 0.6) * 3.6;
      }
      mesh.position.x = clamp(mesh.position.x, -this.bounds.x - 1.1, this.bounds.x + 1.1);
      enemy.fire -= dt;
      if (enemy.fire <= 0 && mesh.position.z > -12) {
        enemy.fire = this.cfg.fireInterval * (enemy.type === 'overseer' ? 0.55 : 0.85 + Math.random() * 0.4);
        this.enemyFire(enemy);
      }
      if (mesh.position.z > 11) {
        mesh.position.z = 11;
        if (this.level > 12) this.hitPlayer();
        enemy.hp = 0;
      }
    });

    const moveShots = (arr) => {
      arr.forEach((b) => {
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.z += b.vz * dt;
      });
    };
    moveShots(this.pBullets);
    moveShots(this.eBullets);

    this.pBullets.forEach((b) => {
      this.enemies.forEach((enemy) => {
        if (enemy.hp <= 0) return;
        const dx = b.mesh.position.x - enemy.mesh.position.x;
        const dz = b.mesh.position.z - enemy.mesh.position.z;
        if (dx * dx + dz * dz < (b.radius + enemy.radius) ** 2) {
          enemy.hp -= 1 + Math.floor((this.save.abilities.rapid || 0) / 3);
          b.dead = true;
          enemy.mesh.scale.setScalar(enemy.baseScale * 1.08);
          this.fx.hit(b.mesh.position, 0x9af4ff);
          this.hooks.onSfx('hit');
        }
      });
    });

    this.enemies.filter((e) => e.hp <= 0).forEach((enemy) => {
      this.kills += 1;
      this.hooks.onSfx('explode');
      this.fx.explosion(enemy.mesh.position, enemy.mesh.userData.color || 0xffb15a);
      this.dropLoot(enemy);
      this.scene.remove(enemy.mesh);
    });
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.enemies.forEach((e) => {
      e.mesh.scale.lerp(new THREE.Vector3(e.baseScale, e.baseScale, e.baseScale), 0.2);
    });

    const magnet = 1.4 + (this.save.abilities.magnet || 0) * 1.3;
    const collect = (arr, onTake) => {
      arr.forEach((item) => {
        item.mesh.rotation.y += dt * 2;
        item.mesh.position.z += item.vz * dt;
        const dx = this.player.position.x - item.mesh.position.x;
        const dz = this.player.position.z - item.mesh.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        if (dist < magnet + 1.5) {
          item.mesh.position.x += (dx / dist) * dt * 4;
          item.mesh.position.z += (dz / dist) * dt * 4;
        }
        if (dist < item.radius + 0.9) {
          item.dead = true;
          onTake(item);
        }
        if (item.mesh.position.z > 12) item.dead = true;
      });
    };
    collect(this.gifts, (gift) => {
      this.collected = Number((this.collected + gift.value).toFixed(2));
      this.fx.pickup(gift.mesh.position, 0xffd36a);
      this.hooks.onSfx('gift');
      this.hooks.onFloater(`+${gift.value.toFixed(2)} test tokens`, gift.mesh.position);
      this.hooks.onHud(this.hudState(this.currentWaveLabel()));
    });
    collect(this.powerups, (p) => {
      if (p.kind === 'shield') this.shield += 1;
      if (p.kind === 'spread') this.save = { ...this.save, abilities: { ...this.save.abilities, spread: Math.min(4, (this.save.abilities.spread || 0) + 1) } };
      this.shieldMesh.visible = this.shield > 0;
      this.fx.pickup(p.mesh.position, p.kind === 'shield' ? 0x6dffb0 : 0x3de0ff);
      this.hooks.onSfx('gift');
      this.hooks.onFloater(p.kind === 'shield' ? 'Shield up' : 'Weapon wide', p.mesh.position);
      this.hooks.onHud(this.hudState(this.currentWaveLabel()));
    });

    this.eBullets.forEach((b) => {
      const dx = b.mesh.position.x - this.player.position.x;
      const dz = b.mesh.position.z - this.player.position.z;
      if (dx * dx + dz * dz < (b.radius + 0.72) ** 2) {
        b.dead = true;
        this.hitPlayer();
      }
    });
    this.enemies.forEach((enemy) => {
      const dx = enemy.mesh.position.x - this.player.position.x;
      const dz = enemy.mesh.position.z - this.player.position.z;
      if (dx * dx + dz * dz < (enemy.radius + 0.72) ** 2) this.hitPlayer();
    });

    const cull = (arr, pred) => {
      arr.filter(pred).forEach((o) => this.scene.remove(o.mesh));
      return arr.filter((o) => !pred(o));
    };
    this.pBullets = cull(this.pBullets, (b) => b.dead || b.mesh.position.z < -18 || Math.abs(b.mesh.position.x) > 12);
    this.eBullets = cull(this.eBullets, (b) => b.dead || b.mesh.position.z > 14 || b.mesh.position.z < -18 || Math.abs(b.mesh.position.x) > 12);
    this.gifts = cull(this.gifts, (g) => g.dead);
    this.powerups = cull(this.powerups, (g) => g.dead);

    if (!this.ended && !this.spawning && this.waveIndex > 0 && this.enemies.length === 0 && this.waveTimer <= 0) {
      if (this.bossSpawned) {
        this.gifts.forEach((g) => {
          this.collected = Number((this.collected + g.value).toFixed(2));
        });
        this.giftQueue.forEach((v) => {
          this.collected = Number((this.collected + v).toFixed(2));
        });
        this.giftQueue = [];
        this.finish(true);
      } else {
        this.waveTimer = 1.15;
      }
    }
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.update(dt);
    if (this.shake > 0) {
      this.shake -= dt;
      this.camera.position.x = (Math.random() - 0.5) * this.shake * 0.6;
    } else {
      this.camera.position.x = 0;
    }
    this.renderer.render(this.scene, this.camera);
  }
}

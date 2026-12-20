import * as THREE from 'three';
import { createBullet, createEnemy, createFighter, createGift, createPowerup, enemySpec } from './ships.js';
import { enemyPoolForLevel, formationSlots, levelConfig, splitGiftBudget } from './levels.js';

const BOUNDS = { x: 6.4, zMin: -0.4, zMax: 5.6 };

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export class Game {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x050814, 1);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x06101f, 22, 48);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 90);
    this.camera.position.set(0, 16.5, 12.4);
    this.camera.lookAt(0, 0, 0.2);
    this.bounds = { ...BOUNDS };

    this.scene.add(new THREE.AmbientLight(0x9bb8d8, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(6, 16, 8);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x66ccff, 0.7);
    rim.position.set(-8, 8, -6);
    this.scene.add(rim);
    const fill = new THREE.PointLight(0x3de0ff, 8, 28);
    fill.position.set(0, 6, 6);
    this.scene.add(fill);

    this.clock = new THREE.Clock();
    this.running = false;
    this.playing = false;
    this.pointer = { active: false, x: 0, z: 6 };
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
    this.bgLayers = [];
    this.shake = 0;

    this._onResize = () => this.resize();
    this._onPointer = (e) => this.onPointer(e);
    window.addEventListener('resize', this._onResize);
    canvas.addEventListener('pointerdown', this._onPointer);
    canvas.addEventListener('pointermove', this._onPointer);
    canvas.addEventListener('pointerup', this._onPointer);
    canvas.addEventListener('pointercancel', this._onPointer);
    this.keys = new Set();
    this._onKeyDown = (e) => {
      this.keys.add(e.key.toLowerCase());
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    this.buildBackdrop();
    this.resize();
    this.loop();
  }

  buildBackdrop() {
    const starGeo = new THREE.BufferGeometry();
    const count = 700;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 1] = 1.2 + Math.random() * 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xd7ecff, size: 0.16 }));
    this.scene.add(this.stars);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshBasicMaterial({ color: 0x0a1c33 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.7;
    this.scene.add(floor);

    const lane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 80),
      new THREE.MeshBasicMaterial({ color: 0x123554, transparent: true, opacity: 0.85 }),
    );
    lane.rotation.x = -Math.PI / 2;
    lane.position.y = -0.55;
    this.scene.add(lane);
    this.bgLayers.push(lane);

    [-8, 8].forEach((x) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.04, 80),
        new THREE.MeshBasicMaterial({ color: 0x3de0ff }),
      );
      rail.position.set(x, -0.4, 0);
      this.scene.add(rail);
    });

    const grid = new THREE.GridHelper(80, 40, 0x3a7eaa, 0x1a3d5c);
    grid.position.y = -0.45;
    this.scene.add(grid);
    this.grid = grid;
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    if (aspect < 0.85) {
      this.camera.fov = 64;
      this.camera.position.set(0, 19.5, 13.8);
      this.bounds = { x: 3.5, zMin: -0.2, zMax: 5.2 };
    } else {
      this.camera.fov = 50;
      this.camera.position.set(0, 16.5, 12.4);
      this.bounds = { ...BOUNDS };
    }
    this.camera.lookAt(0, 0, 0.2);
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
    this.player.scale.multiplyScalar(1.45);
    this.player.position.set(0, 0.35, 4.6);
    this.pointer.x = 0;
    this.pointer.z = 4.6;
    this.scene.add(this.player);
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x6dffb0, transparent: true, opacity: 0.28 }),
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
    mesh.scale.setScalar(type === 'overseer' ? 1.35 : 1.45);
    mesh.position.set(x, 0.4, z);
    this.scene.add(mesh);
    this.enemies.push({
      mesh,
      type,
      hp,
      maxHp: hp,
      radius: mesh.userData.radius * mesh.scale.x,
      fire: 0.4 + Math.random() * this.cfg.fireInterval,
      phase: Math.random() * Math.PI * 2,
      holdZ: type === 'overseer' ? -7.5 : -4.5 - Math.random() * 3,
    });
  }

  spawnPlayerShot(x, z, vx = 0) {
    const mesh = createBullet(0x7af0ff, 0.13);
    mesh.position.set(x, 0.25, z);
    this.scene.add(mesh);
    this.pBullets.push({ mesh, vx, vz: -18, radius: 0.1 });
  }

  spawnEnemyShot(x, z, vx, vz, radius = 0.16) {
    const mesh = createBullet(0xff6b4a, radius);
    mesh.position.set(x, 0.25, z);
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
      mesh.scale.setScalar(1.35);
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
      this.hooks.onSfx('hit');
      this.hooks.onHud(this.hudState(this.currentWaveLabel()));
      return;
    }
    this.hp -= 1;
    this.invuln = 0.7;
    this.shake = 0.35;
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
    const scroll = 6.5 * dt;
    this.grid.position.z = (this.grid.position.z + scroll) % 2;
    if (this.stars) this.stars.rotation.y += dt * 0.01;

    if (!this.playing || !this.player) return;

    this.invuln = Math.max(0, this.invuln - dt);
    this.player.visible = this.invuln <= 0 || Math.floor(this.invuln * 16) % 2 === 0;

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
      const z = this.player.position.z - 0.8;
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
      const speed = (enemy.type === 'overseer' ? 2.2 : 3.4) * this.cfg.enemySpeedMul;
      if (mesh.position.z < enemy.holdZ) mesh.position.z += speed * dt;
      if (enemy.type === 'weaver' || enemy.type === 'skitter') {
        mesh.position.x += Math.sin(enemy.phase) * dt * 2.4;
      }
      if (enemy.type === 'overseer') {
        mesh.position.x = Math.sin(enemy.phase * 0.6) * 3.6;
        mesh.rotation.y += dt;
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
          enemy.mesh.scale.setScalar((enemy.type === 'overseer' ? 1.35 : 1.45) * 1.08);
          this.hooks.onSfx('hit');
        }
      });
    });

    this.enemies.filter((e) => e.hp <= 0).forEach((enemy) => {
      this.kills += 1;
      this.hooks.onSfx('explode');
      this.dropLoot(enemy);
      this.scene.remove(enemy.mesh);
    });
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.enemies.forEach((e) => {
      const s = e.type === 'overseer' ? 1.35 : 1.45;
      e.mesh.scale.lerp(new THREE.Vector3(s, s, s), 0.2);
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
      this.hooks.onSfx('gift');
      this.hooks.onFloater(`+${gift.value.toFixed(2)} test tokens`, gift.mesh.position);
      this.hooks.onHud(this.hudState(this.currentWaveLabel()));
    });
    collect(this.powerups, (p) => {
      if (p.kind === 'shield') this.shield += 1;
      if (p.kind === 'spread') this.save = { ...this.save, abilities: { ...this.save.abilities, spread: Math.min(4, (this.save.abilities.spread || 0) + 1) } };
      this.shieldMesh.visible = this.shield > 0;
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

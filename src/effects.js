import * as THREE from 'three';

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }

  burst(position, color, count = 10, speed = 4) {
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.08 + Math.random() * 0.07, 6, 5),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }),
      );
      mesh.position.copy(position);
      this.scene.add(mesh);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).normalize();
      this.items.push({
        mesh,
        vel: dir.multiplyScalar(speed * (0.5 + Math.random())),
        life: 0.45 + Math.random() * 0.3,
        max: 0.75,
        grow: 0,
      });
    }
  }

  explosion(position, color = 0xffb15a) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.48, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(position);
    this.scene.add(ring);
    this.items.push({ mesh: ring, vel: new THREE.Vector3(), life: 0.55, max: 0.55, grow: 7 });

    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.95 }),
    );
    flash.position.copy(position);
    this.scene.add(flash);
    this.items.push({ mesh: flash, vel: new THREE.Vector3(), life: 0.28, max: 0.28, grow: 10 });
    this.burst(position, color, 20, 7);
    this.burst(position, 0xfff1c2, 10, 4);
  }

  hit(position, color = 0x9af4ff) {
    this.burst(position, color, 6, 3.2);
  }

  pickup(position, color = 0xffd36a) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.32, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(position);
    this.scene.add(ring);
    this.items.push({ mesh: ring, vel: new THREE.Vector3(), life: 0.35, max: 0.35, grow: 5 });
    this.burst(position, color, 12, 3.4);
  }

  update(dt) {
    this.items.forEach((fx) => {
      fx.life -= dt;
      fx.mesh.position.addScaledVector(fx.vel, dt);
      fx.vel.multiplyScalar(0.92);
      if (fx.grow) fx.mesh.scale.addScalar(fx.grow * dt);
      const fade = Math.max(0, fx.life / fx.max);
      if (fx.mesh.material) fx.mesh.material.opacity = fade;
    });
    this.items.filter((fx) => fx.life <= 0).forEach((fx) => this.scene.remove(fx.mesh));
    this.items = this.items.filter((fx) => fx.life > 0);
  }

  clear() {
    this.items.forEach((fx) => this.scene.remove(fx.mesh));
    this.items = [];
  }
}

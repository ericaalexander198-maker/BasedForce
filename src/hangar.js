import * as THREE from 'three';
import { createFighter, pulseFlames } from './ships.js';

export class HangarPreview {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    this.camera.position.set(2.7, 1.45, 3.9);
    this.camera.lookAt(0, 0.15, 0);
    this.scene.add(new THREE.AmbientLight(0x9bb8d8, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 5, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x66ccff, 0.8);
    rim.position.set(-4, 2, -3);
    this.scene.add(rim);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.35, 32),
      new THREE.MeshStandardMaterial({ color: 0x16324c, metalness: 0.45, roughness: 0.4, emissive: 0x0a2030, emissiveIntensity: 0.3 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.85;
    this.scene.add(floor);
    this.ship = null;
    this.clock = new THREE.Clock();
    this.active = false;
    this.loop();
  }

  setSkin(skinId) {
    if (this.ship) this.scene.remove(this.ship);
    this.ship = createFighter(skinId);
    this.ship.scale.multiplyScalar(1.45);
    this.scene.add(this.ship);
  }

  setActive(on) {
    this.active = on;
    if (on) this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || 320;
    const h = this.canvas.clientHeight || 180;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    if (!this.active) return;
    const t = this.clock.getElapsedTime();
    if (this.ship) {
      this.ship.rotation.y = t * 0.7;
      this.ship.position.y = Math.sin(t * 1.6) * 0.06;
      pulseFlames(this.ship, t);
    }
    this.renderer.render(this.scene, this.camera);
  }
}

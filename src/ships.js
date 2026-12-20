import * as THREE from 'three';

const SKIN_LOOK = {
  scout: { body: 0x2ec8ea, accent: 0xd7fbff, trim: 0x147a96, engine: 0x66f6ff, scale: 1 },
  vanguard: { body: 0x5d86ff, accent: 0xe4ebff, trim: 0x2a3f8f, engine: 0x9bb6ff, scale: 1.06 },
  eclipse: { body: 0x1c2233, accent: 0xc9a6ff, trim: 0x6d4dff, engine: 0xd2b4ff, scale: 1.02 },
  aurora: { body: 0x1fbf96, accent: 0xffe7a3, trim: 0x0d6e58, engine: 0x8dffd8, scale: 1.04 },
  titan: { body: 0xc4964a, accent: 0xffefc8, trim: 0x6d4a1c, engine: 0xffb347, scale: 1.14 },
};

function hull(color, metal = 0.78, rough = 0.28) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: metal,
    roughness: rough,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
}

function glow(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    metalness: 0.15,
    roughness: 0.35,
  });
}

function glass(color = 0xb9f4ff) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.35,
    transparent: true,
    opacity: 0.88,
    emissive: color,
    emissiveIntensity: 0.25,
  });
}

function addEngine(group, x, y, z, color, scale = 1) {
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.13 * scale, 0.28 * scale, 12), hull(0x2a3344, 0.9, 0.2));
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(x, y, z);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.08 * scale, 0.55 * scale, 10),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }),
  );
  flame.rotation.x = Math.PI / 2;
  flame.position.set(x, y, z + 0.38 * scale);
  flame.name = 'flame';
  const light = new THREE.PointLight(color, 1.8, 4.5);
  light.position.set(x, y, z + 0.2);
  group.add(nozzle, flame, light);
  group.userData.flames = group.userData.flames || [];
  group.userData.flames.push(flame);
}

function wingPair(shape, material, y = -0.02) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

export function createFighter(skinId = 'scout') {
  const look = SKIN_LOOK[skinId] || SKIN_LOOK.scout;
  const g = new THREE.Group();
  g.userData.flames = [];

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.15, 6, 12), hull(look.body));
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 12), hull(look.accent, 0.55, 0.22));
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -0.95;
  g.add(nose);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.9), hull(look.trim, 0.6, 0.4));
  belly.position.set(0, -0.16, 0.05);
  g.add(belly);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), glass());
  cockpit.scale.set(1, 0.7, 1.35);
  cockpit.position.set(0, 0.16, -0.28);
  g.add(cockpit);

  const wing = new THREE.Shape();
  if (skinId === 'eclipse') {
    wing.moveTo(0.12, 0.15);
    wing.lineTo(1.25, -0.05);
    wing.lineTo(0.95, -0.42);
    wing.lineTo(0.18, -0.18);
    wing.lineTo(-0.18, -0.18);
    wing.lineTo(-0.95, -0.42);
    wing.lineTo(-1.25, -0.05);
    wing.lineTo(-0.12, 0.15);
  } else if (skinId === 'aurora') {
    wing.moveTo(0.1, 0.22);
    wing.quadraticCurveTo(0.9, 0.05, 1.2, -0.35);
    wing.lineTo(0.7, -0.28);
    wing.lineTo(0.12, -0.05);
    wing.lineTo(-0.12, -0.05);
    wing.lineTo(-0.7, -0.28);
    wing.lineTo(-1.2, -0.35);
    wing.quadraticCurveTo(-0.9, 0.05, -0.1, 0.22);
  } else if (skinId === 'titan') {
    wing.moveTo(0.18, 0.2);
    wing.lineTo(1.35, 0.05);
    wing.lineTo(1.35, -0.28);
    wing.lineTo(0.7, -0.42);
    wing.lineTo(0.18, -0.2);
    wing.lineTo(-0.18, -0.2);
    wing.lineTo(-0.7, -0.42);
    wing.lineTo(-1.35, -0.28);
    wing.lineTo(-1.35, 0.05);
    wing.lineTo(-0.18, 0.2);
  } else {
    wing.moveTo(0.12, 0.2);
    wing.lineTo(1.15, -0.18);
    wing.lineTo(0.92, -0.42);
    wing.lineTo(0.16, -0.12);
    wing.lineTo(-0.16, -0.12);
    wing.lineTo(-0.92, -0.42);
    wing.lineTo(-1.15, -0.18);
    wing.lineTo(-0.12, 0.2);
  }
  wing.closePath();
  g.add(wingPair(wing, hull(look.accent, 0.5, 0.32)));

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.38), hull(look.trim));
  fin.position.set(0, 0.28, 0.42);
  g.add(fin);

  if (skinId === 'vanguard') {
    [-0.42, 0.42].forEach((x) => {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 4, 8), hull(look.body));
      pod.rotation.x = Math.PI / 2;
      pod.position.set(x, -0.08, 0.15);
      g.add(pod);
      addEngine(g, x, -0.08, 0.52, look.engine, 0.9);
    });
    addEngine(g, 0, -0.04, 0.78, look.engine, 1.05);
  } else if (skinId === 'titan') {
    const armor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.7), hull(look.trim, 0.7, 0.35));
    armor.position.set(0, -0.14, 0.18);
    g.add(armor);
    [-0.38, 0.38].forEach((x) => addEngine(g, x, -0.02, 0.78, look.engine, 1.25));
    [-0.55, 0.55].forEach((x) => {
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 8), hull(look.accent, 0.85, 0.2));
      gun.rotation.x = Math.PI / 2;
      gun.position.set(x, -0.02, -0.35);
      g.add(gun);
    });
  } else if (skinId === 'aurora') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 10, 32), glow(look.engine, 1.8));
    halo.rotation.x = Math.PI / 2;
    halo.position.z = 0.05;
    g.add(halo);
    addEngine(g, -0.2, -0.02, 0.74, look.engine);
    addEngine(g, 0.2, -0.02, 0.74, look.engine);
  } else if (skinId === 'eclipse') {
    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.9), glow(look.engine, 1.2));
    bladeL.position.set(-0.55, 0.02, 0.05);
    const bladeR = bladeL.clone();
    bladeR.position.x = 0.55;
    g.add(bladeL, bladeR);
    addEngine(g, -0.18, -0.02, 0.72, look.engine, 0.85);
    addEngine(g, 0.18, -0.02, 0.72, look.engine, 0.85);
  } else {
    addEngine(g, -0.2, -0.02, 0.74, look.engine);
    addEngine(g, 0.2, -0.02, 0.74, look.engine);
    [-0.7, 0.7].forEach((x) => {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow(look.engine, 1.5));
      tip.position.set(x, 0.02, -0.18);
      g.add(tip);
    });
  }

  g.scale.setScalar(look.scale);
  g.userData.radius = 0.58 * look.scale;
  g.userData.skinId = skinId;
  return g;
}

const ENEMY_LOOK = {
  skitter: { color: 0xff5d73, trim: 0xffc2cb, engine: 0xff8a6a, size: 0.42, hp: 2 },
  lance: { color: 0xff8a3a, trim: 0xffe0b0, engine: 0xffc078, size: 0.5, hp: 3 },
  weaver: { color: 0xf0c14a, trim: 0xfff1c2, engine: 0xffe08a, size: 0.48, hp: 3 },
  spiral: { color: 0xb57bff, trim: 0xefe0ff, engine: 0xd7b4ff, size: 0.52, hp: 4 },
  bulwark: { color: 0x8ea4bb, trim: 0xd5e2ee, engine: 0x9fd0ff, size: 0.78, hp: 9 },
  hexwing: { color: 0xff4fd8, trim: 0xffd0f4, engine: 0xff9aee, size: 0.62, hp: 6 },
  carrier: { color: 0x2fd6a8, trim: 0xc8ffe9, engine: 0x7dffd2, size: 0.86, hp: 12 },
  overseer: { color: 0xff3355, trim: 0xffd36a, engine: 0xff6680, size: 1.35, hp: 40 },
};

export function enemySpec(type) {
  return ENEMY_LOOK[type] || ENEMY_LOOK.skitter;
}

function enemyCore(color) {
  return hull(color, 0.7, 0.3);
}

export function createEnemy(type) {
  const spec = enemySpec(type);
  const g = new THREE.Group();
  g.userData.flames = [];
  const paint = enemyCore(spec.color);
  const trim = hull(spec.trim, 0.45, 0.28);

  if (type === 'overseer') {
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(spec.size * 0.72, 1), paint);
    g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.size * 1.05, 0.08, 10, 28), glow(spec.trim, 1.3));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(spec.size * 0.78, 0.05, 8, 24), glow(spec.engine, 1.1));
    ring2.rotation.y = Math.PI / 2.4;
    g.add(ring2);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 6), trim);
      spike.position.set(Math.cos(a) * spec.size * 0.95, 0, Math.sin(a) * spec.size * 0.95);
      spike.lookAt(0, 0, 0);
      g.add(spike);
    }
    addEngine(g, 0, -0.2, spec.size * 0.7, spec.engine, 1.6);
  } else if (type === 'bulwark') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(spec.size * 1.7, spec.size * 0.55, spec.size * 1.35), paint));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(spec.size * 1.2, spec.size * 0.18, spec.size * 0.9), trim);
    plate.position.y = spec.size * 0.32;
    g.add(plate);
    [-0.45, 0.45].forEach((x) => addEngine(g, x, -0.05, spec.size * 0.7, spec.engine, 1.1));
  } else if (type === 'carrier') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(spec.size * 2.1, spec.size * 0.5, spec.size * 1.15), paint));
    const bay = new THREE.Mesh(new THREE.BoxGeometry(spec.size * 0.7, spec.size * 0.22, spec.size * 0.7), glow(spec.engine, 0.8));
    bay.position.y = -0.12;
    g.add(bay);
    [-0.7, 0.7].forEach((x) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.9), trim);
      wing.position.set(x, 0, 0.05);
      g.add(wing);
      addEngine(g, x, -0.04, spec.size * 0.65, spec.engine, 1.15);
    });
  } else if (type === 'hexwing') {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(spec.size * 0.55, spec.size * 0.7, 0.28, 6), paint));
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.55), trim);
      blade.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
      blade.rotation.y = -a;
      g.add(blade);
    }
    addEngine(g, 0, -0.08, 0.45, spec.engine, 0.9);
  } else if (type === 'spiral') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(spec.size * 0.55, 14, 10), paint));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.size * 0.85, 0.05, 8, 20), glow(spec.engine, 1.4));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    addEngine(g, 0, -0.05, 0.42, spec.engine, 0.85);
  } else if (type === 'lance') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(spec.size * 0.38, spec.size * 2.1, 8), paint);
    body.rotation.x = -Math.PI / 2;
    g.add(body);
    const fins = new THREE.Mesh(new THREE.BoxGeometry(spec.size * 1.5, 0.05, 0.28), trim);
    fins.position.z = 0.25;
    g.add(fins);
    addEngine(g, 0, 0, spec.size * 0.95, spec.engine, 0.9);
  } else if (type === 'weaver') {
    g.add(new THREE.Mesh(new THREE.CapsuleGeometry(spec.size * 0.28, spec.size * 0.9, 4, 8), paint));
    g.children[0].rotation.x = Math.PI / 2;
    const wing = new THREE.Shape();
    wing.moveTo(0, 0.1);
    wing.quadraticCurveTo(0.7, 0.2, 0.95, -0.15);
    wing.lineTo(0.2, -0.05);
    wing.lineTo(-0.2, -0.05);
    wing.lineTo(-0.95, -0.15);
    wing.quadraticCurveTo(-0.7, 0.2, 0, 0.1);
    g.add(wingPair(wing, trim, 0));
    addEngine(g, -0.16, 0, 0.55, spec.engine, 0.75);
    addEngine(g, 0.16, 0, 0.55, spec.engine, 0.75);
  } else {
    const body = new THREE.Mesh(new THREE.ConeGeometry(spec.size * 0.42, spec.size * 1.5, 7), paint);
    body.rotation.x = -Math.PI / 2;
    g.add(body);
    const fins = new THREE.Mesh(new THREE.BoxGeometry(spec.size * 1.35, 0.04, 0.22), trim);
    g.add(fins);
    addEngine(g, 0, 0, spec.size * 0.75, spec.engine, 0.7);
  }

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), glow(0xffffff, 1.6));
  eye.position.z = type === 'overseer' ? spec.size * 0.35 : spec.size * 0.25;
  g.add(eye);
  g.userData.radius = spec.size * 0.9;
  g.userData.baseHp = spec.hp;
  g.userData.color = spec.color;
  return g;
}

export function createBullet(color, radius = 0.09) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius * 0.55, radius * 2.4, 4, 8),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }),
  );
  core.rotation.x = Math.PI / 2;
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 2.2, 8, 6),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  g.add(core, halo);
  g.userData.radius = radius;
  return g;
}

export function createGift() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.32, 0.42),
    new THREE.MeshPhysicalMaterial({
      color: 0xffd36a,
      metalness: 0.45,
      roughness: 0.28,
      emissive: 0xaa7700,
      emissiveIntensity: 0.45,
      clearcoat: 0.4,
    }),
  );
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.12), glow(0xff6b7a, 0.8));
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 12), glow(0xff8aa0, 1));
  bow.position.y = 0.2;
  const light = new THREE.PointLight(0xffd36a, 1.1, 3);
  g.add(box, ribbon, bow, light);
  g.userData.radius = 0.4;
  return g;
}

export function createPowerup(kind) {
  const color = kind === 'shield' ? 0x6dffb0 : 0x3de0ff;
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), glow(color, 1.5));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 18), glow(color, 1.2));
  ring.rotation.x = Math.PI / 2;
  g.add(mesh, ring);
  g.userData.radius = 0.34;
  g.userData.kind = kind;
  return g;
}

export function pulseFlames(group, t) {
  (group.userData.flames || []).forEach((flame, i) => {
    const s = 0.85 + Math.sin(t * 18 + i) * 0.18;
    flame.scale.set(s, s, 0.9 + Math.sin(t * 22 + i) * 0.2);
  });
}

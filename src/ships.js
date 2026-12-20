import * as THREE from 'three';

const SKIN_LOOK = {
  scout: { body: 0x3de0ff, accent: 0x9af4ff, engine: 0x66f0ff, scale: 1 },
  vanguard: { body: 0x7aa2ff, accent: 0xd0dcff, engine: 0x88aaff, scale: 1.08 },
  eclipse: { body: 0x2a3148, accent: 0xb48cff, engine: 0xc090ff, scale: 1.02 },
  aurora: { body: 0x39d6a6, accent: 0xffe08a, engine: 0x7dffd2, scale: 1.05 },
  titan: { body: 0xc9a15b, accent: 0xffe6b0, engine: 0xffb347, scale: 1.18 },
};

function mat(color, emissive = 0x000000, metal = 0.45) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: emissive ? 0.7 : 0,
    metalness: metal,
    roughness: 0.35,
  });
}

export function createFighter(skinId = 'scout') {
  const look = SKIN_LOOK[skinId] || SKIN_LOOK.scout;
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.7, 6), mat(look.body, look.body));
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.18);
  wingShape.lineTo(1.05, -0.22);
  wingShape.lineTo(0.82, -0.38);
  wingShape.lineTo(0, -0.08);
  wingShape.lineTo(-0.82, -0.38);
  wingShape.lineTo(-1.05, -0.22);
  wingShape.closePath();
  const wings = new THREE.Mesh(
    new THREE.ExtrudeGeometry(wingShape, { depth: 0.07, bevelEnabled: false }),
    mat(look.accent, look.body, 0.35),
  );
  wings.rotation.x = -Math.PI / 2;
  wings.position.set(0, -0.02, 0.12);
  g.add(wings);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.34), mat(look.accent));
  fin.position.set(0, 0.22, 0.45);
  g.add(fin);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0xd8f6ff, 0x88eeff, 0.2));
  cockpit.position.set(0, 0.12, -0.2);
  g.add(cockpit);

  const engineL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.28, 8), mat(look.engine, look.engine));
  engineL.rotation.x = Math.PI / 2;
  engineL.position.set(-0.22, -0.02, 0.72);
  const engineR = engineL.clone();
  engineR.position.x = 0.22;
  g.add(engineL, engineR);

  if (skinId === 'vanguard' || skinId === 'titan') {
    const extra = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), mat(look.body));
    extra.position.set(0, -0.12, 0.2);
    g.add(extra);
  }
  if (skinId === 'aurora') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.03, 8, 24),
      mat(look.accent, look.engine, 0.2),
    );
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
  }

  const glow = new THREE.PointLight(look.engine, 1.6, 4);
  glow.position.set(0, 0, 0.9);
  g.add(glow);
  g.scale.setScalar(look.scale);
  g.userData.radius = 0.55 * look.scale;
  return g;
}

const ENEMY_LOOK = {
  skitter: { color: 0xff6b7a, size: 0.42, hp: 2 },
  lance: { color: 0xff9a4a, size: 0.5, hp: 3 },
  weaver: { color: 0xffd36a, size: 0.48, hp: 3 },
  spiral: { color: 0xc084ff, size: 0.52, hp: 4 },
  bulwark: { color: 0x8aa0b8, size: 0.78, hp: 9 },
  hexwing: { color: 0xff4fd8, size: 0.62, hp: 6 },
  carrier: { color: 0x4dffc3, size: 0.86, hp: 12 },
  overseer: { color: 0xff3355, size: 1.35, hp: 40 },
};

export function enemySpec(type) {
  return ENEMY_LOOK[type] || ENEMY_LOOK.skitter;
}

export function createEnemy(type) {
  const spec = enemySpec(type);
  const g = new THREE.Group();
  if (type === 'overseer') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(spec.size, 0), mat(spec.color, spec.color, 0.5));
    g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.size * 1.15, 0.07, 8, 20), mat(0xffd36a, 0xffd36a));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  } else if (type === 'bulwark' || type === 'carrier') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(spec.size * 1.6, spec.size * 0.7, spec.size * 1.3), mat(spec.color, spec.color)));
  } else if (type === 'hexwing') {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(spec.size, spec.size, 0.28, 6), mat(spec.color, spec.color)));
  } else {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(spec.size * 0.7, spec.size * 1.6, 5), mat(spec.color, spec.color));
    mesh.rotation.x = -Math.PI / 2;
    g.add(mesh);
  }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0xffffff, 0xffffff, 0.1));
  eye.position.z = spec.size * 0.4;
  g.add(eye);
  g.userData.radius = spec.size * 0.85;
  g.userData.baseHp = spec.hp;
  return g;
}

export function createBullet(color, radius = 0.09) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 6),
    new THREE.MeshBasicMaterial({ color }),
  );
  mesh.userData.radius = radius;
  return mesh;
}

export function createGift() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.32, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xaa7700, emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.3 }),
  );
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xff6b7a }),
  );
  g.add(box, ribbon);
  g.userData.radius = 0.4;
  return g;
}

export function createPowerup(kind) {
  const color = kind === 'shield' ? 0x6dffb0 : 0x3de0ff;
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 }),
  );
  mesh.userData.radius = 0.32;
  mesh.userData.kind = kind;
  return mesh;
}

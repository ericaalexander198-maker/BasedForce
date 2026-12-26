// One looping ground tile per map, painted once and scrolled. Every run gets a random map.
const TILE = 768;

export const BIOMES = [
  { name: 'Green Valley', ground: '#667f48', patches: ['#83984f', '#55713d', '#998f52'], road: '#b29b6d', water: '#4b9290', props: 'fields' },
  { name: 'Amber Desert', ground: '#b4915c', patches: ['#c7a56c', '#9f7b4b', '#d1b47d'], road: '#8c744f', water: '#3f8f93', props: 'dunes' },
  { name: 'Coral Sea', ground: '#216078', patches: ['#2a7189', '#1a5069', '#2f7c90'], road: '#8f8a72', water: '#174a68', props: 'islands' },
  { name: 'Frost Line', ground: '#b9ccd6', patches: ['#d5e3e9', '#9fb6c4', '#e6eff2'], road: '#8495a2', water: '#4f87a6', props: 'pines' },
  { name: 'Deep Jungle', ground: '#2d5a38', patches: ['#376b3f', '#234a30', '#41713d'], road: '#8a7550', water: '#356f68', props: 'trees' },
  { name: 'Iron City', ground: '#4d5562', patches: ['#59626f', '#424955'], road: '#6c7078', water: '#355f7c', props: 'city' },
  { name: 'Red Canyon', ground: '#94543a', patches: ['#a96444', '#7b422f', '#b87850'], road: '#b08a64', water: '#3d7c86', props: 'rocks' },
  { name: 'Ash Fields', ground: '#352c30', patches: ['#43363a', '#282125'], road: '#6b5a54', water: '#b4492a', props: 'lava' },
  { name: 'Night Metro', ground: '#141b31', patches: ['#1a2340', '#101628'], road: '#343c56', water: '#17375c', props: 'neon' },
  { name: 'Low Orbit', ground: '#0b0d22', patches: ['#1c1545', '#0d2440', '#2a1440'], road: '#2c3560', water: '#23507e', props: 'stars' },
];

// Picks the scenery and where the road and river run. Never the same scenery twice in a row.
// Positions and swings are fractions of the screen width.
export function randomMap(previous) {
  let biome = Math.floor(Math.random() * BIOMES.length);
  if (biome === previous) biome = (biome + 1 + Math.floor(Math.random() * (BIOMES.length - 1))) % BIOMES.length;
  const between = (low, high) => low + Math.random() * (high - low);
  const sides = [between(0.16, 0.36), between(0.64, 0.84)];
  if (Math.random() < 0.5) sides.reverse();
  return {
    biome,
    seed: 1 + Math.floor(Math.random() * 100000),
    road: sides[0],
    river: sides[1],
    roadSwing: between(0.04, 0.12),
    riverSwing: between(0.04, 0.12),
    bend: between(0.6, 2.2),
    phase: between(0, Math.PI * 2),
  };
}

function seeded(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function blob(ctx, x, y, r, color, rand) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r * (0.7 + rand() * 0.5);
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.75);
  }
  ctx.fill();
}

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const PROPS = {
  fields(ctx, x, y, rand) {
    const w = 46 + rand() * 60;
    const h = 40 + rand() * 60;
    ctx.fillStyle = ['#a9a456', '#6f8f3f', '#b08c50'][(rand() * 3) | 0];
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,245,190,0.16)';
    for (let i = 5; i < w; i += 9) ctx.fillRect(x + i, y + 3, 2, h - 6);
    for (let i = 0; i < 3; i += 1) disc(ctx, x + w + 9, y + i * 15, 7, '#2f5130');
  },
  dunes(ctx, x, y, rand) {
    ctx.lineWidth = 7;
    for (let i = 0; i < 3; i += 1) {
      ctx.strokeStyle = i % 2 ? 'rgba(115,82,45,0.25)' : 'rgba(255,226,160,0.34)';
      ctx.beginPath();
      ctx.arc(x, y + i * 9, 34 + rand() * 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  },
  islands(ctx, x, y, rand) {
    const r = 14 + rand() * 30;
    blob(ctx, x, y, r * 1.45, 'rgba(126,214,205,0.35)', rand);
    blob(ctx, x, y, r, '#d9c28a', rand);
    blob(ctx, x, y, r * 0.65, '#3f7d45', rand);
  },
  pines(ctx, x, y, rand) {
    for (let i = 0; i < 5; i += 1) {
      const px = x + rand() * 60;
      const py = y + rand() * 50;
      for (const [dx, color] of [[6, 'rgba(50,80,105,0.25)'], [0, '#3d665c']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(px + dx, py - 11 + dx);
        ctx.lineTo(px + 8 + dx, py + 7 + dx);
        ctx.lineTo(px - 8 + dx, py + 7 + dx);
        ctx.fill();
      }
      disc(ctx, px, py - 6, 2.5, '#f2f8fa');
    }
  },
  trees(ctx, x, y, rand) {
    for (let i = 0; i < 7; i += 1) {
      const px = x + rand() * 70;
      const py = y + rand() * 60;
      const r = 8 + rand() * 9;
      disc(ctx, px + 5, py + 6, r, 'rgba(5,25,15,0.35)');
      disc(ctx, px, py, r, '#2f6b39');
      disc(ctx, px - r * 0.3, py - r * 0.3, r * 0.5, '#4c8a46');
    }
  },
  city(ctx, x, y, rand) {
    const w = 28 + rand() * 38;
    const h = 30 + rand() * 46;
    ctx.fillStyle = 'rgba(8,12,22,0.4)';
    ctx.fillRect(x + 10, y + 12, w, h);
    ctx.fillStyle = ['#78818f', '#8d8577', '#667a8c'][(rand() * 3) | 0];
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = '#4a525e';
    ctx.fillRect(x + 6, y + 9, w * 0.35, h * 0.3);
  },
  rocks(ctx, x, y, rand) {
    const r = 18 + rand() * 30;
    blob(ctx, x + 9, y + 11, r, 'rgba(50,20,12,0.35)', rand);
    blob(ctx, x, y, r, '#a85d3f', rand);
    blob(ctx, x - 4, y - 5, r * 0.6, '#c57d55', rand);
  },
  lava(ctx, x, y, rand) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    let px = x;
    let py = y;
    for (let i = 0; i < 4; i += 1) {
      px += rand() * 40 - 20;
      py += 12 + rand() * 18;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(255,90,30,0.25)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#d9712f';
    ctx.lineWidth = 2;
    ctx.stroke();
    blob(ctx, x + 30, y, 10 + rand() * 14, '#1d171a', rand);
  },
  neon(ctx, x, y, rand) {
    const w = 30 + rand() * 40;
    const h = 30 + rand() * 46;
    ctx.fillStyle = '#242d4c';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = ['#4fd8e8', '#d86fd0', '#e8c35f'][(rand() * 3) | 0];
    for (let wx = 5; wx < w - 4; wx += 9) {
      for (let wy = 5; wy < h - 4; wy += 9) if (rand() > 0.55) ctx.fillRect(x + wx, y + wy, 3, 3);
    }
  },
  stars(ctx, x, y, rand) {
    for (let i = 0; i < 16; i += 1) disc(ctx, x + rand() * 90, y + rand() * 90, rand() * 1.3 + 0.3, 'rgba(220,235,255,0.75)');
    if (rand() > 0.82) {
      const r = 10 + rand() * 22;
      disc(ctx, x, y, r, '#4b4778');
      disc(ctx, x - r * 0.25, y - r * 0.25, r * 0.6, '#6a65a0');
    }
  },
};

export function buildGround(index, width, resolution, dark, seed = 0) {
  const biome = BIOMES[index];
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * resolution));
  canvas.height = Math.round(TILE * resolution);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.scale(resolution, resolution);
  ctx.fillStyle = biome.ground;
  ctx.fillRect(0, 0, width, TILE);
  // Each item is drawn three times with the same seed so the tile loops without a seam.
  const scatter = (count, seed, paint) => {
    const place = seeded(seed);
    for (let i = 0; i < count; i += 1) {
      const x = place() * width - 30;
      const y = place() * TILE;
      for (const dy of [-TILE, 0, TILE]) paint(x, y + dy, seeded(seed + i * 17 + 1));
    }
  };
  const density = Math.max(1, width / 390);
  ctx.globalAlpha = 0.55;
  scatter(Math.round(26 * density), seed + index + 3, (x, y, rand) => blob(ctx, x, y, 40 + rand() * 80, biome.patches[(rand() * biome.patches.length) | 0], rand));
  ctx.globalAlpha = 1;
  scatter(Math.round(15 * density), seed + index + 41, (x, y, rand) => PROPS[biome.props](ctx, x, y, rand));
  if (dark) {
    ctx.fillStyle = 'rgba(4,8,20,0.34)';
    ctx.fillRect(0, 0, width, TILE);
  }
  return canvas;
}

// Snapped to device pixels so the blit is a straight copy, which is much cheaper than resampling.
export function drawGround(ctx, tile, width, height, scroll) {
  const ratio = tile.height / TILE;
  const offset = Math.round((scroll % TILE) * ratio) / ratio;
  ctx.imageSmoothingEnabled = false;
  for (let y = offset - TILE; y < height; y += TILE) ctx.drawImage(tile, 0, y, width, TILE);
  ctx.imageSmoothingEnabled = true;
}

let cloud;
function cloudSprite() {
  if (cloud) return cloud;
  cloud = document.createElement('canvas');
  cloud.width = 256;
  cloud.height = 160;
  const ctx = cloud.getContext('2d');
  [[80, 90, 60], [132, 66, 62], [176, 92, 58], [120, 100, 56]].forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  return cloud;
}

export function drawClouds(ctx, index, width, height, scroll) {
  if (BIOMES[index].props === 'stars') return;
  const sprite = cloudSprite();
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 4; i += 1) {
    const size = 170 + i * 45;
    const span = height + size + 260;
    const y = ((scroll * (1.6 + i * 0.22) + i * 331) % span) - size;
    const x = ((i * 257) % Math.max(1, width)) - size * 0.4;
    ctx.drawImage(sprite, x, y, size, size * 0.62);
  }
  ctx.globalAlpha = 1;
}

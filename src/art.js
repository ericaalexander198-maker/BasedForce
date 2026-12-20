export const SKIN_ART = {
  scout: { body: '#3de0ff', wing: '#d7fbff', engine: '#9af6ff', accent: '#147a96' },
  vanguard: { body: '#6d8dff', wing: '#e4ebff', engine: '#b7c8ff', accent: '#2a3f8f' },
  eclipse: { body: '#3a3358', wing: '#c9a6ff', engine: '#e0c6ff', accent: '#6d4dff' },
  aurora: { body: '#2ad4a4', wing: '#ffe7a3', engine: '#8dffd8', accent: '#0d6e58' },
  titan: { body: '#d4a24a', wing: '#ffefc8', engine: '#ffb347', accent: '#6d4a1c' },
  nova: { body: '#ff8a3a', wing: '#ffe0b0', engine: '#ffd27a', accent: '#a34a12' },
  wraith: { body: '#ff4fd8', wing: '#ffd0f4', engine: '#ff9aee', accent: '#7a1d68' },
  helios: { body: '#ffe08a', wing: '#fff6d2', engine: '#fff1a8', accent: '#b8860b' },
  bastion: { body: '#4ec4d9', wing: '#d5f6ff', engine: '#9fe8f5', accent: '#1d5d6b' },
  comet: { body: '#ff5d73', wing: '#ffd0d8', engine: '#ff9aa8', accent: '#8a2030' },
};

export const ENEMY_ART = {
  skitter: { body: '#ff5d73', trim: '#ffd0d8', r: 16 },
  lance: { body: '#ff8a3a', trim: '#ffe0b0', r: 18 },
  dart: { body: '#ffcf4a', trim: '#fff1c2', r: 15 },
  weaver: { body: '#f0c14a', trim: '#fff1c2', r: 18 },
  spiral: { body: '#b57bff', trim: '#efe0ff', r: 18 },
  mine: { body: '#ff6b4a', trim: '#ffd0c2', r: 17 },
  bulwark: { body: '#8ea4bb', trim: '#d5e2ee', r: 24 },
  prism: { body: '#5ce1ff', trim: '#e7fbff', r: 20 },
  hexwing: { body: '#ff4fd8', trim: '#ffd0f4', r: 22 },
  howler: { body: '#ff7a45', trim: '#ffd2b8', r: 20 },
  carrier: { body: '#2fd6a8', trim: '#c8ffe9', r: 26 },
  sentinel: { body: '#7aa2ff', trim: '#dce6ff', r: 22 },
  overseer: { body: '#ff3355', trim: '#ffd36a', r: 36 },
  hydra: { body: '#39d6a6', trim: '#d7fff2', r: 38 },
  queen: { body: '#c084ff', trim: '#f3e8ff', r: 40 },
  crown: { body: '#ffd36a', trim: '#fff4cc', r: 42 },
};

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

export function drawFighter(ctx, skinId, x, y, scale = 1, flash = false) {
  const art = SKIN_ART[skinId] || SKIN_ART.scout;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = flash ? '#ffffff' : art.engine;
  ctx.beginPath();
  ctx.ellipse(-7, 16, 3.2, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(7, 16, 3.2, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : art.wing;
  if (skinId === 'wraith' || skinId === 'eclipse') {
    poly(ctx, [[0, -6], [22, 8], [10, 12], [0, 4], [-10, 12], [-22, 8]]);
  } else if (skinId === 'titan' || skinId === 'bastion') {
    poly(ctx, [[-8, -4], [24, 2], [24, 12], [8, 10], [-8, 10], [-24, 12], [-24, 2], [8, -4]]);
  } else if (skinId === 'aurora' || skinId === 'nova') {
    poly(ctx, [[0, -4], [20, 10], [8, 8], [0, 2], [-8, 8], [-20, 10]]);
  } else {
    poly(ctx, [[0, -2], [20, 12], [8, 10], [0, 4], [-8, 10], [-20, 12]]);
  }

  ctx.fillStyle = flash ? '#ffffff' : art.body;
  poly(ctx, [[0, -20], [8, -4], [7, 14], [0, 18], [-7, 14], [-8, -4]]);
  ctx.fillStyle = art.accent;
  ctx.fillRect(-2, -2, 4, 10);
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.ellipse(0, -8, 3.4, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (skinId === 'comet' || skinId === 'nova') {
    ctx.strokeStyle = art.engine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 30);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnemy(ctx, type, x, y, scale = 1, flash = false) {
  const art = ENEMY_ART[type] || ENEMY_ART.skitter;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = flash ? '#ffffff' : art.body;
  if (type === 'bulwark' || type === 'carrier' || type === 'bastion') {
    ctx.fillRect(-art.r, -art.r * 0.55, art.r * 2, art.r * 1.1);
    ctx.fillStyle = art.trim;
    ctx.fillRect(-art.r * 0.55, -art.r * 0.25, art.r * 1.1, art.r * 0.4);
  } else if (type === 'hexwing' || type === 'prism' || type === 'queen') {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * art.r;
      const py = Math.sin(a) * art.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (type === 'mine') {
    ctx.beginPath();
    ctx.arc(0, 0, art.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = art.trim;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * art.r * 0.7, Math.sin(a) * art.r * 0.7);
      ctx.lineTo(Math.cos(a) * art.r, Math.sin(a) * art.r);
      ctx.stroke();
    }
  } else if (type === 'overseer' || type === 'hydra' || type === 'crown') {
    ctx.beginPath();
    ctx.arc(0, 0, art.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = art.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, art.r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    poly(ctx, [[0, art.r], [art.r * 0.7, -art.r * 0.2], [0, -art.r], [-art.r * 0.7, -art.r * 0.2]]);
    ctx.fillStyle = art.trim;
    ctx.fillRect(-art.r * 0.7, 0, art.r * 1.4, 3);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGift(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd36a';
  ctx.fillRect(-11, -9, 22, 18);
  ctx.fillStyle = '#ff6b7a';
  ctx.fillRect(-11, -2, 22, 4);
  ctx.fillRect(-2, -9, 4, 18);
  ctx.restore();
}

export function drawPowerup(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = kind === 'shield' ? '#6dffb0' : kind === 'repair' ? '#ff8aa0' : kind === 'bomb' ? '#ffb347' : '#3de0ff';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawBullet(ctx, x, y, color, enemy) {
  ctx.fillStyle = color;
  if (enemy) {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(x - 2, y - 8, 4, 14);
  }
}

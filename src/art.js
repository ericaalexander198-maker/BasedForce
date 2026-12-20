export const SKIN_ART = {
  scout: { body: '#3de0ff', wing: '#d7fbff', engine: '#9af6ff', accent: '#147a96' },
  vanguard: { body: '#6d8dff', wing: '#e4ebff', engine: '#b7c8ff', accent: '#2a3f8f' },
  eclipse: { body: '#2a2444', wing: '#c9a6ff', engine: '#e0c6ff', accent: '#6d4dff' },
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
  dart: { body: '#ffe14a', trim: '#fff6c8', r: 15 },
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

function engines(ctx, color, spots) {
  ctx.fillStyle = color;
  spots.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function drawFighter(ctx, skinId, x, y, scale = 1, flash = false) {
  const art = SKIN_ART[skinId] || SKIN_ART.scout;
  const body = flash ? '#ffffff' : art.body;
  const wing = flash ? '#ffffff' : art.wing;
  const engine = flash ? '#ffffff' : art.engine;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (skinId === 'vanguard') {
    engines(ctx, engine, [[-12, 16, 3, 7], [0, 18, 3.4, 8], [12, 16, 3, 7]]);
    ctx.fillStyle = wing;
    poly(ctx, [[-6, -2], [-26, 6], [-22, 14], [-8, 8], [8, 8], [22, 14], [26, 6], [6, -2]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -22], [9, -4], [8, 14], [0, 18], [-8, 14], [-9, -4]]);
    ctx.fillStyle = art.accent;
    ctx.fillRect(-14, 2, 6, 10);
    ctx.fillRect(8, 2, 6, 10);
  } else if (skinId === 'eclipse') {
    engines(ctx, engine, [[-5, 14, 2.4, 6], [5, 14, 2.4, 6]]);
    ctx.fillStyle = wing;
    poly(ctx, [[0, -8], [24, 2], [16, 6], [0, 0], [-16, 6], [-24, 2]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -24], [5, -2], [4, 12], [0, 16], [-4, 12], [-5, -2]]);
    ctx.strokeStyle = art.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(-20, 4);
    ctx.moveTo(10, 2);
    ctx.lineTo(20, 4);
    ctx.stroke();
  } else if (skinId === 'aurora') {
    engines(ctx, engine, [[-8, 16, 3, 7], [8, 16, 3, 7]]);
    ctx.strokeStyle = wing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = wing;
    poly(ctx, [[0, -2], [22, 12], [10, 8], [0, 4], [-10, 8], [-22, 12]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [7, -2], [6, 14], [0, 18], [-6, 14], [-7, -2]]);
  } else if (skinId === 'titan') {
    engines(ctx, engine, [[-10, 18, 4, 8], [10, 18, 4, 8]]);
    ctx.fillStyle = wing;
    ctx.fillRect(-26, 0, 52, 10);
    ctx.fillStyle = body;
    ctx.fillRect(-10, -16, 20, 30);
    ctx.fillStyle = art.accent;
    ctx.fillRect(-18, -4, 5, 16);
    ctx.fillRect(13, -4, 5, 16);
    ctx.fillStyle = wing;
    ctx.fillRect(-3, -22, 6, 8);
  } else if (skinId === 'nova') {
    engines(ctx, engine, [[-7, 16, 3, 7], [7, 16, 3, 7]]);
    ctx.fillStyle = wing;
    poly(ctx, [[0, -4], [8, 2], [24, -2], [12, 10], [16, 18], [0, 10], [-16, 18], [-12, 10], [-24, -2], [-8, 2]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [7, -2], [5, 12], [0, 16], [-5, 12], [-7, -2]]);
  } else if (skinId === 'wraith') {
    engines(ctx, engine, [[0, 16, 4, 8]]);
    ctx.fillStyle = wing;
    poly(ctx, [[0, -6], [26, 4], [14, 16], [0, 6], [-14, 16], [-26, 4]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -18], [6, 0], [10, 14], [0, 8], [-10, 14], [-6, 0]]);
  } else if (skinId === 'helios') {
    engines(ctx, engine, [[-6, 17, 3, 7], [6, 17, 3, 7]]);
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = body;
    poly(ctx, [[0, -24], [6, -4], [5, 12], [0, 16], [-5, 12], [-6, -4]]);
    ctx.strokeStyle = art.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 18, 0, Math.PI * 2);
    ctx.stroke();
  } else if (skinId === 'bastion') {
    engines(ctx, engine, [[-9, 16, 3.5, 7], [9, 16, 3.5, 7]]);
    ctx.fillStyle = wing;
    poly(ctx, [[-4, -8], [22, -2], [26, 12], [10, 14], [-10, 14], [-26, 12], [-22, -2], [4, -8]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -18], [12, -6], [12, 12], [0, 16], [-12, 12], [-12, -6]]);
    ctx.fillStyle = art.accent;
    ctx.fillRect(-6, -2, 12, 8);
  } else if (skinId === 'comet') {
    ctx.strokeStyle = engine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(-4, 32);
    ctx.moveTo(0, 16);
    ctx.lineTo(4, 34);
    ctx.stroke();
    ctx.fillStyle = wing;
    poly(ctx, [[0, 0], [18, 10], [6, 8], [0, 12], [-6, 8], [-18, 10]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -22], [8, 2], [4, 16], [0, 20], [-4, 16], [-8, 2]]);
  } else {
    engines(ctx, engine, [[-7, 16, 3, 7], [7, 16, 3, 7]]);
    ctx.fillStyle = wing;
    poly(ctx, [[0, -2], [20, 12], [8, 8], [0, 4], [-8, 8], [-20, 12]]);
    ctx.fillStyle = body;
    poly(ctx, [[0, -20], [7, -4], [6, 14], [0, 18], [-6, 14], [-7, -4]]);
    ctx.fillStyle = wing;
    poly(ctx, [[-4, 8], [-8, 16], [-2, 12]]);
    poly(ctx, [[4, 8], [8, 16], [2, 12]]);
  }

  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.ellipse(0, -7, 3.2, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEnemy(ctx, type, x, y, scale = 1, flash = false) {
  const art = ENEMY_ART[type] || ENEMY_ART.skitter;
  const body = flash ? '#ffffff' : art.body;
  const trim = flash ? '#ffffff' : art.trim;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = body;

  if (type === 'skitter') {
    ctx.fillStyle = trim;
    [[-10, -4], [10, -4], [-12, 6], [12, 6]].forEach(([lx, ly]) => {
      ctx.fillRect(lx - 1, ly, 3, 8);
    });
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'lance') {
    poly(ctx, [[0, 20], [5, -4], [3, -20], [-3, -20], [-5, -4]]);
    ctx.fillStyle = trim;
    ctx.fillRect(-12, 2, 24, 3);
  } else if (type === 'dart') {
    poly(ctx, [[0, 16], [4, -8], [0, -18], [-4, -8]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, 4], [10, 10], [0, 8], [-10, 10]]);
  } else if (type === 'weaver') {
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(18, -2, 20, 10);
    ctx.quadraticCurveTo(8, 6, 0, 14);
    ctx.quadraticCurveTo(-8, 6, -20, 10);
    ctx.quadraticCurveTo(-18, -2, 0, 8);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.ellipse(0, 2, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'spiral') {
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0.2, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 8, Math.PI, Math.PI * 2.2);
    ctx.stroke();
  } else if (type === 'mine') {
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      ctx.stroke();
    }
  } else if (type === 'bulwark') {
    ctx.fillRect(-22, -12, 44, 24);
    ctx.fillStyle = trim;
    ctx.fillRect(-14, -6, 28, 8);
    ctx.fillStyle = body;
    ctx.fillRect(-26, -4, 6, 12);
    ctx.fillRect(20, -4, 6, 12);
  } else if (type === 'prism') {
    poly(ctx, [[0, -18], [16, 0], [0, 18], [-16, 0]]);
    ctx.fillStyle = trim;
    poly(ctx, [[0, -8], [7, 0], [0, 8], [-7, 0]]);
  } else if (type === 'hexwing') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? trim : body;
      ctx.fillRect(-3, -20, 6, 14);
      ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'howler') {
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    poly(ctx, [[-8, -8], [-14, -18], [-2, -10]]);
    poly(ctx, [[8, -8], [14, -18], [2, -10]]);
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.ellipse(0, 8, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'carrier') {
    ctx.fillRect(-26, -10, 52, 20);
    ctx.fillStyle = trim;
    ctx.fillRect(-10, -4, 20, 10);
    ctx.fillStyle = body;
    ctx.fillRect(-30, -4, 8, 12);
    ctx.fillRect(22, -4, 8, 12);
    ctx.fillStyle = '#fff4cc';
    ctx.fillRect(-16, -2, 4, 4);
    ctx.fillRect(12, -2, 4, 4);
  } else if (type === 'sentinel') {
    ctx.fillRect(-8, -16, 16, 28);
    ctx.fillStyle = trim;
    ctx.fillRect(-16, -4, 32, 10);
    ctx.fillStyle = body;
    poly(ctx, [[0, -22], [7, -14], [-7, -14]]);
  } else if (type === 'overseer') {
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'hydra') {
    [[-16, 4], [0, -6], [16, 4]].forEach(([hx, hy]) => {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(hx, hy + 2, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (type === 'queen') {
    ctx.fillStyle = trim;
    poly(ctx, [[-22, 4], [-8, -8], [0, 2], [8, -8], [22, 4], [10, 10], [-10, 10]]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 4, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    poly(ctx, [[-10, -10], [-6, -22], [0, -12], [6, -22], [10, -10]]);
  } else if (type === 'crown') {
    ctx.beginPath();
    ctx.arc(0, 6, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    poly(ctx, [[-20, -6], [-14, -24], [-6, -8], [0, -26], [6, -8], [14, -24], [20, -6]]);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 6, 30, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    poly(ctx, [[0, art.r], [art.r * 0.7, -art.r * 0.2], [0, -art.r], [-art.r * 0.7, -art.r * 0.2]]);
  }

  if (!['hydra', 'howler', 'overseer'].includes(type)) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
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

export function drawSkinIcon(canvas, skinId) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.floor(44 * dpr);
  canvas.height = Math.floor(44 * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, 44, 44);
  drawFighter(ctx, skinId, 22, 22, 0.85);
}

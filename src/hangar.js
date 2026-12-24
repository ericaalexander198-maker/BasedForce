// The hangar bay picture: the chosen fighter on the floor with everything equipped on it.
import { drawAttachedDrone, drawFighter } from './art.js';

const GUN_COLORS = {
  forward: '#b8ffff', triple: '#7af0ff', burst: '#ffe08a', cluster: '#ff9ad2',
  laser: '#5ad8ff', missile: '#ff9a4a', sonic: '#c9a6ff',
};

function poly(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawBay(ctx, w, h) {
  const horizon = h * 0.38;
  const wall = ctx.createLinearGradient(0, 0, 0, horizon);
  wall.addColorStop(0, '#0b1020');
  wall.addColorStop(1, '#27344a');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, horizon);
  // Closed hangar doors with ribs
  ctx.fillStyle = '#1b2638';
  ctx.fillRect(w * 0.18, h * 0.12, w * 0.64, horizon - h * 0.12);
  ctx.strokeStyle = 'rgba(140, 175, 210, 0.22)';
  ctx.lineWidth = 1;
  for (let x = w * 0.18; x <= w * 0.821; x += w * 0.08) line(ctx, x, h * 0.12, x, horizon);
  // Arched roof with trusses
  ctx.strokeStyle = '#55688a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, horizon * 0.62);
  ctx.quadraticCurveTo(w / 2, -h * 0.1, w, horizon * 0.62);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 10; i += 1) {
    const t = i / 10;
    const y = horizon * 0.62 * ((1 - t) ** 2 + t * t) - h * 0.2 * t * (1 - t);
    line(ctx, w * t, y, w * t, 0);
    line(ctx, w * t, y, w * (t + 0.1), 0);
  }
  // Floor
  const floor = ctx.createLinearGradient(0, horizon, 0, h);
  floor.addColorStop(0, '#2b3340');
  floor.addColorStop(1, '#141a24');
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  for (let i = -6; i <= 6; i += 1) line(ctx, w / 2 + i * w * 0.06, horizon, w / 2 + i * w * 0.2, h);
  for (let i = 1; i < 6; i += 1) line(ctx, 0, horizon + (h - horizon) * (i / 6) ** 1.6, w, horizon + (h - horizon) * (i / 6) ** 1.6);
  // Hazard strip in front of the doors
  for (let x = w * 0.12, i = 0; x < w * 0.88; x += 12, i += 1) {
    poly(ctx, [[x, horizon], [x + 12, horizon], [x + 7, horizon + 6], [x - 5, horizon + 6]], i % 2 ? '#1a1a1a' : '#f2b72c');
  }
  // Ceiling lamps and their light cones
  [0.22, 0.5, 0.78].forEach((at) => {
    const x = w * at;
    poly(ctx, [[x - 7, h * 0.09], [x + 7, h * 0.09], [x + w * 0.12, h], [x - w * 0.12, h]], 'rgba(190, 225, 255, 0.045)');
    ctx.fillStyle = '#e8f6ff';
    ctx.fillRect(x - 10, h * 0.08, 20, 5);
  });
  // Tool cabinet and fuel drums
  ctx.fillStyle = '#a23b32';
  ctx.fillRect(w * 0.035, horizon - 22, 34, 34);
  ctx.fillStyle = '#e8d9c8';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(w * 0.035 + 4, horizon - 16 + i * 9, 26, 2);
  [[0.9, 0], [0.945, 8]].forEach(([at, dy]) => {
    ctx.fillStyle = '#2f7d5a';
    ctx.fillRect(w * at - 9, horizon - 18 + dy, 18, 30);
    ctx.fillStyle = '#f2b72c';
    ctx.fillRect(w * at - 9, horizon - 8 + dy, 18, 4);
  });
}

// Weapon hardware bolted under the wings, different for each fire mode.
function drawPods(ctx, mode, color, tick) {
  [-1, 1].forEach((side) => {
    const x = side * 17;
    ctx.fillStyle = '#2b333d';
    ctx.fillRect(x - 3, -4, 6, 16);
    if (mode === 'missile') {
      ctx.fillStyle = '#e8ecf0';
      ctx.fillRect(x - 2, -10, 4, 16);
      poly(ctx, [[x - 2, -10], [x, -15], [x + 2, -10]], color);
    } else if (mode === 'laser') {
      ctx.fillStyle = color;
      ctx.fillRect(x - 1, -16, 2, 13);
    } else if (mode === 'sonic') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(x, -6, 3 + i * 3, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
      }
    } else {
      const barrels = mode === 'cluster' ? 3 : mode === 'triple' || mode === 'burst' ? 2 : 1;
      ctx.fillStyle = color;
      for (let i = 0; i < barrels; i += 1) ctx.fillRect(x - barrels * 1.5 + i * 3, -11, 2, 8);
    }
    ctx.globalAlpha = 0.6 + Math.sin(tick * 3) * 0.4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, 10, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function tag(ctx, text, x, y, color) {
  ctx.font = '700 10px system-ui, sans-serif';
  const width = ctx.measureText(text).width + 12;
  ctx.fillStyle = 'rgba(4, 10, 22, 0.82)';
  ctx.fillRect(x, y, width, 17);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 3, 17);
  ctx.fillStyle = '#eafaff';
  ctx.fillText(text, x + 8, y + 12);
}

export function drawHangarScene(canvas, loadout, skinId, fireMode, tick) {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth || 320;
  const h = canvas.clientHeight || 240;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBay(ctx, w, h);

  const ab = loadout.abilities || {};
  const color = GUN_COLORS[fireMode] || GUN_COLORS.forward;
  const cx = w / 2;
  const cy = h * 0.66;
  const s = Math.min(w / 190, h / 118);

  // Turntable
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 14 * s, 44 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = -tick * 6;
  ctx.stroke();
  ctx.setLineDash([]);

  if (loadout.wingmen) {
    [-1, 1].forEach((side) => drawFighter(ctx, skinId, cx + side * 66 * s, cy + 10 * s, s * 0.5));
  }

  ctx.save();
  ctx.translate(cx, cy);
  if (ab.afterburn > 0) {
    [-6, 6].forEach((x) => poly(ctx, [[(x - 3) * s, 20 * s], [(x + 3) * s, 20 * s], [x * s, (26 + ab.afterburn * 6 + Math.sin(tick * 9) * 2) * s]], 'rgba(255, 150, 40, 0.85)'));
  }
  drawFighter(ctx, skinId, 0, 0, s);
  ctx.scale(s, s);
  // Reinforced hull: one armor plate per level
  for (let i = 0; i < (ab.hull || 0); i += 1) {
    ctx.fillStyle = '#8d9aa8';
    ctx.fillRect(-6, -7 + i * 5, 12, 3.5);
    ctx.fillStyle = '#26303a';
    ctx.fillRect(-4.5, -6 + i * 5, 1.5, 1.5);
    ctx.fillRect(3, -6 + i * 5, 1.5, 1.5);
  }
  drawPods(ctx, fireMode, color, tick);
  if (ab.rapid > 0) {
    ctx.fillStyle = '#ffe14a';
    for (let i = 0; i < ab.rapid; i += 1) ctx.fillRect(-7 + i * 4, 14, 2.5, 4);
  }
  if (ab.magnet > 0) {
    ctx.strokeStyle = '#ff5ac8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -24, 4, Math.PI, 0);
    ctx.stroke();
  }
  if (ab.aegis > 0) {
    ctx.strokeStyle = 'rgba(109, 255, 176, 0.8)';
    ctx.lineWidth = 0.7 + ab.aegis * 0.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 + Math.sin(tick * 2), 32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // SAM drones hover above the wings
  const bob = Math.sin(tick * 2) * 2;
  const droneScale = Math.max(0.8, s * 0.55);
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(cx + side * 40 * s, cy - 18 * s + bob * side);
    ctx.scale(droneScale, droneScale);
    drawAttachedDrone(ctx, 0, 0);
    ctx.restore();
  });
  if (ab.repair > 0) {
    ctx.fillStyle = '#eafaff';
    ctx.fillRect(w - 30, h - 30, 20, 20);
    ctx.fillStyle = '#d93a3a';
    ctx.fillRect(w - 22, h - 27, 4, 14);
    ctx.fillRect(w - 27, h - 22, 14, 4);
  }

  const owned = [`${fireMode === 'forward' ? 'Forward' : fireMode[0].toUpperCase() + fireMode.slice(1)} gun`, `SAM Lv ${ab.sam || 0}`];
  if (loadout.wingmen) owned.push('Wingmen');
  if (loadout.quantum) owned.push('Quantum');
  if (loadout.allies) owned.push('Allies');
  owned.forEach((text, i) => tag(ctx, text, 8, h - 24 - i * 21, i === 0 ? color : '#00e5ff'));
}

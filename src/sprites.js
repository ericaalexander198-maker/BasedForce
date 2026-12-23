// Ships are painted once (with shading and a silhouette shadow), then stamped each frame.
import { drawEnemy, drawFighter } from './art.js';
import { isBossType, isGroundEnemyType } from './levels.js';

const cache = new Map();
let resolution = 1;

export function setSpriteResolution(value) {
  if (value === resolution) return;
  resolution = value;
  cache.clear();
}

export function clearSprites() {
  cache.clear();
}

function layer(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function tint(source, color) {
  const out = layer(source.width);
  const ctx = out.getContext('2d');
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  return out;
}

function bake(key, half, scale, paint) {
  let sprite = cache.get(key);
  if (sprite) return sprite;
  const size = Math.ceil(half * 2 * scale);
  const image = layer(Math.ceil(size * resolution));
  const ctx = image.getContext('2d');
  ctx.scale(resolution, resolution);
  paint(ctx, size / 2);
  // Light from the upper left, painted only over the hull.
  ctx.globalCompositeOperation = 'source-atop';
  const shade = ctx.createLinearGradient(size * 0.25, size * 0.2, size * 0.78, size * 0.8);
  shade.addColorStop(0, 'rgba(255,255,255,0.34)');
  shade.addColorStop(0.45, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,8,30,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);
  sprite = { image, size, shadow: tint(image, '#000000'), white: tint(image, '#ffffff') };
  cache.set(key, sprite);
  return sprite;
}

function stamp(ctx, sprite, image, x, y, scale = 1) {
  const size = sprite.size * scale;
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
}

function paintSprite(ctx, sprite, x, y, flash, altitude, strength = 0.6) {
  if (altitude) {
    ctx.globalAlpha = 0.24;
    stamp(ctx, sprite, sprite.shadow, x + altitude, y + altitude * 1.5, 0.82);
    ctx.globalAlpha = 1;
  }
  stamp(ctx, sprite, sprite.image, x, y);
  if (flash) {
    ctx.globalAlpha = strength;
    stamp(ctx, sprite, sprite.white, x, y);
    ctx.globalAlpha = 1;
  }
}

export function fighterSprite(ctx, skinId, x, y, scale, bank = 0, altitude = 18) {
  const sprite = bake(`f:${skinId}:${scale.toFixed(2)}`, 44, scale, (c, mid) => drawFighter(c, skinId, mid, mid, scale));
  if (!bank) {
    paintSprite(ctx, sprite, x, y, false, altitude);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.09);
  ctx.scale(1 - Math.abs(bank) * 0.2, 1);
  paintSprite(ctx, sprite, 0, 0, false, altitude);
  ctx.restore();
}

export function enemySprite(ctx, type, x, y, scale, flash) {
  const boss = isBossType(type);
  const half = boss ? 84 : 40;
  const sprite = bake(`e:${type}:${scale.toFixed(2)}`, half, scale, (c, mid) => drawEnemy(c, type, mid, mid, scale, false, false));
  const altitude = isGroundEnemyType(type) ? 0 : boss ? 28 : 16;
  paintSprite(ctx, sprite, x, y, flash, altitude, boss ? 0.22 : 0.6);
}

export function glow(color) {
  const key = `g:${color}`;
  let image = cache.get(key);
  if (image) return image;
  image = layer(64);
  const ctx = image.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.35, `${color}99`);
  gradient.addColorStop(1, `${color}00`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  cache.set(key, image);
  return image;
}

export function drawGlow(ctx, color, x, y, radius, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(glow(color), x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

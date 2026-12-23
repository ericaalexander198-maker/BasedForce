// Capped, recycled particles for sparks, fireballs, smoke, debris and shockwaves.
import { drawGlow } from './sprites.js';

const LIMITS = { low: 80, medium: 170, high: 260 };

export class Effects {
  constructor() {
    this.items = [];
    this.spare = [];
    this.quality = 'medium';
  }

  clear() {
    this.spare.push(...this.items);
    this.items.length = 0;
  }

  add(kind, x, y, vx, vy, life, size, color) {
    if (this.items.length >= (LIMITS[this.quality] || LIMITS.medium)) return;
    const p = this.spare.pop() || {};
    Object.assign(p, { kind, x, y, vx, vy, life, max: life, size, color });
    this.items.push(p);
  }

  sparks(x, y, color, count, speed = 150) {
    const n = this.quality === 'low' ? Math.ceil(count / 2) : count;
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random());
      this.add('spark', x, y, Math.cos(a) * v, Math.sin(a) * v, 0.18 + Math.random() * 0.22, 2, color);
    }
  }

  explode(x, y, size = 1) {
    this.add('flash', x, y, 0, 0, 0.14, 46 * size, '#fff6c8');
    this.add('ring', x, y, 0, 0, 0.36, 52 * size, '#ffe2a0');
    const rich = this.quality !== 'low';
    for (let i = 0; i < (rich ? 7 : 3); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = Math.random() * 60 * size;
      this.add('fire', x, y, Math.cos(a) * v, Math.sin(a) * v, 0.28 + Math.random() * 0.3, (12 + Math.random() * 14) * size, i % 2 ? '#ff7a1f' : '#ffc23a');
      if (rich && i % 2) this.add('smoke', x, y, Math.cos(a) * v * 0.6, Math.sin(a) * v * 0.6 + 24, 0.8 + Math.random() * 0.4, 12 * size, '#2b2a30');
    }
    for (let i = 0; i < (rich ? 7 : 3); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = (90 + Math.random() * 150) * Math.min(1.6, size);
      this.add('debris', x, y, Math.cos(a) * v, Math.sin(a) * v, 0.45 + Math.random() * 0.3, 2.5 + Math.random() * 3, '#3a3038');
    }
    this.sparks(x, y, '#ffe08a', 7, 190 * Math.min(1.6, size));
  }

  update(dt) {
    let keep = 0;
    for (const p of this.items) {
      p.life -= dt;
      if (p.life <= 0) {
        this.spare.push(p);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this.items[keep] = p;
      keep += 1;
    }
    this.items.length = keep;
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.items) {
      const t = p.life / p.max;
      ctx.globalCompositeOperation = p.kind === 'fire' || p.kind === 'flash' ? 'lighter' : 'source-over';
      if (p.kind === 'fire') drawGlow(ctx, p.color, p.x, p.y, p.size * (1.5 - t * 0.6), Math.min(1, t * 1.6));
      else if (p.kind === 'flash') drawGlow(ctx, p.color, p.x, p.y, p.size * (1.4 - t * 0.5), t);
      else if (p.kind === 'smoke') drawGlow(ctx, p.color, p.x, p.y, p.size * (2.4 - t * 1.4), t * 0.55);
      else {
        ctx.globalAlpha = Math.min(1, t * 1.5);
        if (p.kind === 'ring') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1 + t * 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.1 - t), 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'spark') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }
    }
    ctx.restore();
  }
}

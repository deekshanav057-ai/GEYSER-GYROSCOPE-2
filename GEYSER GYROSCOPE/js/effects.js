/**
 * G1264: GEYSER GYROSCOPE — Visual Effects & Pooled Particle Engine
 * Manages steam particles, embers, cyan gyro sparks, shockwave rings,
 * floating telemetry callouts, and camera screen shake without GC churn.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});

  const MAX_PARTICLES = 450;

  class EffectsManager {
    constructor() {
      this.particles = new Array(MAX_PARTICLES);
      for (let i = 0; i < MAX_PARTICLES; i++) {
        this.particles[i] = {
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          size: 4,
          endSize: 12,
          life: 0,
          maxLife: 1,
          alpha: 1,
          color: '#ffffff',
          type: 'steam',
          gravity: 0
        };
      }
      this.cursor = 0;
      this.rings = [];
      this.callouts = [];
      this.shakeMag = 0;
      this.shakeEnabled = true;
      this.flashAlpha = 0;
      this.flashColor = '#ff8a1f';
    }

    reset() {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        this.particles[i].active = false;
      }
      this.rings.length = 0;
      this.callouts.length = 0;
      this.shakeMag = 0;
      this.flashAlpha = 0;
    }

    spawn(opts) {
      // Find next slot in ring buffer
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;

      p.active = true;
      p.x = opts.x || 0;
      p.y = opts.y || 0;
      p.vx = opts.vx || 0;
      p.vy = opts.vy || 0;
      p.size = opts.size != null ? opts.size : 6;
      p.endSize = opts.endSize != null ? opts.endSize : p.size * 2;
      p.life = 0;
      p.maxLife = opts.maxLife || 0.9;
      p.alpha = opts.alpha != null ? opts.alpha : 0.7;
      p.color = opts.color || '#dce8f5';
      p.type = opts.type || 'steam';
      p.gravity = opts.gravity != null ? opts.gravity : 0;
    }

    emitSteamBurst(x, y, dirX, dirY, count = 10, color = '#dbe9f6') {
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 90;
        const spd = 80 + Math.random() * 170;
        this.spawn({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          vx: dirX * spd + spread,
          vy: dirY * spd - Math.random() * 45,
          size: 7 + Math.random() * 8,
          endSize: 24 + Math.random() * 18,
          maxLife: 0.55 + Math.random() * 0.45,
          alpha: 0.45,
          color,
          type: 'steam',
          gravity: -28
        });
      }
    }

    emitSparks(x, y, count = 12, color = '#00e5ff') {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 210;
        this.spawn({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          size: 2.5 + Math.random() * 2.5,
          endSize: 0.5,
          maxLife: 0.35 + Math.random() * 0.3,
          alpha: 0.95,
          color,
          type: 'spark',
          gravity: 340
        });
      }
    }

    emitEmber(x, y, color = '#ff8a1f') {
      this.spawn({
        x,
        y,
        vx: (Math.random() - 0.5) * 28,
        vy: -28 - Math.random() * 48,
        size: 2 + Math.random() * 2.5,
        endSize: 0.4,
        maxLife: 1.3 + Math.random() * 1.1,
        alpha: 0.85,
        color,
        type: 'ember',
        gravity: -8
      });
    }

    addRing(x, y, maxRadius, color = '#00e5ff', lineWidth = 3, duration = 0.55) {
      this.rings.push({
        x,
        y,
        r: 8,
        maxR: maxRadius,
        color,
        lineWidth,
        life: 0,
        maxLife: duration
      });
    }

    addCallout(x, y, text, color = '#00e5ff') {
      this.callouts.push({
        x,
        y,
        vy: -42,
        text,
        color,
        life: 0,
        maxLife: 1.15
      });
    }

    addShake(amount) {
      if (!this.shakeEnabled) return;
      this.shakeMag = Math.min(22, Math.max(this.shakeMag, amount));
    }

    addFlash(color = '#ff8a1f', alpha = 0.22) {
      this.flashColor = color;
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    update(dt) {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = this.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'steam') {
          p.vx *= 0.96;
          p.vy *= 0.97;
        }
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.life += dt;
        if (ring.life >= ring.maxLife) {
          this.rings.splice(i, 1);
        } else {
          const t = ring.life / ring.maxLife;
          ring.r = 8 + (ring.maxR - 8) * (1 - Math.pow(1 - t, 2));
        }
      }

      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life += dt;
        c.y += c.vy * dt;
        c.vy *= 0.95;
        if (c.life >= c.maxLife) {
          this.callouts.splice(i, 1);
        }
      }

      if (this.shakeMag > 0.1) {
        this.shakeMag *= Math.pow(0.015, dt);
      } else {
        this.shakeMag = 0;
      }

      if (this.flashAlpha > 0.005) {
        this.flashAlpha *= Math.pow(0.02, dt);
      } else {
        this.flashAlpha = 0;
      }
    }

    render(ctx) {
      // Particles
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = this.particles[i];
        if (!p.active) continue;
        const t = p.life / p.maxLife;
        const alpha = p.alpha * (1 - t);
        if (alpha <= 0.01) continue;

        const rad = p.size + (p.endSize - p.size) * t;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, rad), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Rings
      for (let i = 0; i < this.rings.length; i++) {
        const ring = this.rings[i];
        const t = ring.life / ring.maxLife;
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth * (1 - t * 0.6);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Floating Callouts
      ctx.save();
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.callouts.length; i++) {
        const c = this.callouts[i];
        const t = c.life / c.maxLife;
        ctx.globalAlpha = Math.max(0, 1 - t);
        ctx.fillStyle = '#080a0f';
        ctx.fillText(c.text, c.x + 1, c.y + 1);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
      }
      ctx.restore();
    }
  }

  G1264.Effects = new EffectsManager();
})(window);

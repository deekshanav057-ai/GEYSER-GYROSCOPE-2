/**
 * G1264: GEYSER GYROSCOPE — HTML5 Canvas Renderer
 * Renders parallax geothermal environments, dynamic lighting, water/lava reflections,
 * articulated tilting platforms, geysers, vents, crushers, Boss Core, and the Gyro-Rig.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.camX = 0;
      this.camY = 0;
      this.viewW = 1280;
      this.viewH = 720;
      this.scale = 1;
    }

    resize(width, height, dpr) {
      this.canvas.width = Math.max(1, Math.floor(width * dpr));
      this.canvas.height = Math.max(1, Math.floor(height * dpr));
      this.viewW = width;
      this.viewH = height;
      this.dpr = dpr;
      this.scale = Math.max(0.55, Math.min(1.35, height / G1264.WORLD_HEIGHT));
    }

    resetCamera(world) {
      if (!world || !world.rig) return;
      const logicalW = this.viewW / this.scale;
      this.camX = Math.max(0, Math.min(world.worldWidth - logicalW, world.rig.x - logicalW * 0.35));
      this.camY = 0;
    }

    render(world, effects, dt) {
      if (!world || !world.level) return;
      const ctx = this.ctx;
      const level = world.level;
      const theme = level.theme;

      const logicalW = this.viewW / this.scale;
      const logicalH = this.viewH / this.scale;

      // Smooth camera follow with forward lookahead
      const lookAhead = Math.max(-80, Math.min(140, world.rig.vx * 0.45));
      const targetCamX = Math.max(
        0,
        Math.min(Math.max(0, world.worldWidth - logicalW), world.rig.x + lookAhead - logicalW * 0.38)
      );
      this.camX += (targetCamX - this.camX) * Math.min(1, dt * 6.5);

      const shakeX = effects.shakeMag > 0 ? (Math.random() - 0.5) * effects.shakeMag * 2 : 0;
      const shakeY = effects.shakeMag > 0 ? (Math.random() - 0.5) * effects.shakeMag * 2 : 0;

      ctx.save();
      ctx.scale(this.dpr * this.scale, this.dpr * this.scale);

      // 1. Sky / Cavern Backdrop
      this._drawBackdrop(ctx, world, theme, logicalW, logicalH);

      ctx.save();
      ctx.translate(-this.camX + shakeX, -this.camY + shakeY);

      // 2. Temperature Zones (Level 4)
      this._drawTempZones(ctx, world);

      // 3. Steam Vents & Lift Shafts (behind platforms)
      this._drawVents(ctx, world);

      // 4. Basin Water / Lava & Reflections
      this._drawBasin(ctx, world, theme, logicalW);

      // 5. Geysers (warning indicators & erupting plumes)
      this._drawGeysers(ctx, world);

      // 6. Checkpoints & Boss Core
      this._drawCheckpoints(ctx, world);
      if (world.boss) {
        this._drawBossCore(ctx, world);
      }

      // 7. Platforms
      this._drawPlatforms(ctx, world);

      // 8. Moving Obstacles (Piston Crushers)
      this._drawObstacles(ctx, world);

      // 9. Player Gyro-Rig
      this._drawRig(ctx, world);

      // 10. Pressure Waves
      this._drawPressureWaves(ctx, world);

      // 11. Pooled Particle Effects & Callouts
      effects.render(ctx);

      ctx.restore();

      // Screen Flash Overlay (eruptions / phase shifts / boost)
      if (effects.flashAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = effects.flashAlpha;
        ctx.fillStyle = effects.flashColor;
        ctx.fillRect(0, 0, logicalW, logicalH);
        ctx.restore();
      }

      // Eruption Deadline Countdown Bar (Level 5)
      if (level.eruptionDeadline) {
        this._drawDeadlineBanner(ctx, world, logicalW);
      }

      // Thermal Cycle Tint Vignette
      if (world.tempPhase !== 'neutral') {
        ctx.save();
        const grad = ctx.createRadialGradient(
          logicalW * 0.5,
          logicalH * 0.5,
          logicalW * 0.28,
          logicalW * 0.5,
          logicalH * 0.5,
          logicalW * 0.72
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(
          1,
          world.tempPhase === 'hot' ? 'rgba(255, 75, 18, 0.22)' : 'rgba(0, 215, 255, 0.18)'
        );
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, logicalW, logicalH);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawBackdrop(ctx, world, theme, w, h) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, theme.skyTop);
      grad.addColorStop(1, theme.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Distant parallax industrial ridges & geothermal pipes
      this._drawParallaxLayer(ctx, this.camX * 0.18, w, h, theme.ridgeFar, 310, 85, 210);
      this._drawParallaxLayer(ctx, this.camX * 0.36, w, h, theme.ridgeNear, 390, 65, 160);

      // Industrial ceiling girders
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 2;
      const offset = -(this.camX * 0.5) % 240;
      for (let x = offset - 240; x < w + 240; x += 240) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 90, 95);
        ctx.lineTo(x + 180, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawParallaxLayer(ctx, scrollX, w, h, color, baseY, amp, step) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const startIdx = Math.floor(scrollX / step) - 1;
      const count = Math.ceil(w / step) + 3;
      for (let i = 0; i <= count; i++) {
        const idx = startIdx + i;
        const sx = idx * step - scrollX;
        const sy =
          baseY +
          Math.sin(idx * 1.35) * amp +
          Math.cos(idx * 0.65) * (amp * 0.45);
        ctx.lineTo(sx, sy);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawTempZones(ctx, world) {
      for (let i = 0; i < world.tempZones.length; i++) {
        const z = world.tempZones[i];
        const isHot = z.tempType === 'hot';
        const w = z.x2 - z.x1;
        const grad = ctx.createLinearGradient(0, 80, 0, world.basinY);
        grad.addColorStop(0, isHot ? 'rgba(255, 78, 18, 0.02)' : 'rgba(0, 215, 255, 0.02)');
        grad.addColorStop(0.5, isHot ? 'rgba(255, 78, 18, 0.14)' : 'rgba(0, 215, 255, 0.13)');
        grad.addColorStop(1, isHot ? 'rgba(255, 78, 18, 0.24)' : 'rgba(0, 215, 255, 0.22)');

        ctx.save();
        ctx.fillStyle = grad;
        ctx.fillRect(z.x1, 70, w, world.basinY - 70);

        ctx.strokeStyle = isHot ? 'rgba(255, 115, 45, 0.45)' : 'rgba(0, 229, 255, 0.45)';
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(z.x1, 70);
        ctx.lineTo(z.x1, world.basinY);
        ctx.moveTo(z.x2, 70);
        ctx.lineTo(z.x2, world.basinY);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = isHot ? '#ff9d5c' : '#6eeeff';
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(z.label, (z.x1 + z.x2) * 0.5, 108);
        ctx.restore();
      }
    }

    _drawVents(ctx, world) {
      for (let i = 0; i < world.vents.length; i++) {
        const v = world.vents[i];
        ctx.save();

        // Steam nozzle hardware
        ctx.fillStyle = '#313d52';
        ctx.strokeStyle = v.isLift ? '#00e5ff' : '#ff9f43';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(v.x - 20, v.y - 12, 40, 24, 5);
        ctx.fill();
        ctx.stroke();

        if (v.active) {
          const endX = v.x + v.dirX * v.range;
          const endY = v.y + v.dirY * v.range;
          const grad = ctx.createLinearGradient(v.x, v.y, endX, endY);
          if (v.isLift) {
            grad.addColorStop(0, 'rgba(0, 229, 255, 0.32)');
            grad.addColorStop(1, 'rgba(0, 229, 255, 0.03)');
          } else {
            grad.addColorStop(0, 'rgba(235, 244, 255, 0.42)');
            grad.addColorStop(1, 'rgba(235, 244, 255, 0.04)');
          }

          ctx.fillStyle = grad;
          if (v.dirY !== 0) {
            const topY = Math.min(v.y, endY);
            ctx.fillRect(v.x - v.width * 0.5, topY, v.width, Math.abs(endY - v.y));
          } else {
            const leftX = Math.min(v.x, endX);
            ctx.fillRect(leftX, v.y - v.width * 0.5, Math.abs(endX - v.x), v.width);
          }

          // Animated flow chevrons
          ctx.strokeStyle = v.isLift ? 'rgba(0, 229, 255, 0.68)' : 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 2;
          const steps = 4;
          const shift = (world.time * 1.8) % 1;
          for (let s = 0; s < steps; s++) {
            const frac = (s + shift) / steps;
            const cx = v.x + v.dirX * v.range * frac;
            const cy = v.y + v.dirY * v.range * frac;
            ctx.beginPath();
            if (v.dirY < 0) {
              ctx.moveTo(cx - 12, cy + 7);
              ctx.lineTo(cx, cy - 5);
              ctx.lineTo(cx + 12, cy + 7);
            } else if (v.dirX !== 0) {
              const sgn = Math.sign(v.dirX);
              ctx.moveTo(cx - 7 * sgn, cy - 12);
              ctx.lineTo(cx + 5 * sgn, cy);
              ctx.lineTo(cx - 7 * sgn, cy + 12);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    _drawBasin(ctx, world, theme, logicalW) {
      const surfaceY = world.boss && world.boss.stage === 3 ? Math.min(world.basinY, world.boss.magmaRiseY) : world.basinY;
      const left = Math.max(0, this.camX - 100);
      const right = Math.min(world.worldWidth + 100, this.camX + logicalW + 150);
      const width = right - left;

      ctx.save();

      // Surface glow
      const glowGrad = ctx.createLinearGradient(0, surfaceY - 40, 0, surfaceY + 25);
      glowGrad.addColorStop(0, 'rgba(0,0,0,0)');
      glowGrad.addColorStop(
        1,
        world.level.basinType === 'lava' ? 'rgba(255, 80, 15, 0.38)' : 'rgba(0, 210, 255, 0.25)'
      );
      ctx.fillStyle = glowGrad;
      ctx.fillRect(left, surfaceY - 40, width, 65);

      // Liquid body with wave crest
      const liqGrad = ctx.createLinearGradient(0, surfaceY, 0, 760);
      liqGrad.addColorStop(0, theme.waterTop);
      liqGrad.addColorStop(1, theme.waterBot);
      ctx.fillStyle = liqGrad;

      ctx.beginPath();
      ctx.moveTo(left, 760);
      for (let x = left; x <= right; x += 24) {
        const wave =
          Math.sin(x * 0.025 + world.time * 2.8) * 4 +
          Math.cos(x * 0.06 - world.time * 1.9) * 2.2;
        ctx.lineTo(x, surfaceY + wave);
      }
      ctx.lineTo(right, 760);
      ctx.closePath();
      ctx.fill();

      // Bright surface crest line
      ctx.strokeStyle =
        world.level.basinType === 'lava' ? 'rgba(255, 195, 75, 0.8)' : 'rgba(130, 240, 255, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = left; x <= right; x += 24) {
        const wave =
          Math.sin(x * 0.025 + world.time * 2.8) * 4 +
          Math.cos(x * 0.06 - world.time * 1.9) * 2.2;
        if (x === left) ctx.moveTo(x, surfaceY + wave);
        else ctx.lineTo(x, surfaceY + wave);
      }
      ctx.stroke();

      // Water/Lava reflections beneath active geysers and rig
      for (let i = 0; i < world.geysers.length; i++) {
        const g = world.geysers[i];
        if (g.state !== 'idle') {
          const refAlpha = g.state === 'erupting' ? 0.35 : 0.16;
          ctx.fillStyle =
            world.level.basinType === 'lava'
              ? `rgba(255, 175, 60, ${refAlpha})`
              : `rgba(170, 245, 255, ${refAlpha})`;
          for (let r = 0; r < 5; r++) {
            const ry = surfaceY + 10 + r * 11;
            const rw = g.width * (0.9 - r * 0.12) + Math.sin(world.time * 6 + r) * 6;
            ctx.fillRect(g.x - rw * 0.5, ry, rw, 4);
          }
        }
      }

      ctx.restore();
    }

    _drawGeysers(ctx, world) {
      const isLava = world.level.basinType === 'lava';
      for (let i = 0; i < world.geysers.length; i++) {
        const g = world.geysers[i];
        ctx.save();

        // Vent cone on basin floor
        ctx.fillStyle = '#1f2530';
        ctx.beginPath();
        ctx.moveTo(g.x - g.width * 0.65, g.y + 10);
        ctx.lineTo(g.x - g.width * 0.38, g.y - 12);
        ctx.lineTo(g.x + g.width * 0.38, g.y - 12);
        ctx.lineTo(g.x + g.width * 0.65, g.y + 10);
        ctx.closePath();
        ctx.fill();

        // Warning countdown ring & pulsing glow
        if (g.state === 'warning') {
          const pulse = 0.5 + 0.5 * Math.sin(world.time * 18);
          ctx.strokeStyle = isLava ? '#ffaa2b' : '#00e5ff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(g.x, g.y - 34, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * g.warnProgress);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 138, 31, ${0.25 + pulse * 0.45})`;
          ctx.beginPath();
          ctx.arc(g.x, g.y - 34, 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffb347';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('!', g.x, g.y - 30);
        }

        // Erupting geyser jet
        if (g.state === 'erupting' && g.currentHeight > 5) {
          const h = g.currentHeight;
          const grad = ctx.createLinearGradient(g.x, g.y, g.x, g.y - h);
          if (isLava) {
            grad.addColorStop(0, 'rgba(255, 220, 100, 0.95)');
            grad.addColorStop(0.5, 'rgba(255, 95, 20, 0.85)');
            grad.addColorStop(1, 'rgba(255, 60, 10, 0.15)');
          } else {
            grad.addColorStop(0, 'rgba(215, 250, 255, 0.92)');
            grad.addColorStop(0.55, 'rgba(95, 215, 255, 0.72)');
            grad.addColorStop(1, 'rgba(235, 248, 255, 0.12)');
          }

          ctx.fillStyle = grad;
          const jitter = Math.sin(world.time * 32 + i) * 3;
          ctx.beginPath();
          ctx.moveTo(g.x - g.width * 0.42, g.y);
          ctx.lineTo(g.x - g.width * 0.25 + jitter, g.y - h);
          ctx.lineTo(g.x + g.width * 0.25 + jitter, g.y - h);
          ctx.lineTo(g.x + g.width * 0.42, g.y);
          ctx.closePath();
          ctx.fill();

          // White-hot core column
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(g.x - g.width * 0.12, g.y - h * 0.88, g.width * 0.24, h * 0.88);
        }

        ctx.restore();
      }
    }

    _drawCheckpoints(ctx, world) {
      for (let i = 0; i < world.checkpoints.length; i++) {
        const cp = world.checkpoints[i];
        ctx.save();
        const color = cp.reached ? '#2ee59d' : '#ffaa2b';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y + 14);
        ctx.lineTo(cp.x, cp.y - 54);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y - 58, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cp.reached ? 'SYNCED' : cp.label, cp.x, cp.y - 72);
        ctx.restore();
      }
    }

    _drawBossCore(ctx, world) {
      const b = world.boss;
      ctx.save();
      ctx.translate(b.coreX, b.coreY);

      // Energy tether beam down to Boss Pad
      ctx.strokeStyle = b.stabilized ? 'rgba(46, 229, 157, 0.65)' : 'rgba(255, 138, 31, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 45);
      ctx.lineTo(0, 150);
      ctx.stroke();

      // Tilting outer gimbal
      ctx.save();
      ctx.rotate(b.coreTilt);
      ctx.strokeStyle = Math.abs(b.coreTilt) > 0.24 ? '#ff3e55' : '#ffaa2b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();

      // Inner spinning rotor
      ctx.rotate(b.coreAngle);
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
        ctx.stroke();
      }
      ctx.restore();

      // Core orb
      ctx.fillStyle = b.stabilized ? '#2ee59d' : '#ff8a1f';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      // Core Charge Progress Arc
      ctx.strokeStyle = '#2ee59d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 68, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (b.charge / 100));
      ctx.stroke();

      ctx.fillStyle = '#eef3fb';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        b.stabilized ? 'CORE STABILIZED!' : `CORE CHARGE ${Math.round(b.charge)}%`,
        0,
        -80
      );
      ctx.restore();

      // Containment Laser Wall blocking Stage 3 until Core reaches 100%
      if (!b.extractionUnlocked) {
        ctx.save();
        const bx = b.coreX + 150;
        ctx.strokeStyle = '#ff3e55';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(bx, 180);
        ctx.lineTo(bx, 480);
        ctx.stroke();
        ctx.fillStyle = '#ff7a8a';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LOCKED UNTIL CORE 100%', bx, 170);
        ctx.restore();
      }
    }

    _drawPlatforms(ctx, world) {
      for (let i = 0; i < world.platforms.length; i++) {
        const p = world.platforms[i];
        ctx.save();

        // Hydraulic support pillar beneath platform
        ctx.strokeStyle = 'rgba(130, 150, 175, 0.25)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, world.basinY + 20);
        ctx.stroke();

        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        const hw = p.w * 0.5;
        const hh = p.h * 0.5;

        // Platform metallic chassis
        const bodyGrad = ctx.createLinearGradient(0, -hh, 0, hh);
        if (p.isFinish) {
          bodyGrad.addColorStop(0, '#1c4d3e');
          bodyGrad.addColorStop(1, '#0f2822');
        } else if (p.submergeWarn > 0) {
          bodyGrad.addColorStop(0, '#5a2b1f');
          bodyGrad.addColorStop(1, '#2b120e');
        } else {
          bodyGrad.addColorStop(0, '#334057');
          bodyGrad.addColorStop(1, '#1b2230');
        }

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, p.w, p.h, 5);
        ctx.fill();

        // Top rail LED strip
        let ledColor = '#00e5ff';
        if (p.isFinish) {
          ledColor = '#2ee59d';
        } else if (p.submergeWarn > 0) {
          ledColor = Math.sin(world.time * 24) > 0 ? '#ff3e55' : '#ffaa2b';
        } else if (p.tiltable) {
          const deg = Math.abs((p.angle * 180) / Math.PI);
          if (deg > 18) ledColor = '#ff3e55';
          else if (deg > 10) ledColor = '#ffaa2b';
        }

        ctx.fillStyle = ledColor;
        ctx.fillRect(-hw + 4, -hh, p.w - 8, 3.5);

        ctx.strokeStyle = 'rgba(200, 220, 245, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-hw, -hh, p.w, p.h);

        // Central pivot bearing
        if (p.tiltable) {
          ctx.fillStyle = '#131823';
          ctx.strokeStyle = ledColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Finish Extraction Beacon
        if (p.isFinish) {
          const beamGrad = ctx.createLinearGradient(0, -hh, 0, -240);
          beamGrad.addColorStop(0, 'rgba(46, 229, 157, 0.34)');
          beamGrad.addColorStop(1, 'rgba(46, 229, 157, 0)');
          ctx.fillStyle = beamGrad;
          ctx.fillRect(-46, -240, 92, 240 - hh);

          ctx.fillStyle = '#2ee59d';
          ctx.font = 'bold 12px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('EXTRACTION DOCK', 0, -28);
        }

        // Dual Gyro Platform Indicator (Level 6)
        if (p.gyroTag) {
          const isLinked = world.activeGyroTarget === p.gyroTag;
          const tagColor = p.gyroTag === 'alpha' ? '#00e5ff' : '#ffaa2b';
          ctx.fillStyle = isLinked ? tagColor : 'rgba(180,195,215,0.65)';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            `${p.gyroTag.toUpperCase()} ${Math.round(p.targetStability)}%${isLinked ? ' [LINKED]' : ''}`,
            0,
            hh + 16
          );
          if (isLinked) {
            ctx.strokeStyle = tagColor;
            ctx.lineWidth = 2;
            ctx.strokeRect(-hw - 3, -hh - 3, p.w + 6, p.h + 6);
          }
        }

        ctx.restore();
      }
    }

    _drawObstacles(ctx, world) {
      for (let i = 0; i < world.obstacles.length; i++) {
        const o = world.obstacles[i];
        ctx.save();

        // Rail track line
        ctx.strokeStyle = 'rgba(255, 138, 31, 0.24)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (o.axis === 'y') {
          ctx.moveTo(o.baseX, o.baseY - o.amp - o.h * 0.5);
          ctx.lineTo(o.baseX, o.baseY + o.amp + o.h * 0.5);
        } else {
          ctx.moveTo(o.baseX - o.amp - o.w * 0.5, o.baseY);
          ctx.lineTo(o.baseX + o.amp + o.w * 0.5, o.baseY);
        }
        ctx.stroke();

        // Crusher block
        ctx.fillStyle = '#2c2228';
        ctx.strokeStyle = '#ff5733';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(o.x - o.w * 0.5, o.y - o.h * 0.5, o.w, o.h, 6);
        ctx.fill();
        ctx.stroke();

        // Hazard stripes
        ctx.fillStyle = 'rgba(255, 170, 43, 0.65)';
        ctx.fillRect(o.x - o.w * 0.35, o.y - 4, o.w * 0.7, 8);
        ctx.restore();
      }
    }

    _drawRig(ctx, world) {
      const rig = world.rig;
      ctx.save();
      ctx.translate(rig.x, rig.y);

      // Boost energy shield aura
      if (rig.boostTimer > 0) {
        const pulse = 0.7 + 0.3 * Math.sin(world.time * 24);
        ctx.strokeStyle = `rgba(0, 229, 255, ${0.65 * pulse})`;
        ctx.fillStyle = `rgba(0, 229, 255, ${0.14 * pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, rig.radius + 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Stability ring arc around rig
      const stabFrac = rig.stability / 100;
      const stabColor =
        rig.stability > 55 ? '#00e5ff' : rig.stability > 28 ? '#ffaa2b' : '#ff3e55';
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, rig.radius + 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = stabColor;
      ctx.beginPath();
      ctx.arc(0, 0, rig.radius + 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * stabFrac);
      ctx.stroke();

      // Gimbal frame (precesses with A/D input)
      ctx.save();
      ctx.rotate(rig.gimbalAngle);

      // Outer chassis housing
      ctx.fillStyle = '#252f42';
      ctx.strokeStyle = rig.heat > 80 ? '#ff4e2a' : '#8fa5c4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, rig.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spinning Gyroscope Flywheel
      ctx.save();
      ctx.rotate(rig.rotorAngle);
      ctx.strokeStyle = '#ff9d2e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, rig.radius - 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (rig.radius - 6), Math.sin(a) * (rig.radius - 6));
        ctx.stroke();
      }
      ctx.restore();

      // Glowing inner core
      const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 9);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.5, rig.heat > 80 ? '#ff6b35' : '#00e5ff');
      coreGrad.addColorStop(1, 'rgba(0, 120, 160, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Bottom stabilizer skids
      ctx.fillStyle = '#cfd8e8';
      ctx.fillRect(-14, rig.radius - 3, 28, 4);

      ctx.restore();
    }

    _drawPressureWaves(ctx, world) {
      for (let i = 0; i < world.pressureWaves.length; i++) {
        const w = world.pressureWaves[i];
        ctx.save();
        const grad = ctx.createLinearGradient(w.x - w.width, 0, w.x + w.width, 0);
        grad.addColorStop(0, 'rgba(255, 138, 31, 0)');
        grad.addColorStop(0.5, 'rgba(255, 168, 60, 0.45)');
        grad.addColorStop(1, 'rgba(255, 138, 31, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(w.x - w.width, 0, w.width * 2, world.basinY);

        ctx.strokeStyle = '#ffcf70';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(w.x, 40);
        ctx.lineTo(w.x, world.basinY);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawDeadlineBanner(ctx, world, logicalW) {
      const rem = Math.max(0, world.level.eruptionDeadline - world.time);
      ctx.save();
      ctx.fillStyle = rem < 15 ? 'rgba(255, 62, 85, 0.88)' : 'rgba(255, 138, 31, 0.85)';
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`CORRIDOR LOCKDOWN IN ${rem.toFixed(1)}s`, logicalW * 0.5, 95);
      ctx.restore();
    }
  }

  /**
   * Renders live miniature gyroscope dial inside HUD
   */
  function drawHudGyroDial(canvas, rig) {
    if (!canvas || !rig) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.41;

    ctx.clearRect(0, 0, w, h);

    // Outer casing
    ctx.strokeStyle = 'rgba(145, 165, 195, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Platform tilt horizon needle
    const platAngle = rig.currentPlatform ? rig.currentPlatform.angle : 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(platAngle);
    ctx.strokeStyle = Math.abs(platAngle) > 0.28 ? '#ff3e55' : '#ffaa2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r + 2, 0);
    ctx.lineTo(r - 2, 0);
    ctx.stroke();
    ctx.restore();

    // Spinning rotor spokes
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rig.rotorAngle);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draws an illustrative procedural thumbnail preview for each level card
   */
  function drawLevelThumbnail(canvas, levelDef) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const t = levelDef.theme;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, t.skyTop);
    sky.addColorStop(1, t.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Water / Lava strip
    const liq = ctx.createLinearGradient(0, h * 0.78, 0, h);
    liq.addColorStop(0, t.waterTop);
    liq.addColorStop(1, t.waterBot);
    ctx.fillStyle = liq;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);

    // Scale platforms into preview
    const sx = w / (levelDef.worldWidth || 2400);
    const sy = h / 720;

    ctx.fillStyle = t.accent;
    for (let i = 0; i < levelDef.geysers.length; i++) {
      const g = levelDef.geysers[i];
      ctx.globalAlpha = 0.35;
      ctx.fillRect(g.x * sx - 3, h * 0.78 - g.maxHeight * sy * 0.7, 6, g.maxHeight * sy * 0.7);
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < levelDef.platforms.length; i++) {
      const p = levelDef.platforms[i];
      ctx.fillStyle = p.isFinish ? '#2ee59d' : '#8ea4c8';
      ctx.fillRect((p.x - p.w * 0.5) * sx, p.y * sy, Math.max(8, p.w * sx), 4);
    }

    if (levelDef.boss) {
      ctx.strokeStyle = '#ffaa2b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(levelDef.boss.coreX * sx, levelDef.boss.coreY * sy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  G1264.GameRenderer = GameRenderer;
  G1264.drawHudGyroDial = drawHudGyroDial;
  G1264.drawLevelThumbnail = drawLevelThumbnail;
})(window);

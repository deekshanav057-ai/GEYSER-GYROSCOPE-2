/**
 * G1264: GEYSER GYROSCOPE — Physics & Simulation Engine
 * Pure delta-time simulation separated from rendering.
 * Handles gyroscope momentum, precession counter-torque, tilting platform dynamics,
 * temperature cycles, steam vents/lifts, geyser eruptions, pressure waves, and collisions.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});

  const WORLD_HEIGHT = 720;
  const BASIN_SURFACE_Y = 642;
  const GRAVITY = 820;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class PhysicsWorld {
    constructor() {
      this.level = null;
      this.time = 0;
      this.worldWidth = 2200;
      this.worldHeight = WORLD_HEIGHT;
      this.basinY = BASIN_SURFACE_Y;

      this.rig = null;
      this.platforms = [];
      this.geysers = [];
      this.vents = [];
      this.obstacles = [];
      this.tempZones = [];
      this.pressureWaves = [];
      this.checkpoints = [];

      // Environment telemetry
      this.temperature = 215;
      this.tempPhase = 'neutral'; // 'neutral' | 'hot' | 'cold'
      this.pressureLevel = 0.25;
      this.nextWaveTimer = 0;
      this.nextJoltTimer = 0;

      // Dual-target state (Level 6)
      this.activeGyroTarget = 'alpha'; // 'alpha' | 'beta'
      this.dualTargets = { alpha: 100, beta: 100 };

      // Boss state (Level 8)
      this.boss = null;

      // Failure & scoring metrics
      this.hazardHits = 0;
      this.criticalWarnings = 0;
      this.failReason = '';
      this.completed = false;
    }

    loadLevel(levelDef) {
      this.level = levelDef;
      this.time = 0;
      this.worldWidth = levelDef.worldWidth || 2200;
      this.worldHeight = WORLD_HEIGHT;
      this.basinY = levelDef.basinY || BASIN_SURFACE_Y;

      this.rig = {
        x: levelDef.start.x,
        y: levelDef.start.y,
        vx: 0,
        vy: 0,
        radius: 22,
        gyroPower: 55,
        rpm: 6600,
        targetRpm: 6600,
        rotorAngle: 0,
        gimbalAngle: 0,
        stability: 100,
        boostCharge: 100,
        boostTimer: 0,
        heat: 20,
        onGround: false,
        currentPlatform: null,
        coyoteGlide: 0,
        inSteamLift: false,
        hitCooldown: 0,
        maxXReached: levelDef.start.x
      };

      this.platforms = (levelDef.platforms || []).map((p, idx) => ({
        id: p.id || `plat_${idx}`,
        x: p.x,
        y: p.y,
        baseX: p.x,
        baseY: p.y,
        prevX: p.x,
        prevY: p.y,
        dx: 0,
        dy: 0,
        w: p.w,
        h: p.h || 22,
        tiltable: p.tiltable !== false,
        angle: p.initialAngle || 0,
        angVel: 0,
        maxAngle: p.maxAngle || 0.56,
        stiffness: p.stiffness || 2.6,
        damping: p.damping || 2.2,
        moveAxis: p.moveAxis || null,
        moveAmp: p.moveAmp || 0,
        moveSpeed: p.moveSpeed || 0,
        movePhase: p.movePhase || 0,
        joltAmp: p.joltAmp || 0,
        joltSpeed: p.joltSpeed || 1.2,
        joltPhase: p.joltPhase || 0,
        submergeCycle: p.submergeCycle || 0,
        submergePhase: p.submergePhase || 0,
        submergeDuration: p.submergeDuration || 2.4,
        submerged: false,
        submergeWarn: 0,
        gyroTag: p.gyroTag || null,
        targetStability: 100,
        isFinish: Boolean(p.isFinish),
        isStart: Boolean(p.isStart),
        isBossPad: Boolean(p.isBossPad),
        narrow: Boolean(p.narrow)
      }));

      this.geysers = (levelDef.geysers || []).map((g, idx) => ({
        id: `geyser_${idx}`,
        x: g.x,
        y: g.y != null ? g.y : this.basinY,
        width: g.width || 48,
        maxHeight: g.maxHeight || 360,
        cyclePeriod: g.cyclePeriod || 6.0,
        warnTime: g.warnTime || 1.8,
        activeTime: g.activeTime || 1.6,
        phase: g.phase || 0,
        state: 'idle',
        warnProgress: 0,
        currentHeight: 0,
        justErupted: false
      }));

      this.vents = (levelDef.vents || []).map((v, idx) => ({
        id: `vent_${idx}`,
        x: v.x,
        y: v.y,
        dirX: v.dirX || 0,
        dirY: v.dirY != null ? v.dirY : -1,
        range: v.range || 200,
        width: v.width || 56,
        cyclePeriod: v.cyclePeriod || 4.5,
        activeTime: v.activeTime || 2.2,
        phase: v.phase || 0,
        force: v.force || 340,
        torque: v.torque || 0.9,
        isLift: Boolean(v.isLift),
        active: false,
        justActivated: false
      }));

      this.obstacles = (levelDef.obstacles || []).map((o, idx) => ({
        id: `obs_${idx}`,
        x: o.x,
        y: o.y,
        baseX: o.x,
        baseY: o.y,
        w: o.w || 42,
        h: o.h || 72,
        axis: o.axis || 'y',
        amp: o.amp || 80,
        speed: o.speed || 1.6,
        phase: o.phase || 0
      }));

      this.tempZones = (levelDef.tempZones || []).map((z) => ({ ...z }));
      this.checkpoints = (levelDef.checkpoints || []).map((c) => ({
        ...c,
        reached: false
      }));

      this.pressureWaves = [];
      this.nextWaveTimer = levelDef.waveInterval || 0;
      this.nextJoltTimer = levelDef.randomJoltInterval || 0;

      this.temperature = 215;
      this.tempPhase = 'neutral';
      this.pressureLevel = 0.25;

      this.activeGyroTarget = 'alpha';
      this.dualTargets = { alpha: 100, beta: 100 };

      if (levelDef.boss) {
        this.boss = {
          active: false,
          stabilized: false,
          stage: 1, // 1 = approach, 2 = core stabilize, 3 = extraction dash
          charge: 0,
          waveCount: 0,
          coreX: levelDef.boss.coreX,
          coreY: levelDef.boss.coreY,
          coreAngle: 0,
          coreTilt: 0,
          coreTiltVel: 0,
          surgeTimer: 2.2,
          magmaRiseY: this.basinY + 60,
          extractionUnlocked: false
        };
      } else {
        this.boss = null;
      }

      this.hazardHits = 0;
      this.criticalWarnings = 0;
      this.failReason = '';
      this.completed = false;
    }

    triggerBoost() {
      const rig = this.rig;
      if (!rig || this.completed || this.failReason) return false;
      if (rig.boostCharge < 35 || rig.boostTimer > 0.25) return false;

      rig.boostCharge = Math.max(0, rig.boostCharge - 45);
      rig.boostTimer = 1.65;
      rig.stability = Math.min(100, rig.stability + 12);
      if (!rig.onGround) {
        rig.vy = Math.min(rig.vy, -140);
      }

      // Snap current platform & dual active platform toward level
      if (rig.currentPlatform && rig.currentPlatform.tiltable) {
        rig.currentPlatform.angVel -= rig.currentPlatform.angle * 5.2;
        rig.currentPlatform.angle *= 0.35;
      }
      if (this.level && this.level.hasDualGyro) {
        for (let i = 0; i < this.platforms.length; i++) {
          const p = this.platforms[i];
          if (p.gyroTag === this.activeGyroTarget) {
            p.angle *= 0.3;
            p.angVel = 0;
            p.targetStability = Math.min(100, p.targetStability + 18);
          }
        }
      }
      if (this.boss && this.boss.stage === 2) {
        this.boss.coreTilt *= 0.3;
        this.boss.coreTiltVel = 0;
      }
      return true;
    }

    switchGyroTarget() {
      if (!this.level || !this.level.hasDualGyro) return null;
      this.activeGyroTarget = this.activeGyroTarget === 'alpha' ? 'beta' : 'alpha';
      return this.activeGyroTarget;
    }

    step(dt, input, callbacks) {
      if (this.completed || this.failReason) return;
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;

      const rig = this.rig;
      if (rig.hitCooldown > 0) rig.hitCooldown = Math.max(0, rig.hitCooldown - clampedDt);
      if (rig.boostTimer > 0) rig.boostTimer = Math.max(0, rig.boostTimer - clampedDt);

      // 1. Update Temperature Cycle & Zones
      this._updateTemperature(clampedDt, callbacks);

      // 2. Update Gyroscope Power, RPM, Heat & Boost Charge
      this._updateGyroControls(clampedDt, input);

      // 3. Update Platforms (motion, submerge, tilt, dual-targets)
      this._updatePlatforms(clampedDt, input);

      // 4. Update Geysers, Steam Vents, Moving Obstacles & Pressure Waves
      this._updateGeysers(clampedDt, callbacks);
      this._updateVents(clampedDt, callbacks);
      this._updateObstacles(clampedDt);
      this._updatePressureWaves(clampedDt, callbacks);
      this._updateRandomJolts(clampedDt, callbacks);

      // 5. Update Rig Movement, Platform Adhesion & Collisions
      this._updateRigPhysics(clampedDt, input, callbacks);

      // 6. Boss Sequence (Level 8)
      if (this.boss) {
        this._updateBoss(clampedDt, input, callbacks);
      }

      // 7. Check Checkpoints & Win/Lose Conditions
      this._evaluateWinLose(clampedDt, callbacks);
    }

    _updateTemperature(dt, callbacks) {
      const rig = this.rig;
      let targetPhase = 'neutral';
      let targetTemp = 215;

      // Check local zone override first (Level 4)
      let inZone = false;
      for (let i = 0; i < this.tempZones.length; i++) {
        const z = this.tempZones[i];
        if (rig.x >= z.x1 && rig.x <= z.x2) {
          targetPhase = z.tempType;
          targetTemp = z.tempType === 'hot' ? 410 : 120;
          inZone = true;
          break;
        }
      }

      // Global thermal cycle if enabled
      if (!inZone && this.level.tempCyclePeriod > 0) {
        const half = this.level.tempCyclePeriod * 0.5;
        const t = this.time % this.level.tempCyclePeriod;
        if (t < half) {
          targetPhase = 'hot';
          targetTemp = 395 + Math.sin((t / half) * Math.PI) * 35;
        } else {
          targetPhase = 'cold';
          targetTemp = 145 - Math.sin(((t - half) / half) * Math.PI) * 35;
        }
      }

      if (targetPhase !== this.tempPhase && this.time > 0.2) {
        this.tempPhase = targetPhase;
        if (callbacks && callbacks.onPhaseShift) {
          callbacks.onPhaseShift(targetPhase);
        }
      } else {
        this.tempPhase = targetPhase;
      }

      this.temperature = lerp(this.temperature, targetTemp, dt * 2.2);

      // Heat management on the Gyro-Rig
      if (this.tempPhase === 'hot') {
        if (rig.gyroPower > 76) {
          rig.heat = clamp(rig.heat + (rig.gyroPower - 70) * 0.62 * dt, 0, 100);
        } else {
          rig.heat = clamp(rig.heat - 14 * dt, 0, 100);
        }
      } else if (this.tempPhase === 'cold') {
        rig.heat = clamp(rig.heat - 26 * dt, 0, 100);
      } else {
        rig.heat = clamp(rig.heat - 18 * dt, 0, 100);
      }

      if (rig.heat >= 95 && rig.boostTimer <= 0) {
        rig.stability -= 9 * dt;
      }
    }

    _updateGyroControls(dt, input) {
      const rig = this.rig;

      // W / S throttle gyroPower
      const pwrRate = 58;
      if (input.up) rig.gyroPower += pwrRate * dt;
      if (input.down) rig.gyroPower -= pwrRate * dt;
      rig.gyroPower = clamp(rig.gyroPower, 15, 100);

      // Cold phase resists low power; Boost overdrives RPM
      const coldPenalty = this.tempPhase === 'cold' && rig.gyroPower < 48 ? 0.72 : 1.0;
      const boostBonus = rig.boostTimer > 0 ? 2800 : 0;
      rig.targetRpm = rig.gyroPower * 115 * coldPenalty + boostBonus;
      rig.rpm = lerp(rig.rpm, rig.targetRpm, dt * 4.5);

      rig.rotorAngle += (rig.rpm / 60) * 0.14 * dt;

      // Gimbal precession visual & counter-torque angle
      const targetGimbal = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      rig.gimbalAngle = lerp(rig.gimbalAngle, targetGimbal * 0.42, dt * 8);

      // Boost recharge
      const rechargeRate = this.level.boostRechargeRate || 19;
      rig.boostCharge = clamp(rig.boostCharge + rechargeRate * dt, 0, 100);
    }

    _updatePlatforms(dt, input) {
      const rig = this.rig;
      const tempStiffMult =
        this.tempPhase === 'hot' ? 0.68 : this.tempPhase === 'cold' ? 1.52 : 1.0;
      const joltTempMult = this.tempPhase === 'cold' ? 1.32 : 1.0;
      const rpmNorm = clamp(rig.rpm / 11500, 0.1, 1.2);

      let alphaStab = 100;
      let betaStab = 100;

      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        p.prevX = p.x;
        p.prevY = p.y;

        // Moving platforms
        if (p.moveAxis === 'x') {
          p.x = p.baseX + Math.sin(this.time * p.moveSpeed + p.movePhase) * p.moveAmp;
        } else if (p.moveAxis === 'y') {
          p.y = p.baseY + Math.sin(this.time * p.moveSpeed + p.movePhase) * p.moveAmp;
        }

        // Collapsing / submerging bridge platforms (Level 5 & Level 8)
        if (p.submergeCycle > 0) {
          const t = (this.time + p.submergePhase) % p.submergeCycle;
          const warnStart = p.submergeCycle - p.submergeDuration - 1.5;
          const subStart = p.submergeCycle - p.submergeDuration;
          if (t >= subStart) {
            p.submerged = true;
            p.submergeWarn = 1;
            p.y = lerp(p.y, p.baseY + 185, dt * 5.5);
          } else if (t >= warnStart) {
            p.submerged = false;
            p.submergeWarn = (t - warnStart) / 1.5;
            // Subtle warning tremor
            p.y = p.baseY + Math.sin(this.time * 36) * 2.5;
          } else {
            p.submerged = false;
            p.submergeWarn = 0;
            p.y = lerp(p.y, p.baseY, dt * 6);
          }
        }

        p.dx = (p.x - p.prevX) / dt;
        p.dy = (p.y - p.prevY) / dt;

        if (!p.tiltable) {
          p.angle = 0;
          p.angVel = 0;
          continue;
        }

        // Periodic environmental jolt torque on platform
        let torque = 0;
        if (p.joltAmp > 0) {
          torque +=
            Math.sin(this.time * p.joltSpeed + p.joltPhase) * p.joltAmp * joltTempMult;
        }

        // Spring restoration
        torque += -p.angle * p.stiffness * tempStiffMult;

        // Player weight & active gyroscopic damping when riding this platform
        const isRiding = rig.currentPlatform === p && rig.onGround;
        const isDualLinked = this.level.hasDualGyro && p.gyroTag === this.activeGyroTarget;

        let effectiveDamping = p.damping;

        if (isRiding) {
          const offsetNorm = clamp((rig.x - p.x) / (p.w * 0.5), -1, 1);
          // Rig weight tilts gently toward occupied side
          torque += offsetNorm * 1.15;

          // Gyroscope passive stabilization scales with RPM
          effectiveDamping += rpmNorm * 3.4;

          // Active precession counter-torque: pressing toward high side levels tilt
          if (input.left && p.angle > 0.025) {
            torque -= (1.9 + rpmNorm * 2.1);
          } else if (input.right && p.angle < -0.025) {
            torque += (1.9 + rpmNorm * 2.1);
          }

          if (rig.boostTimer > 0) {
            torque += -p.angle * 9.5;
            effectiveDamping += 6.5;
          }
        } else if (isDualLinked) {
          // Remote gyro link in Level 6
          effectiveDamping += rpmNorm * 3.8;
          if (input.left) torque -= 2.4 * rpmNorm;
          if (input.right) torque += 2.4 * rpmNorm;
          if (rig.boostTimer > 0) {
            torque += -p.angle * 8.0;
          }
        } else if (p.gyroTag) {
          // Unlinked dual gyro platform takes slightly more drift
          torque += Math.sin(this.time * 2.5 + (p.gyroTag === 'alpha' ? 0 : 2.1)) * 1.55;
        }

        // Integrate angular velocity & angle
        p.angVel += (torque - p.angVel * effectiveDamping) * dt;
        p.angle += p.angVel * dt;

        if (p.angle > p.maxAngle) {
          p.angle = p.maxAngle;
          p.angVel *= -0.3;
        } else if (p.angle < -p.maxAngle) {
          p.angle = -p.maxAngle;
          p.angVel *= -0.3;
        }

        // Dual gyro independent stability tracking
        if (p.gyroTag) {
          const tiltRatio = Math.abs(p.angle) / p.maxAngle;
          if (tiltRatio > 0.36) {
            p.targetStability = clamp(p.targetStability - (tiltRatio - 0.36) * 38 * dt, 0, 100);
          } else if (isDualLinked || isRiding) {
            p.targetStability = clamp(p.targetStability + 10 * dt, 0, 100);
          }
          if (p.gyroTag === 'alpha') alphaStab = Math.min(alphaStab, p.targetStability);
          if (p.gyroTag === 'beta') betaStab = Math.min(betaStab, p.targetStability);
        }
      }

      if (this.level.hasDualGyro) {
        this.dualTargets.alpha = alphaStab;
        this.dualTargets.beta = betaStab;
      }
    }

    _updateGeysers(dt, callbacks) {
      const rig = this.rig;
      let activeRatio = 0;

      for (let i = 0; i < this.geysers.length; i++) {
        const g = this.geysers[i];
        const t = (this.time + g.phase) % g.cyclePeriod;
        const warnStart = g.cyclePeriod - g.activeTime - g.warnTime;
        const activeStart = g.cyclePeriod - g.activeTime;

        const prevState = g.state;
        g.justErupted = false;

        if (t >= activeStart) {
          g.state = 'erupting';
          g.warnProgress = 1;
          const activeProgress = (t - activeStart) / g.activeTime;
          const envelope = Math.sin(Math.min(1, activeProgress) * Math.PI);
          g.currentHeight = g.maxHeight * Math.max(0.25, envelope);
          activeRatio += 0.35;
          if (prevState !== 'erupting') {
            g.justErupted = true;
            if (callbacks && callbacks.onGeyserErupt) {
              callbacks.onGeyserErupt(g);
            }
          }
        } else if (t >= warnStart) {
          g.state = 'warning';
          g.warnProgress = (t - warnStart) / g.warnTime;
          g.currentHeight = 0;
          activeRatio += 0.1;
        } else {
          g.state = 'idle';
          g.warnProgress = 0;
          g.currentHeight = 0;
        }

        // Collision check with player rig
        if (g.state === 'erupting' && g.currentHeight > 20) {
          const halfW = g.width * 0.5;
          if (
            rig.x + rig.radius * 0.7 > g.x - halfW &&
            rig.x - rig.radius * 0.7 < g.x + halfW &&
            rig.y + rig.radius > g.y - g.currentHeight &&
            rig.y - rig.radius < g.y
          ) {
            if (rig.hitCooldown <= 0) {
              const dmg = rig.boostTimer > 0 ? 8 : 22;
              rig.stability = Math.max(0, rig.stability - dmg);
              rig.vy = -340;
              rig.vx += (rig.x < g.x ? -1 : 1) * 140;
              rig.hitCooldown = 0.65;
              this.hazardHits++;
              if (callbacks && callbacks.onHazardHit) {
                callbacks.onHazardHit('GEYSER BLAST', rig.x, rig.y);
              }
            }
          }
        }
      }

      const hotBonus = this.tempPhase === 'hot' ? 0.22 : 0;
      this.pressureLevel = clamp(0.22 + activeRatio + hotBonus, 0.1, 1.0);
    }

    _updateVents(dt, callbacks) {
      const rig = this.rig;
      rig.inSteamLift = false;

      for (let i = 0; i < this.vents.length; i++) {
        const v = this.vents[i];
        const t = (this.time + v.phase) % v.cyclePeriod;
        const wasActive = v.active;
        v.active = t < v.activeTime;
        v.justActivated = v.active && !wasActive;

        if (v.justActivated && callbacks && callbacks.onVentBurst) {
          callbacks.onVentBurst(v);
        }

        if (!v.active) continue;

        // Check if rig is inside steam plume rectangle along (dirX, dirY)
        const minX = Math.min(v.x, v.x + v.dirX * v.range) - v.width * 0.5;
        const maxX = Math.max(v.x, v.x + v.dirX * v.range) + v.width * 0.5;
        const minY = Math.min(v.y, v.y + v.dirY * v.range) - v.width * 0.5;
        const maxY = Math.max(v.y, v.y + v.dirY * v.range) + v.width * 0.5;

        if (rig.x > minX && rig.x < maxX && rig.y > minY && rig.y < maxY) {
          if (v.isLift) {
            rig.inSteamLift = true;
            // In steam lift shafts, high gyroPower lifts up, low power lets you descend
            const liftFactor = (rig.gyroPower - 45) / 55;
            rig.vy -= (GRAVITY + liftFactor * 540) * dt;
            rig.vy = clamp(rig.vy, -260, 220);
          } else {
            const shield = rig.boostTimer > 0 ? 0.25 : 1.0;
            rig.vx += v.dirX * v.force * shield * dt;
            rig.vy += v.dirY * v.force * 0.7 * shield * dt;
            if (rig.currentPlatform && rig.currentPlatform.tiltable) {
              rig.currentPlatform.angVel +=
                (v.dirX !== 0 ? v.dirX : (rig.x > v.x ? 1 : -1)) * v.torque * shield * dt;
            }
          }
        }
      }
    }

    _updateObstacles(dt) {
      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        if (o.axis === 'x') {
          o.x = o.baseX + Math.sin(this.time * o.speed + o.phase) * o.amp;
        } else {
          o.y = o.baseY + Math.sin(this.time * o.speed + o.phase) * o.amp;
        }
      }
    }

    _updatePressureWaves(dt, callbacks) {
      if (this.level.waveInterval > 0) {
        this.nextWaveTimer -= dt;
        if (this.nextWaveTimer <= 0) {
          this.nextWaveTimer = this.level.waveInterval;
          const fromRight = Math.random() > 0.25;
          this.pressureWaves.push({
            x: fromRight ? this.worldWidth + 40 : -40,
            vx: fromRight ? -420 : 420,
            width: 34,
            strength: this.level.waveStrength || 1.8
          });
          if (callbacks && callbacks.onPressureWave) {
            callbacks.onPressureWave();
          }
        }
      }

      const rig = this.rig;
      for (let i = this.pressureWaves.length - 1; i >= 0; i--) {
        const w = this.pressureWaves[i];
        w.x += w.vx * dt;

        // Tilt platforms it passes over
        for (let j = 0; j < this.platforms.length; j++) {
          const p = this.platforms[j];
          if (p.tiltable && Math.abs(p.x - w.x) < 28) {
            p.angVel += Math.sign(w.vx) * w.strength * 0.65 * dt * 10;
          }
        }

        // Hit player rig unless boost shield is active
        if (Math.abs(rig.x - w.x) < rig.radius + w.width * 0.5 && rig.hitCooldown <= 0) {
          if (rig.boostTimer > 0) {
            rig.hitCooldown = 0.4;
            if (callbacks && callbacks.onWaveBlocked) {
              callbacks.onWaveBlocked(rig.x, rig.y);
            }
          } else {
            rig.vx += Math.sign(w.vx) * 185;
            rig.stability = Math.max(0, rig.stability - 10);
            rig.hitCooldown = 0.55;
            this.hazardHits++;
            if (callbacks && callbacks.onHazardHit) {
              callbacks.onHazardHit('PRESSURE WAVE', rig.x, rig.y);
            }
          }
        }

        if (w.x < -120 || w.x > this.worldWidth + 120) {
          this.pressureWaves.splice(i, 1);
        }
      }
    }

    _updateRandomJolts(dt, callbacks) {
      if (!this.level.randomJoltInterval) return;
      this.nextJoltTimer -= dt;
      if (this.nextJoltTimer <= 0) {
        this.nextJoltTimer =
          this.level.randomJoltInterval * (0.7 + Math.random() * 0.6);
        const dir = Math.random() > 0.5 ? 1 : -1;
        const p = this.rig.currentPlatform;
        if (p && p.tiltable) {
          p.angVel += dir * (this.level.randomJoltForce || 1.65);
        }
        if (callbacks && callbacks.onSeismicJolt) {
          callbacks.onSeismicJolt(dir);
        }
      }
    }

    _updateRigPhysics(dt, input, callbacks) {
      const rig = this.rig;
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

      // Horizontal acceleration (faster & smoother with healthy gyro power)
      const accel = rig.onGround ? 980 : 620;
      const maxSpeed = 245 + (rig.gyroPower / 100) * 65;
      if (moveDir !== 0) {
        rig.vx += moveDir * accel * dt;
      } else {
        // Crisp damping so player stops cleanly on narrow platforms
        rig.vx *= Math.pow(0.002, dt);
      }

      // Slope pull on tilted platforms
      if (rig.onGround && rig.currentPlatform) {
        rig.vx += Math.sin(rig.currentPlatform.angle) * 290 * dt;
      }

      rig.vx = clamp(rig.vx, -maxSpeed, maxSpeed);

      // Gravity + Coyote Steam-Glide cushion across gaps when Gyro Power >= 45%
      if (rig.onGround) {
        rig.coyoteGlide = 0.34;
      } else if (rig.coyoteGlide > 0) {
        rig.coyoteGlide = Math.max(0, rig.coyoteGlide - dt);
      }

      const hoverAssist = rig.gyroPower > 55 ? ((rig.gyroPower - 55) / 45) * 0.42 : 0;
      if (!rig.inSteamLift) {
        if (rig.coyoteGlide > 0 && rig.gyroPower >= 45 && !rig.onGround) {
          // Ground-effect steam cushion sustains level glide across platform gaps
          const liftGain = ((rig.gyroPower - 45) / 55) * 95;
          rig.vy = Math.min(rig.vy, -liftGain * 0.6);
          rig.vy += GRAVITY * 0.14 * dt;
        } else {
          rig.vy += GRAVITY * (1 - hoverAssist) * dt;
        }
      }
      rig.vy = clamp(rig.vy, -480, 620);

      // Integrate position
      rig.x += rig.vx * dt;
      rig.y += rig.vy * dt;
      rig.x = clamp(rig.x, rig.radius + 10, this.worldWidth - rig.radius - 10);

      // Boss Stage 1-2 barrier: keep player on Central Core Pad until stabilized
      if (this.boss && !this.boss.extractionUnlocked) {
        const barrierX = this.boss.coreX + 150;
        if (rig.x + rig.radius > barrierX) {
          rig.x = barrierX - rig.radius;
          rig.vx = Math.min(0, rig.vx);
        }
      }

      if (rig.x > rig.maxXReached) {
        rig.maxXReached = rig.x;
      }

      // Platform surface collision
      let landed = null;
      let bestSurfY = Infinity;

      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (p.submerged) continue;

        const halfSpan = p.w * 0.5 * Math.cos(p.angle) + rig.radius * 0.45;
        if (rig.x < p.x - halfSpan || rig.x > p.x + halfSpan) continue;

        const surfY = p.y + (rig.x - p.x) * Math.tan(p.angle) - p.h * 0.5;
        const rigBottom = rig.y + rig.radius;

        const canLand = rig.inSteamLift ? rig.vy >= 10 : rig.vy >= -95;
        if (rigBottom >= surfY - 10 && rigBottom <= surfY + 42 && canLand) {
          if (surfY < bestSurfY) {
            bestSurfY = surfY;
            landed = p;
          }
        }
      }

      if (landed) {
        rig.y = bestSurfY - rig.radius;
        rig.vy = Math.min(0, rig.vy);
        // Carry rig horizontally with moving platform
        rig.x += landed.dx * dt;
        rig.onGround = true;
        rig.currentPlatform = landed;
      } else {
        rig.onGround = false;
        rig.currentPlatform = null;
      }

      // Moving obstacle collision (piston crushers)
      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        const closestX = clamp(rig.x, o.x - o.w * 0.5, o.x + o.w * 0.5);
        const closestY = clamp(rig.y, o.y - o.h * 0.5, o.y + o.h * 0.5);
        const dx = rig.x - closestX;
        const dy = rig.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < rig.radius * rig.radius) {
          const dist = Math.sqrt(distSq) || 1;
          const nx = dx / dist;
          const ny = dy / dist;
          const push = rig.radius - dist;
          rig.x += nx * push;
          rig.y += ny * push;
          rig.vx += nx * 210;
          rig.vy += ny * 160;

          if (rig.hitCooldown <= 0) {
            rig.stability = Math.max(0, rig.stability - 16);
            rig.hitCooldown = 0.6;
            this.hazardHits++;
            if (callbacks && callbacks.onHazardHit) {
              callbacks.onHazardHit('CRUSHER IMPACT', rig.x, rig.y);
            }
          }
        }
      }

      // Stability drain / recovery based on current platform tilt
      if (rig.currentPlatform && rig.currentPlatform.tiltable) {
        const deg = Math.abs((rig.currentPlatform.angle * 180) / Math.PI);
        if (deg > 14) {
          const drain = (deg - 14) * (this.level.tiltDrainMult || 1.25);
          rig.stability = Math.max(0, rig.stability - drain * dt);
        } else if (deg < 7 && rig.gyroPower >= 40) {
          const recRate = this.level.stabilityRecoveryRate != null ? this.level.stabilityRecoveryRate : 3.2;
          rig.stability = Math.min(100, rig.stability + recRate * dt);
        }
      } else if (rig.onGround) {
        const recRate = this.level.stabilityRecoveryRate != null ? this.level.stabilityRecoveryRate : 2.5;
        rig.stability = Math.min(100, rig.stability + recRate * dt);
      }

      if (rig.stability < 28 && rig.stability > 0) {
        this.criticalWarnings += dt;
      }
    }

    _updateBoss(dt, input, callbacks) {
      const b = this.boss;
      const rig = this.rig;

      // Stage 1 -> Stage 2 when rig reaches boss platform
      if (b.stage === 1 && rig.currentPlatform && rig.currentPlatform.isBossPad) {
        b.stage = 2;
        b.active = true;
        if (callbacks && callbacks.onBossStage) {
          callbacks.onBossStage(2);
        }
      }

      if (b.stage === 2) {
        b.coreAngle += 3.2 * dt;
        b.surgeTimer -= dt;

        // Escalating core instability impulses
        if (b.surgeTimer <= 0) {
          b.surgeTimer = 1.9 - Math.min(0.7, b.waveCount * 0.12);
          b.waveCount++;
          const dir = b.waveCount % 2 === 0 ? 1 : -1;
          b.coreTiltVel += dir * (1.85 + b.waveCount * 0.12);
          if (rig.currentPlatform && rig.currentPlatform.tiltable) {
            rig.currentPlatform.angVel += dir * 1.45;
          }
          if (callbacks && callbacks.onBossSurge) {
            callbacks.onBossSurge(b.waveCount);
          }
        }

        // Player stabilizes central boss core using gyro power + A/D + SPACE
        const rpmNorm = rig.rpm / 11500;
        let torque = -b.coreTilt * 2.2;
        if (input.left && b.coreTilt > 0.02) torque -= 2.6 * rpmNorm;
        if (input.right && b.coreTilt < -0.02) torque += 2.6 * rpmNorm;
        if (rig.boostTimer > 0) torque += -b.coreTilt * 8.5;

        b.coreTiltVel += (torque - b.coreTiltVel * (1.8 + rpmNorm * 2.4)) * dt;
        b.coreTilt = clamp(b.coreTilt + b.coreTiltVel * dt, -0.65, 0.65);

        // Charge core while coreTilt is kept within safe threshold
        if (Math.abs(b.coreTilt) < 0.24 && rig.currentPlatform && rig.currentPlatform.isBossPad) {
          b.charge = clamp(b.charge + (11 + rpmNorm * 5) * dt, 0, 100);
        } else {
          rig.stability = Math.max(0, rig.stability - 8 * dt);
        }

        if (b.charge >= 100) {
          b.stage = 3;
          b.stabilized = true;
          b.extractionUnlocked = true;
          if (callbacks && callbacks.onBossStage) {
            callbacks.onBossStage(3);
          }
        }
      } else if (b.stage === 3) {
        // Stage 3: Magma rises slowly while player sprints to final extraction pad!
        b.magmaRiseY -= 12 * dt;
        if (rig.y + rig.radius >= b.magmaRiseY) {
          this.failReason = 'Submerged by final volcanic magma surge before reaching extraction!';
        }
      }
    }

    _evaluateWinLose(dt, callbacks) {
      const rig = this.rig;

      // Checkpoints
      for (let i = 0; i < this.checkpoints.length; i++) {
        const cp = this.checkpoints[i];
        if (!cp.reached && rig.x >= cp.x - 36) {
          cp.reached = true;
          rig.stability = Math.min(100, rig.stability + 15);
          if (callbacks && callbacks.onCheckpoint) {
            callbacks.onCheckpoint(cp);
          }
        }
      }

      // Fall into basin water / lava
      if (rig.y + rig.radius >= this.basinY + 18) {
        this.failReason =
          this.level.basinType === 'lava'
            ? 'Gyro-rig plunged into molten geothermal magma.'
            : 'Gyro-rig fell off the stabilizer rail into boiling basin water.';
        return;
      }

      // Stability depleted
      if (rig.stability <= 0) {
        this.failReason =
          rig.heat >= 94
            ? 'Thermal overload during expansion phase shattered gyroscope stability.'
            : 'Platform stability dropped to 0% under extreme geothermal torque.';
        return;
      }

      // Dual-Gyro failure condition (Level 6)
      if (this.level.hasDualGyro) {
        if (this.dualTargets.alpha <= 0) {
          this.failReason = 'Unit Alpha gyroscope destabilized before reaching extraction.';
          return;
        }
        if (this.dualTargets.beta <= 0) {
          this.failReason = 'Unit Beta gyroscope destabilized before reaching extraction.';
          return;
        }
      }

      // Level 5 Eruption Lockdown timer
      if (this.level.eruptionDeadline && this.time >= this.level.eruptionDeadline) {
        this.failReason = 'Eruption pressure sealed the corridor before extraction was completed.';
        return;
      }

      // Win condition: reach finish platform
      if (rig.currentPlatform && rig.currentPlatform.isFinish && rig.onGround) {
        if (this.boss && !this.boss.extractionUnlocked) {
          // Shouldn't happen normally since finish is past boss, but guard cleanly
          return;
        }
        // Require all checkpoints if any
        const allCp = this.checkpoints.every((c) => c.reached);
        if (allCp) {
          this.completed = true;
        }
      }
    }

    getObjectiveProgress() {
      if (this.boss) {
        if (this.boss.stage === 1) {
          return clamp((this.rig.x / this.boss.coreX) * 0.35, 0, 0.35);
        }
        if (this.boss.stage === 2) {
          return 0.35 + (this.boss.charge / 100) * 0.45;
        }
        const span = Math.max(1, this.level.finishX - this.boss.coreX);
        return clamp(0.8 + ((this.rig.x - this.boss.coreX) / span) * 0.2, 0.8, 1);
      }
      const span = Math.max(1, this.level.finishX - this.level.start.x);
      return clamp((this.rig.x - this.level.start.x) / span, 0, 1);
    }
  }

  G1264.PhysicsWorld = PhysicsWorld;
  G1264.WORLD_HEIGHT = WORLD_HEIGHT;
  G1264.BASIN_SURFACE_Y = BASIN_SURFACE_Y;
})(window);

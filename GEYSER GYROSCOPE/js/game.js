/**
 * G1264: GEYSER GYROSCOPE — Core Game Controller & Loop
 * Manages the single requestAnimationFrame loop, input state, physics-to-effects
 * callbacks, HUD telemetry syncing, score/star calculation, and game states.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});

  class GameController {
    constructor(canvas, onStateCallbacks) {
      this.canvas = canvas;
      this.callbacks = onStateCallbacks || {};
      this.world = new G1264.PhysicsWorld();
      this.renderer = new G1264.GameRenderer(canvas);
      this.effects = G1264.Effects;
      this.audio = G1264.Audio;

      this.state = 'MENU'; // MENU | INTRO | PLAYING | PAUSED | VICTORY | GAMEOVER
      this.currentLevelIndex = 0;

      this.input = {
        left: false,
        right: false,
        up: false,
        down: false
      };

      this._rafId = null;
      this._lastTs = 0;
      this._hudAccum = 0;
      this._ambientAccum = 0;
      this._bannerMsg = '';
      this._bannerTag = '';
      this._bannerTimeout = 0;

      this._hudRefs = null;
      this._hudCache = {};

      this._bindInputs();
      this.handleResize();
    }

    attachHudRefs(refs) {
      this._hudRefs = refs;
    }

    startLoop() {
      if (this._rafId !== null) return;
      this._lastTs = performance.now();
      const tick = (ts) => {
        const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
        this._lastTs = ts;
        this._update(dt);
        this._render(dt);
        this._rafId = global.requestAnimationFrame(tick);
      };
      this._rafId = global.requestAnimationFrame(tick);
    }

    handleResize() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const w = global.innerWidth;
      const h = global.innerHeight;
      this.renderer.resize(w, h, dpr);
    }

    loadLevelIntro(levelIndex) {
      this.currentLevelIndex = Math.max(0, Math.min(G1264.LEVELS.length - 1, levelIndex));
      const levelDef = G1264.LEVELS[this.currentLevelIndex];
      this.world.loadLevel(levelDef);
      this.effects.reset();
      this.renderer.resetCamera(this.world);
      this._clearInput();
      this._bannerMsg = '';
      this._bannerTimeout = 0;
      this.state = 'INTRO';
      this.audio.updateGyroSpin(0, false);

      if (this.callbacks.onShowIntro) {
        this.callbacks.onShowIntro(levelDef);
      }
    }

    beginGameplay() {
      this.audio.unlock();
      this.state = 'PLAYING';
      this._hudCache = {};
      this._syncHud(true);
      if (this.callbacks.onPlayStart) {
        this.callbacks.onPlayStart(this.world.level);
      }
    }

    restartLevel() {
      const levelDef = G1264.LEVELS[this.currentLevelIndex];
      this.world.loadLevel(levelDef);
      this.effects.reset();
      this.renderer.resetCamera(this.world);
      this._clearInput();
      this._bannerMsg = '';
      this._bannerTimeout = 0;
      this.beginGameplay();
    }

    pause() {
      if (this.state !== 'PLAYING') return;
      this.state = 'PAUSED';
      this._clearInput();
      this.audio.updateGyroSpin(0, false);
      if (this.callbacks.onPause) this.callbacks.onPause();
    }

    resume() {
      if (this.state !== 'PAUSED') return;
      this.audio.unlock();
      this.state = 'PLAYING';
      if (this.callbacks.onResume) this.callbacks.onResume();
    }

    returnToMenu() {
      this.state = 'MENU';
      this._clearInput();
      this.audio.updateGyroSpin(0, false);
    }

    setVirtualInput(key, pressed) {
      if (key in this.input) {
        this.input[key] = Boolean(pressed);
      }
    }

    triggerBoostAction() {
      if (this.state !== 'PLAYING') return;
      this.audio.unlock();
      if (this.world.triggerBoost()) {
        const rig = this.world.rig;
        this.audio.playBoost();
        this.effects.addRing(rig.x, rig.y, 85, '#00e5ff', 3.5, 0.45);
        this.effects.emitSparks(rig.x, rig.y, 16, '#00e5ff');
        this.effects.addCallout(rig.x, rig.y - 34, 'STABILIZATION BOOST!', '#00e5ff');
        this.effects.addShake(4);
      }
    }

    triggerDualSwitch() {
      if (this.state !== 'PLAYING') return;
      const next = this.world.switchGyroTarget();
      if (next) {
        this.audio.playClick();
        const rig = this.world.rig;
        this.effects.addCallout(
          rig.x,
          rig.y - 38,
          `LINK: UNIT ${next.toUpperCase()}`,
          next === 'alpha' ? '#00e5ff' : '#ffaa2b'
        );
      }
    }

    _clearInput() {
      this.input.left = false;
      this.input.right = false;
      this.input.up = false;
      this.input.down = false;
    }

    _bindInputs() {
      global.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') {
          if (this.state === 'PLAYING') {
            e.preventDefault();
            this.pause();
          } else if (this.state === 'PAUSED') {
            e.preventDefault();
            this.resume();
          }
          return;
        }

        if (this.state === 'GAMEOVER' && e.code === 'KeyR') {
          e.preventDefault();
          this.restartLevel();
          return;
        }

        if (this.state !== 'PLAYING') return;

        switch (e.code) {
          case 'KeyA':
          case 'ArrowLeft':
            this.input.left = true;
            break;
          case 'KeyD':
          case 'ArrowRight':
            this.input.right = true;
            break;
          case 'KeyW':
          case 'ArrowUp':
            e.preventDefault();
            this.input.up = true;
            break;
          case 'KeyS':
          case 'ArrowDown':
            e.preventDefault();
            this.input.down = true;
            break;
          case 'Space':
            e.preventDefault();
            if (!e.repeat) this.triggerBoostAction();
            break;
          case 'Tab':
          case 'KeyE':
            if (this.world.level && this.world.level.hasDualGyro) {
              e.preventDefault();
              if (!e.repeat) this.triggerDualSwitch();
            }
            break;
          default:
            break;
        }
      });

      global.addEventListener('keyup', (e) => {
        switch (e.code) {
          case 'KeyA':
          case 'ArrowLeft':
            this.input.left = false;
            break;
          case 'KeyD':
          case 'ArrowRight':
            this.input.right = false;
            break;
          case 'KeyW':
          case 'ArrowUp':
            this.input.up = false;
            break;
          case 'KeyS':
          case 'ArrowDown':
            this.input.down = false;
            break;
          default:
            break;
        }
      });

      // Allow clicking on Dual Gyro platforms directly on canvas in Level 6
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.state !== 'PLAYING') return;
        this.audio.unlock();
        if (!this.world.level || !this.world.level.hasDualGyro) return;

        const rect = this.canvas.getBoundingClientRect();
        const worldX = (e.clientX - rect.left) / this.renderer.scale + this.renderer.camX;
        const worldY = (e.clientY - rect.top) / this.renderer.scale + this.renderer.camY;

        for (let i = 0; i < this.world.platforms.length; i++) {
          const p = this.world.platforms[i];
          if (
            p.gyroTag &&
            Math.abs(worldX - p.x) <= p.w * 0.55 &&
            Math.abs(worldY - p.y) <= 44
          ) {
            if (this.world.activeGyroTarget !== p.gyroTag) {
              this.world.activeGyroTarget = p.gyroTag;
              this.audio.playClick();
              this.effects.addCallout(p.x, p.y - 34, `LINK: ${p.gyroTag.toUpperCase()}`, '#00e5ff');
            }
            break;
          }
        }
      });
    }

    _update(dt) {
      if (this.state !== 'PLAYING') return;

      const worldCallbacks = {
        onGeyserErupt: (g) => {
          this.audio.playEruption();
          this.effects.addShake(9);
          this.effects.emitSteamBurst(
            g.x,
            g.y - 16,
            0,
            -1.4,
            16,
            this.world.level.basinType === 'lava' ? '#ff9d47' : '#d6f2ff'
          );
          this.effects.addRing(g.x, g.y - 12, 65, '#ffaa2b', 2.5, 0.45);
        },
        onVentBurst: (v) => {
          this.audio.playSteamBurst(0.5);
          this.effects.emitSteamBurst(v.x, v.y, v.dirX, v.dirY, 8, '#e3f1ff');
        },
        onHazardHit: (label, x, y) => {
          this.audio.playDamage();
          this.effects.addShake(11);
          this.effects.addFlash('#ff3e55', 0.22);
          this.effects.emitSparks(x, y, 14, '#ff5733');
          this.effects.addCallout(x, y - 34, label, '#ff5e6c');
        },
        onWaveBlocked: (x, y) => {
          this.audio.playClick();
          this.effects.emitSparks(x, y, 10, '#00e5ff');
          this.effects.addCallout(x, y - 30, 'WAVE SHIELDED', '#00e5ff');
        },
        onPressureWave: () => {
          this.audio.playSteamBurst(0.75);
          this._showBanner('PRESSURE WAVE', 'Incoming pressure wave — engage [SPACE] Boost or brace tilt!', 2.8);
        },
        onSeismicJolt: () => {
          this.effects.addShake(5);
        },
        onPhaseShift: (phase) => {
          this.audio.playPhaseShift(phase === 'hot');
          if (phase === 'hot') {
            this.effects.addFlash('#ff7b1c', 0.16);
            this._showBanner('EXPANSION PHASE', 'Temperature rising — watch Gyro Heat if power stays high!', 3.2);
          } else if (phase === 'cold') {
            this.effects.addFlash('#00e5ff', 0.16);
            this._showBanner('CONTRACTION PHASE', 'Platforms stiffened — increase Gyro Power [W] for stability!', 3.2);
          }
        },
        onCheckpoint: (cp) => {
          this.audio.playBoost();
          this.effects.addRing(cp.x, cp.y - 30, 75, '#2ee59d', 3, 0.5);
          this.effects.addCallout(cp.x, cp.y - 50, `${cp.label} +15% STAB`, '#2ee59d');
        },
        onBossStage: (stage) => {
          if (stage === 2) {
            this.audio.playEruption();
            this.effects.addShake(10);
            this._showBanner('STAGE 2: CORE BOSS', 'Hold on the Core Pad! Keep the Central Gyroscope level until Charge hits 100%!', 5.0);
          } else if (stage === 3) {
            this.audio.playVictory();
            this.effects.addShake(14);
            this.effects.addFlash('#2ee59d', 0.28);
            this.effects.addRing(this.world.boss.coreX, this.world.boss.coreY, 160, '#2ee59d', 4, 0.7);
            this._showBanner('STAGE 3: EXTRACTION DASH', 'CORE STABILIZED! Outrun the rising magma to the Extraction Dock!', 5.5);
          }
        },
        onBossSurge: (waveNum) => {
          this.audio.playEruption();
          this.effects.addShake(8);
          const b = this.world.boss;
          this.effects.addRing(b.coreX, b.coreY, 110, '#ff8a1f', 3, 0.5);
          this.effects.addCallout(b.coreX, b.coreY - 40, `SURGE WAVE ${waveNum}!`, '#ffaa2b');
        }
      };

      this.world.step(dt, this.input, worldCallbacks);
      this.effects.update(dt);

      // Update live gyroscope sound
      const rpmNorm = this.world.rig.rpm / 11500;
      this.audio.updateGyroSpin(rpmNorm, true);

      // Ambient particles (rig steam, geyser warning bubbles, lava embers)
      this._emitAmbientParticles(dt);

      // Tutorial / Timed Banner update
      if (this._bannerTimeout > 0) {
        this._bannerTimeout -= dt;
      } else {
        this._updateLocationBanner();
      }

      // Update HUD at ~20Hz to avoid excessive DOM mutations
      this._hudAccum += dt;
      if (this._hudAccum >= 0.05) {
        this._hudAccum = 0;
        this._syncHud(false);
      }

      // Check End States
      if (this.world.completed) {
        this.state = 'VICTORY';
        this._clearInput();
        this.audio.updateGyroSpin(0, false);
        this.audio.playVictory();
        const result = this._calculateResult();
        if (this.callbacks.onVictory) {
          this.callbacks.onVictory(this.world.level, result);
        }
      } else if (this.world.failReason) {
        this.state = 'GAMEOVER';
        this._clearInput();
        this.audio.updateGyroSpin(0, false);
        this.audio.playFailure();
        if (this.callbacks.onGameOver) {
          this.callbacks.onGameOver(this.world.level, this.world.failReason);
        }
      }
    }

    _emitAmbientParticles(dt) {
      this._ambientAccum += dt;
      if (this._ambientAccum < 0.06) return;
      this._ambientAccum = 0;

      const rig = this.world.rig;
      // Gyro exhaust steam proportional to power
      if (Math.random() < 0.45 + (rig.gyroPower / 100) * 0.4) {
        this.effects.spawn({
          x: rig.x - Math.sign(rig.vx || 1) * 12,
          y: rig.y + 8,
          vx: -rig.vx * 0.15 + (Math.random() - 0.5) * 24,
          vy: -20 - Math.random() * 25,
          size: 4,
          endSize: 13,
          maxLife: 0.45,
          alpha: 0.28,
          color: rig.boostTimer > 0 ? '#8ef5ff' : '#d8e6f5',
          type: 'steam',
          gravity: -15
        });
      }

      // Geyser warning bubbles
      for (let i = 0; i < this.world.geysers.length; i++) {
        const g = this.world.geysers[i];
        if (g.state === 'warning' && Math.random() < 0.65) {
          this.effects.spawn({
            x: g.x + (Math.random() - 0.5) * g.width * 0.7,
            y: g.y - 6,
            vx: (Math.random() - 0.5) * 20,
            vy: -45 - Math.random() * 55,
            size: 4,
            endSize: 9,
            maxLife: 0.45,
            alpha: 0.55,
            color: this.world.level.basinType === 'lava' ? '#ffb347' : '#a8f0ff',
            type: 'steam'
          });
        }
      }

      // Lava embers
      if (this.world.level.basinType === 'lava' && Math.random() < 0.75) {
        const ex = this.renderer.camX + Math.random() * (this.renderer.viewW / this.renderer.scale);
        this.effects.emitEmber(ex, this.world.basinY - 6, '#ff8a1f');
      }
    }

    _showBanner(tag, text, duration) {
      this._bannerTag = tag;
      this._bannerMsg = text;
      this._bannerTimeout = duration;
    }

    _updateLocationBanner() {
      const steps = this.world.level.tutorialSteps;
      if (!steps || steps.length === 0) {
        this._bannerMsg = '';
        return;
      }
      const rx = this.world.rig.x;
      let matched = null;
      for (let i = 0; i < steps.length; i++) {
        if (rx >= steps[i].minX && rx < steps[i].maxX) {
          matched = steps[i];
          break;
        }
      }
      if (matched) {
        this._bannerTag = matched.tag;
        this._bannerMsg = matched.text;
      } else {
        this._bannerMsg = '';
      }
    }

    _calculateResult() {
      const level = this.world.level;
      const rig = this.world.rig;
      const timeSec = this.world.time;
      const stab = Math.round(rig.stability);

      const baseScore = 1400 + level.id * 350;
      const stabBonus = Math.round(stab * 22);
      const timeBonus = Math.max(0, Math.round((level.parTime - timeSec) * 45));
      const precisionBonus = Math.max(0, 1000 - this.world.hazardHits * 180 - Math.round(this.world.criticalWarnings * 40));
      const score = baseScore + stabBonus + timeBonus + precisionBonus;

      const thresholds = level.starThresholds || [2200, 3400, 4400];
      let stars = 1;
      if (score >= thresholds[1] && stab >= 45) stars = 2;
      if (score >= thresholds[2] && stab >= 70) stars = 3;

      return {
        time: timeSec,
        stability: stab,
        score,
        stars
      };
    }

    _syncHud(force) {
      const h = this._hudRefs;
      if (!h || !this.world.rig || !this.world.level) return;
      const rig = this.world.rig;
      const level = this.world.level;

      const setTxt = (key, el, val) => {
        if (force || this._hudCache[key] !== val) {
          this._hudCache[key] = val;
          el.textContent = val;
        }
      };

      setTxt('code', h.levelCode, level.code);
      setTxt('name', h.levelName, level.name.toUpperCase());

      const stab = Math.round(rig.stability);
      setTxt('stabVal', h.stabilityVal, `${stab}%`);
      if (force || this._hudCache.stabW !== stab) {
        this._hudCache.stabW = stab;
        h.stabilityBar.style.width = `${stab}%`;
        h.stabilityBar.className =
          stab > 55 ? 'meter-fill fill-cyan' : stab > 28 ? 'meter-fill fill-amber' : 'meter-fill fill-danger';
      }

      const pwr = Math.round(rig.gyroPower);
      setTxt('pwrVal', h.powerVal, `${pwr}%`);
      if (force || this._hudCache.pwrW !== pwr) {
        this._hudCache.pwrW = pwr;
        h.powerBar.style.width = `${pwr}%`;
      }

      const rpmStr = Math.round(rig.rpm).toLocaleString();
      setTxt('rpm', h.rpmVal, rpmStr);

      const tempRounded = Math.round(this.world.temperature);
      setTxt('tempVal', h.tempVal, `${tempRounded}°C`);

      const phaseLabel =
        this.world.tempPhase === 'hot'
          ? 'EXPANSION'
          : this.world.tempPhase === 'cold'
          ? 'CONTRACTION'
          : 'NOMINAL';
      if (force || this._hudCache.phase !== this.world.tempPhase) {
        this._hudCache.phase = this.world.tempPhase;
        h.tempPhase.textContent = phaseLabel;
        h.tempPhase.className =
          this.world.tempPhase === 'hot'
            ? 'temp-pill phase-hot'
            : this.world.tempPhase === 'cold'
            ? 'temp-pill phase-cold'
            : 'temp-pill phase-neutral';
      }

      const presPct = Math.round(this.world.pressureLevel * 100);
      setTxt('presVal', h.pressureVal, `${presPct}%`);
      if (force || this._hudCache.presW !== presPct) {
        this._hudCache.presW = presPct;
        h.pressureBar.style.width = `${presPct}%`;
      }

      const progPct = Math.round(this.world.getObjectiveProgress() * 100);
      setTxt('objVal', h.objVal, `${progPct}%`);
      if (force || this._hudCache.objW !== progPct) {
        this._hudCache.objW = progPct;
        h.objBar.style.width = `${progPct}%`;
      }

      const tStr = formatTime(this.world.time);
      setTxt('timer', h.timerVal, tStr);

      const boostPct = Math.round(rig.boostCharge);
      setTxt('boostPct', h.touchBoostPct, `${boostPct}%`);

      // Dual Gyro panel (Level 6)
      if (force || this._hudCache.hasDual !== Boolean(level.hasDualGyro)) {
        this._hudCache.hasDual = Boolean(level.hasDualGyro);
        h.dualPanel.classList.toggle('hidden', !level.hasDualGyro);
      }
      if (level.hasDualGyro) {
        const aPct = Math.round(this.world.dualTargets.alpha);
        const bPct = Math.round(this.world.dualTargets.beta);
        setTxt('dualActive', h.dualActiveLabel, `UNIT ${this.world.activeGyroTarget.toUpperCase()}`);
        setTxt('dualA', h.dualAlphaVal, `${aPct}%`);
        setTxt('dualB', h.dualBetaVal, `${bPct}%`);
        h.dualAlphaBar.style.width = `${aPct}%`;
        h.dualBetaBar.style.width = `${bPct}%`;
      }

      // Banner
      const hasBanner = Boolean(this._bannerMsg);
      if (force || this._hudCache.hasBanner !== hasBanner || this._hudCache.bannerMsg !== this._bannerMsg) {
        this._hudCache.hasBanner = hasBanner;
        this._hudCache.bannerMsg = this._bannerMsg;
        h.banner.classList.toggle('hidden', !hasBanner);
        if (hasBanner) {
          h.bannerTag.textContent = this._bannerTag;
          h.bannerText.textContent = this._bannerMsg;
        }
      }

      G1264.drawHudGyroDial(h.gyroDialCanvas, rig);
    }

    _render(dt) {
      if (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'INTRO' || this.state === 'VICTORY' || this.state === 'GAMEOVER') {
        this.renderer.render(this.world, this.effects, this.state === 'PLAYING' ? dt : 0);
      }
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const tenths = Math.floor((sec * 10) % 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
  }

  G1264.GameController = GameController;
  G1264.formatTime = formatTime;
})(window);

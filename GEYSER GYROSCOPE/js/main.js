/**
 * G1264: GEYSER GYROSCOPE — Bootstrap, UI Screens, Persistence & MenuFX
 * Manages localStorage progression/settings, responsive menu navigation,
 * animated geothermal menu background, level select cards, and touch bindings.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});
  const STORAGE_KEY = 'g1264_geyser_gyroscope_v1';

  const defaultSave = () => ({
    unlockedLevel: 1,
    levels: {},
    settings: {
      muted: false,
      musicVolume: 0.65,
      sfxVolume: 0.8,
      screenShake: true,
      touchMode: 'auto'
    }
  });

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const base = defaultSave();
      return {
        unlockedLevel: Math.max(1, Math.min(8, Number(parsed.unlockedLevel) || 1)),
        levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
        settings: { ...base.settings, ...(parsed.settings || {}) }
      };
    } catch (e) {
      return defaultSave();
    }
  }

  function persistSave(save) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {
      // Ignore storage quota / private mode failures gracefully
    }
  }

  /**
   * Animated geothermal background for the Main Menu
   */
  function startMenuBackground(canvas) {
    const ctx = canvas.getContext('2d');
    const puffs = [];
    const embers = [];
    let geyserTimer = 1.2;
    let activeGeyser = null;

    function resize() {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    }
    resize();
    global.addEventListener('resize', resize);

    let last = performance.now();
    function loop(ts) {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;

      const w = canvas.width;
      const h = canvas.height;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#090d14');
      sky.addColorStop(0.65, '#131824');
      sky.addColorStop(1, '#241512');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Silhouette ridges
      ctx.fillStyle = '#0e131d';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 60; x += 60) {
        ctx.lineTo(x, h * 0.72 + Math.sin(x * 0.008) * 34);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Periodic background geyser plume
      geyserTimer -= dt;
      if (geyserTimer <= 0) {
        geyserTimer = 3.2 + Math.random() * 2.5;
        activeGeyser = {
          x: w * (0.15 + Math.random() * 0.7),
          life: 0,
          maxLife: 1.5
        };
      }

      if (activeGeyser) {
        activeGeyser.life += dt;
        const t = activeGeyser.life / activeGeyser.maxLife;
        if (t >= 1) {
          activeGeyser = null;
        } else {
          const gh = Math.sin(t * Math.PI) * h * 0.42;
          const grad = ctx.createLinearGradient(activeGeyser.x, h * 0.85, activeGeyser.x, h * 0.85 - gh);
          grad.addColorStop(0, 'rgba(0, 229, 255, 0.35)');
          grad.addColorStop(1, 'rgba(255, 160, 60, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(activeGeyser.x - 16, h * 0.85 - gh, 32, gh);
          if (Math.random() < 0.7) {
            puffs.push({
              x: activeGeyser.x + (Math.random() - 0.5) * 26,
              y: h * 0.84 - gh * 0.6,
              vy: -55 - Math.random() * 45,
              r: 10 + Math.random() * 14,
              life: 0,
              max: 1.4
            });
          }
        }
      }

      // Ambient steam & embers
      if (Math.random() < 0.35 && puffs.length < 70) {
        puffs.push({
          x: Math.random() * w,
          y: h * 0.92,
          vy: -32 - Math.random() * 32,
          r: 12 + Math.random() * 18,
          life: 0,
          max: 2.2
        });
      }
      if (Math.random() < 0.45 && embers.length < 60) {
        embers.push({
          x: Math.random() * w,
          y: h * 0.96,
          vx: (Math.random() - 0.5) * 24,
          vy: -40 - Math.random() * 60,
          r: 1.5 + Math.random() * 2,
          life: 0,
          max: 2.4
        });
      }

      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life += dt;
        p.y += p.vy * dt;
        p.r += 8 * dt;
        if (p.life >= p.max) {
          puffs.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(180, 215, 240, ${(1 - p.life / p.max) * 0.1})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = embers.length - 1; i >= 0; i--) {
        const em = embers[i];
        em.life += dt;
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        if (em.life >= em.max) {
          embers.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255, 145, 40, ${(1 - em.life / em.max) * 0.75})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }

      global.requestAnimationFrame(loop);
    }
    global.requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const save = loadSave();

    // DOM References
    const screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      howto: document.getElementById('screen-howto'),
      settings: document.getElementById('screen-settings'),
      intro: document.getElementById('screen-intro'),
      pause: document.getElementById('screen-pause'),
      victory: document.getElementById('screen-victory'),
      gameover: document.getElementById('screen-gameover')
    };

    const menuBgCanvas = document.getElementById('menu-bg-canvas');
    const gameCanvas = document.getElementById('game-canvas');
    const hudLayer = document.getElementById('hud-layer');
    const touchControls = document.getElementById('touch-controls');

    let settingsReturnTarget = 'menu';

    function showScreen(name) {
      Object.keys(screens).forEach((k) => {
        screens[k].classList.toggle('active', k === name);
      });
      const inMenuBg = name === 'menu' || name === 'levels' || name === 'howto' || (name === 'settings' && settingsReturnTarget === 'menu');
      menuBgCanvas.style.display = inMenuBg ? 'block' : 'none';
      if (name !== null) {
        hudLayer.classList.add('hidden');
      }
    }

    function applyTouchVisibility() {
      const mode = save.settings.touchMode;
      const isCoarse = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
      const isNarrow = global.innerWidth <= 920;
      const show = mode === 'on' || (mode === 'auto' && (isCoarse || isNarrow));
      touchControls.classList.toggle('hidden', !show);
    }

    function applySettings() {
      G1264.Audio.setMuted(save.settings.muted);
      G1264.Audio.setMusicVolume(save.settings.musicVolume);
      G1264.Audio.setSfxVolume(save.settings.sfxVolume);
      G1264.Effects.shakeEnabled = Boolean(save.settings.screenShake);

      // Update Menu Sound Button UI
      const btnSound = document.getElementById('btn-menu-sound');
      btnSound.querySelector('.icon-sound-on').classList.toggle('hidden', save.settings.muted);
      btnSound.querySelector('.icon-sound-off').classList.toggle('hidden', !save.settings.muted);
      btnSound.querySelector('.sound-label').textContent = save.settings.muted ? 'MUTED' : 'AUDIO ON';

      // Sync Settings Modal Controls
      document.getElementById('set-muted').checked = save.settings.muted;
      document.getElementById('set-music-vol').value = Math.round(save.settings.musicVolume * 100);
      document.getElementById('set-music-val').textContent = `${Math.round(save.settings.musicVolume * 100)}%`;
      document.getElementById('set-sfx-vol').value = Math.round(save.settings.sfxVolume * 100);
      document.getElementById('set-sfx-val').textContent = `${Math.round(save.settings.sfxVolume * 100)}%`;
      document.getElementById('set-shake').checked = save.settings.screenShake;
      document.getElementById('set-touch-mode').value = save.settings.touchMode;

      applyTouchVisibility();
    }

    function refreshMenuStats() {
      let cleared = 0;
      let totalStars = 0;
      let highScore = 0;
      for (let i = 1; i <= 8; i++) {
        const rec = save.levels[i];
        if (rec && rec.completed) {
          cleared++;
          totalStars += rec.stars || 0;
          if ((rec.bestScore || 0) > highScore) highScore = rec.bestScore;
        }
      }
      document.getElementById('menu-cleared-count').textContent = `${cleared} / 8`;
      document.getElementById('menu-stars-count').textContent = `${totalStars} / 24`;
      document.getElementById('menu-best-score').textContent = highScore.toLocaleString();
      document.getElementById('levels-total-stars').textContent = `${totalStars} / 24`;

      const targetLevel = G1264.LEVELS[Math.min(7, save.unlockedLevel - 1)];
      document.getElementById('btn-play-sub').textContent = `${targetLevel.code} — ${targetLevel.name.toUpperCase()}`;
    }

    function renderLevelGrid() {
      const grid = document.getElementById('level-grid');
      grid.innerHTML = '';

      G1264.LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= save.unlockedLevel;
        const rec = save.levels[lvl.id] || { stars: 0, bestScore: 0, bestTime: null };

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `level-card${unlocked ? '' : ' locked'}`;
        card.disabled = !unlocked;

        const starsHtml = [1, 2, 3]
          .map((s) => `<span class="${s <= (rec.stars || 0) ? 'earned' : ''}">&#9733;</span>`)
          .join('');

        card.innerHTML = `
          <div class="level-preview-wrap">
            <canvas class="level-preview-canvas" width="240" height="104"></canvas>
            <span class="level-num-badge">${lvl.code}</span>
            <span class="level-diff-badge">${lvl.difficulty}</span>
            ${unlocked ? '' : '<div class="level-lock-overlay">LOCKED</div>'}
          </div>
          <div class="level-card-body">
            <h3 class="level-card-title">${lvl.name}</h3>
            <div class="level-card-meta">
              <span>${rec.bestScore ? `BEST ${rec.bestScore.toLocaleString()}` : 'NOT CLEARED'}</span>
              <span class="card-stars">${starsHtml}</span>
            </div>
          </div>
        `;

        const previewCanvas = card.querySelector('.level-preview-canvas');
        G1264.drawLevelThumbnail(previewCanvas, lvl);

        if (unlocked) {
          card.addEventListener('click', () => {
            G1264.Audio.unlock();
            G1264.Audio.playClick();
            game.loadLevelIntro(idx);
          });
        }
        grid.appendChild(card);
      });
    }

    // Initialize Game Controller
    const game = new G1264.GameController(gameCanvas, {
      onShowIntro: (levelDef) => {
        document.getElementById('intro-sector-num').textContent = levelDef.code;
        document.getElementById('intro-difficulty').textContent = levelDef.difficulty;
        document.getElementById('intro-title').textContent = levelDef.name.toUpperCase();
        document.getElementById('intro-desc').textContent = levelDef.description;
        document.getElementById('intro-objective').textContent = levelDef.objective;

        const tagsEl = document.getElementById('intro-hazard-tags');
        tagsEl.innerHTML = (levelDef.tags || [])
          .map((t) => `<span class="hazard-tag">${t}</span>`)
          .join('');

        showScreen('intro');
      },
      onPlayStart: () => {
        showScreen(null);
        hudLayer.classList.remove('hidden');
        applyTouchVisibility();
      },
      onPause: () => {
        showScreen('pause');
      },
      onResume: () => {
        showScreen(null);
        hudLayer.classList.remove('hidden');
      },
      onVictory: (levelDef, result) => {
        // Save progression & best scores
        const prev = save.levels[levelDef.id] || {};
        save.levels[levelDef.id] = {
          completed: true,
          bestScore: Math.max(prev.bestScore || 0, result.score),
          bestTime: prev.bestTime != null ? Math.min(prev.bestTime, result.time) : result.time,
          stars: Math.max(prev.stars || 0, result.stars)
        };

        let newlyUnlocked = null;
        if (levelDef.id >= save.unlockedLevel && levelDef.id < G1264.LEVELS.length) {
          save.unlockedLevel = levelDef.id + 1;
          newlyUnlocked = G1264.LEVELS[save.unlockedLevel - 1];
        }
        persistSave(save);
        refreshMenuStats();

        // Populate Victory Modal
        document.getElementById('vic-time').textContent = G1264.formatTime(result.time);
        document.getElementById('vic-stability').textContent = `${result.stability}%`;
        document.getElementById('vic-score').textContent = result.score.toLocaleString();

        const starEls = document.querySelectorAll('#victory-stars .v-star');
        starEls.forEach((el, idx) => {
          el.classList.toggle('lit', idx < result.stars);
        });

        const unlockBanner = document.getElementById('vic-unlock-banner');
        const campaignBanner = document.getElementById('vic-campaign-banner');
        const nextBtn = document.getElementById('btn-vic-next');

        if (newlyUnlocked) {
          unlockBanner.classList.remove('hidden');
          document.getElementById('vic-unlock-name').textContent = `${newlyUnlocked.code} — ${newlyUnlocked.name.toUpperCase()}`;
        } else {
          unlockBanner.classList.add('hidden');
        }

        const isFinalLevel = levelDef.id === G1264.LEVELS.length;
        campaignBanner.classList.toggle('hidden', !isFinalLevel);
        nextBtn.classList.toggle('hidden', isFinalLevel);
        document.getElementById('victory-kicker').textContent = isFinalLevel
          ? 'CAMPAIGN COMPLETE'
          : `${levelDef.code} STABILIZED`;
        document.getElementById('victory-title').textContent = isFinalLevel
          ? 'FINAL ERUPTION CONQUERED!'
          : 'EXTRACTION COMPLETE';

        showScreen('victory');
      },
      onGameOver: (levelDef, reason) => {
        document.getElementById('gameover-reason').textContent = reason;
        showScreen('gameover');
      }
    });

    // Attach HUD DOM refs
    game.attachHudRefs({
      levelCode: document.getElementById('hud-level-code'),
      levelName: document.getElementById('hud-level-name'),
      stabilityVal: document.getElementById('hud-stability-val'),
      stabilityBar: document.getElementById('hud-stability-bar'),
      powerVal: document.getElementById('hud-power-val'),
      powerBar: document.getElementById('hud-power-bar'),
      gyroDialCanvas: document.getElementById('hud-gyro-dial'),
      rpmVal: document.getElementById('hud-rpm-val'),
      tempPhase: document.getElementById('hud-temp-phase'),
      tempVal: document.getElementById('hud-temp-val'),
      pressureBar: document.getElementById('hud-pressure-bar'),
      pressureVal: document.getElementById('hud-pressure-val'),
      objVal: document.getElementById('hud-obj-val'),
      objBar: document.getElementById('hud-obj-bar'),
      timerVal: document.getElementById('hud-timer-val'),
      dualPanel: document.getElementById('hud-dual-panel'),
      dualActiveLabel: document.getElementById('dual-active-label'),
      dualAlphaBar: document.getElementById('dual-alpha-bar'),
      dualAlphaVal: document.getElementById('dual-alpha-val'),
      dualBetaBar: document.getElementById('dual-beta-bar'),
      dualBetaVal: document.getElementById('dual-beta-val'),
      banner: document.getElementById('hud-banner'),
      bannerTag: document.getElementById('hud-banner-tag'),
      bannerText: document.getElementById('hud-banner-text'),
      touchBoostPct: document.getElementById('touch-boost-pct')
    });

    // Button Sound Helper
    function bindBtn(id, fn) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', () => {
        G1264.Audio.unlock();
        G1264.Audio.playClick();
        fn();
      });
    }

    // Main Menu Actions
    bindBtn('btn-play', () => {
      const idx = Math.max(0, Math.min(7, save.unlockedLevel - 1));
      game.loadLevelIntro(idx);
    });
    bindBtn('btn-level-select', () => {
      renderLevelGrid();
      showScreen('levels');
    });
    bindBtn('btn-how-to-play', () => showScreen('howto'));
    bindBtn('btn-settings', () => {
      settingsReturnTarget = 'menu';
      showScreen('settings');
    });
    bindBtn('btn-menu-sound', () => {
      save.settings.muted = !save.settings.muted;
      persistSave(save);
      applySettings();
    });

    // Sub-screen Navigation
    bindBtn('btn-levels-back', () => showScreen('menu'));
    bindBtn('btn-howto-close', () => showScreen('menu'));
    bindBtn('btn-settings-close', () => {
      showScreen(settingsReturnTarget);
    });

    // Settings Inputs
    document.getElementById('set-muted').addEventListener('change', (e) => {
      save.settings.muted = e.target.checked;
      persistSave(save);
      applySettings();
    });
    document.getElementById('set-music-vol').addEventListener('input', (e) => {
      save.settings.musicVolume = Number(e.target.value) / 100;
      persistSave(save);
      applySettings();
    });
    document.getElementById('set-sfx-vol').addEventListener('input', (e) => {
      save.settings.sfxVolume = Number(e.target.value) / 100;
      persistSave(save);
      applySettings();
    });
    document.getElementById('set-shake').addEventListener('change', (e) => {
      save.settings.screenShake = e.target.checked;
      persistSave(save);
      applySettings();
    });
    document.getElementById('set-touch-mode').addEventListener('change', (e) => {
      save.settings.touchMode = e.target.value;
      persistSave(save);
      applySettings();
    });
    bindBtn('btn-reset-progress', () => {
      save.unlockedLevel = 1;
      save.levels = {};
      persistSave(save);
      refreshMenuStats();
      renderLevelGrid();
    });

    // Intro Actions
    bindBtn('btn-intro-start', () => game.beginGameplay());
    bindBtn('btn-intro-levels', () => {
      renderLevelGrid();
      showScreen('levels');
    });

    // HUD & Pause Actions
    bindBtn('btn-hud-pause', () => game.pause());
    bindBtn('btn-dual-switch', () => game.triggerDualSwitch());
    bindBtn('btn-pause-resume', () => game.resume());
    bindBtn('btn-pause-restart', () => game.restartLevel());
    bindBtn('btn-pause-levels', () => {
      game.returnToMenu();
      renderLevelGrid();
      showScreen('levels');
    });
    bindBtn('btn-pause-settings', () => {
      settingsReturnTarget = 'pause';
      showScreen('settings');
    });
    bindBtn('btn-pause-menu', () => {
      game.returnToMenu();
      refreshMenuStats();
      showScreen('menu');
    });

    // Victory Actions
    bindBtn('btn-vic-next', () => {
      const nextIdx = Math.min(G1264.LEVELS.length - 1, game.currentLevelIndex + 1);
      game.loadLevelIntro(nextIdx);
    });
    bindBtn('btn-vic-replay', () => game.restartLevel());
    bindBtn('btn-vic-levels', () => {
      game.returnToMenu();
      renderLevelGrid();
      showScreen('levels');
    });

    // Game Over Actions
    bindBtn('btn-go-retry', () => game.restartLevel());
    bindBtn('btn-go-levels', () => {
      game.returnToMenu();
      renderLevelGrid();
      showScreen('levels');
    });
    bindBtn('btn-go-menu', () => {
      game.returnToMenu();
      refreshMenuStats();
      showScreen('menu');
    });

    // On-Screen / Mobile Touch Control Bindings
    function bindHoldButton(elId, inputKey) {
      const btn = document.getElementById(elId);
      if (!btn) return;
      const start = (e) => {
        e.preventDefault();
        G1264.Audio.unlock();
        btn.classList.add('pressed');
        game.setVirtualInput(inputKey, true);
      };
      const end = (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        game.setVirtualInput(inputKey, false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('pointerleave', end);
    }

    bindHoldButton('touch-left', 'left');
    bindHoldButton('touch-right', 'right');
    bindHoldButton('touch-up', 'up');
    bindHoldButton('touch-down', 'down');

    const boostBtn = document.getElementById('touch-boost');
    boostBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      boostBtn.classList.add('pressed');
      game.triggerBoostAction();
    });
    const clearBoost = () => boostBtn.classList.remove('pressed');
    boostBtn.addEventListener('pointerup', clearBoost);
    boostBtn.addEventListener('pointercancel', clearBoost);
    boostBtn.addEventListener('pointerleave', clearBoost);

    // Resize & Focus Loss Handling
    global.addEventListener('resize', () => {
      game.handleResize();
      applyTouchVisibility();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && game.state === 'PLAYING') {
        game.pause();
      }
    });

    global.addEventListener('blur', () => {
      if (game.state === 'PLAYING') {
        game.pause();
      }
    });

    // Boot
    applySettings();
    refreshMenuStats();
    startMenuBackground(menuBgCanvas);
    game.startLoop();
    showScreen('menu');
  });
})(window);

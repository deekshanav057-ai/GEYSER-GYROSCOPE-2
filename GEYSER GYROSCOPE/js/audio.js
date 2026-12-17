/**
 * G1264: GEYSER GYROSCOPE — Procedural Web Audio Engine
 * Synthesizes geothermal ambience, live RPM gyroscope hum, steam vents,
 * geyser eruptions, UI interactions, victory fanfare, and failure tones.
 */
(function (global) {
  'use strict';

  const G1264 = (global.G1264 = global.G1264 || {});

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;

      this.muted = false;
      this.musicVolume = 0.65;
      this.sfxVolume = 0.8;

      this.initialized = false;
      this.noiseBuffer = null;

      // Continuous nodes
      this.ambientRunning = false;
      this.gyroOsc = null;
      this.gyroOsc2 = null;
      this.gyroGain = null;
      this.ambientGainNode = null;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this._createNoiseBuffer(2.0);
        this._setupContinuousNodes();
        this._applyVolumes();
        this.initialized = true;
      } catch (err) {
        // Audio gracefully disabled if blocked or unavailable
      }
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _createNoiseBuffer(seconds) {
      const length = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Slight pink-ish smoothing for richer steam/rumble
        data[i] = (last + 0.08 * white) / 1.08;
        last = data[i];
      }
      return buffer;
    }

    _setupContinuousNodes() {
      // Subterranean geothermal ambient drone
      const droneOsc = this.ctx.createOscillator();
      droneOsc.type = 'sawtooth';
      droneOsc.frequency.value = 52;

      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 140;

      // Slow LFO modulating ambient filter
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 45;
      lfo.connect(lfoGain);
      lfoGain.connect(droneFilter.frequency);

      // Ambient steam hiss bed
      const steamBed = this.ctx.createBufferSource();
      steamBed.buffer = this.noiseBuffer;
      steamBed.loop = true;

      const steamFilter = this.ctx.createBiquadFilter();
      steamFilter.type = 'bandpass';
      steamFilter.frequency.value = 420;
      steamFilter.Q.value = 0.9;

      const steamBedGain = this.ctx.createGain();
      steamBedGain.gain.value = 0.25;

      this.ambientGainNode = this.ctx.createGain();
      this.ambientGainNode.gain.value = 0.16;

      droneOsc.connect(droneFilter);
      droneFilter.connect(this.ambientGainNode);
      steamBed.connect(steamFilter);
      steamFilter.connect(steamBedGain);
      steamBedGain.connect(this.ambientGainNode);
      this.ambientGainNode.connect(this.musicGain);

      droneOsc.start();
      lfo.start();
      steamBed.start();

      // Continuous gyroscope mechanical rotor hum (modulated during gameplay)
      this.gyroOsc = this.ctx.createOscillator();
      this.gyroOsc.type = 'triangle';
      this.gyroOsc.frequency.value = 95;

      this.gyroOsc2 = this.ctx.createOscillator();
      this.gyroOsc2.type = 'sine';
      this.gyroOsc2.frequency.value = 190;

      this.gyroGain = this.ctx.createGain();
      this.gyroGain.gain.value = 0;

      const gyroOsc2Gain = this.ctx.createGain();
      gyroOsc2Gain.gain.value = 0.35;

      this.gyroOsc.connect(this.gyroGain);
      this.gyroOsc2.connect(gyroOsc2Gain);
      gyroOsc2Gain.connect(this.gyroGain);
      this.gyroGain.connect(this.sfxGain);

      this.gyroOsc.start();
      this.gyroOsc2.start();
    }

    _applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
      this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.05);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this._applyVolumes();
    }

    setMusicVolume(v) {
      this.musicVolume = Math.max(0, Math.min(1, v));
      this._applyVolumes();
    }

    setSfxVolume(v) {
      this.sfxVolume = Math.max(0, Math.min(1, v));
      this._applyVolumes();
    }

    updateGyroSpin(rpmNorm, active) {
      if (!this.initialized || !this.ctx || !this.gyroGain) return;
      const now = this.ctx.currentTime;
      if (!active) {
        this.gyroGain.gain.setTargetAtTime(0, now, 0.06);
        return;
      }
      const clamped = Math.max(0, Math.min(1.2, rpmNorm));
      const baseFreq = 68 + clamped * 165;
      this.gyroOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.gyroOsc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.05);
      this.gyroGain.gain.setTargetAtTime(0.02 + clamped * 0.065, now, 0.05);
    }

    playClick() {
      if (!this.initialized || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.06);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playSteamBurst(intensity = 0.6) {
      if (!this.initialized || this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 0.35);
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      const peak = Math.min(0.32, 0.14 + intensity * 0.18);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.4);
    }

    playEruption() {
      if (!this.initialized || this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      // Low rumble boom
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.55);
      oscGain.gain.setValueAtTime(0.28, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(oscGain);
      oscGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.62);

      // Pressurized steam roar
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.75);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.28, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.82);
    }

    playBoost() {
      if (!this.initialized || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.18);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.35);

      this.playSteamBurst(0.8);
    }

    playDamage() {
      if (!this.initialized || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.24);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.27);
    }

    playPhaseShift(hot) {
      if (!this.initialized || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hot ? 240 : 480, now);
      osc.frequency.exponentialRampToValueAtTime(hot ? 510 : 210, now + 0.28);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.31);
    }

    playVictory() {
      if (!this.initialized || this.muted || !this.ctx) return;
      const notes = [392.0, 493.88, 587.33, 783.99];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.095;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }

    playFailure() {
      if (!this.initialized || this.muted || !this.ctx) return;
      const notes = [260, 215, 165, 110];
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + idx * 0.1;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
  }

  G1264.Audio = new AudioEngine();
})(window);

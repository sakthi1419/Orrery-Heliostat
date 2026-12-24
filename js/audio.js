export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.musicGain = null;
    this.musicOscs = [];
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && this.musicOscs.length === 0) {
      this.startMusic();
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  setMusicMuted(muted) {
    this.musicMuted = muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(muted ? 0 : 0.028, this.ctx.currentTime, 0.12);
    }
  }

  toggleMusic() {
    this.setMusicMuted(!this.musicMuted);
    return this.musicMuted;
  }

  startMusic() {
    if (!this.ctx || this.musicOscs.length > 0) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const gain = this.ctx.createGain();
    gain.gain.value = this.musicMuted ? 0 : 0.028;

    filter.connect(gain);
    gain.connect(this.ctx.destination);
    this.musicGain = gain;

    const freqs = [110, 164.81, 220]; // A2, E3, A3 warm celestial drone
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 3;
      osc.connect(filter);
      osc.start();
      this.musicOscs.push(osc);
    });
  }

  playMirrorAdjust() {
    this.playTone(340, 0.05, 'triangle', 0.025, 380);
  }

  playNodeMove() {
    this.playTone(510, 0.09, 'triangle', 0.05, 620);
  }

  playConflict() {
    this.playTone(180, 0.14, 'sawtooth', 0.06, 120);
  }

  playTone(freq, duration = 0.12, type = 'triangle', volume = 0.08, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNodeCharged() {
    this.playTone(523.25, 0.22, 'sine', 0.08, 783.99);
    setTimeout(() => this.playTone(659.25, 0.24, 'triangle', 0.06, 987.77), 60);
  }

  playCollectorComplete() {
    this.playTone(440, 0.2, 'triangle', 0.09);
    setTimeout(() => this.playTone(554.37, 0.22, 'triangle', 0.08), 80);
    setTimeout(() => this.playTone(659.25, 0.35, 'sine', 0.09), 160);
  }

  playBrake() {
    this.playTone(220, 0.28, 'sawtooth', 0.05, 110);
  }

  playLevelComplete() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.4, 'triangle', 0.08), i * 95);
    });
  }

  playGameOver() {
    this.playTone(261.63, 0.35, 'sawtooth', 0.05, 174.61);
    setTimeout(() => this.playTone(196, 0.5, 'triangle', 0.06, 130.81), 180);
  }
}

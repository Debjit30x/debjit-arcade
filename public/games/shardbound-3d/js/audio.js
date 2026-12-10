export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(this.muted ? 0 : 0.32, this.ctx.currentTime);
    }
  }

  isMuted() {
    return this.muted;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.32;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', vol = 0.25, delay = 0) {
    if (this.muted || !this.unlock()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  _noise(duration, filterFreq = 1200, vol = 0.22, filterType = 'bandpass') {
    if (this.muted || !this.unlock()) return;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    gain.gain.value = vol;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
  }

  playSlash(comboStep = 0) {
    const pitch = 380 + comboStep * 75;
    this._noise(0.11, 2200 + comboStep * 300, 0.28, 'bandpass');
    this._tone(pitch, pitch * 0.45, 0.11, 'triangle', 0.2);
  }

  playHit(isCrit = false) {
    this._noise(0.07, isCrit ? 2800 : 1200, isCrit ? 0.34 : 0.22, 'lowpass');
    this._tone(isCrit ? 880 : 190, isCrit ? 1320 : 75, 0.09, isCrit ? 'sine' : 'square', 0.24);
    if (isCrit) {
      this._tone(1320, 1760, 0.14, 'triangle', 0.22, 0.03);
    }
  }

  playParryClang() {
    this._tone(1180, 1560, 0.22, 'triangle', 0.34);
    this._tone(1780, 920, 0.28, 'sine', 0.28, 0.02);
    this._noise(0.09, 4200, 0.24, 'highpass');
  }

  playShot(blasterId = 'aether_revolver') {
    if (blasterId === 'helios_railcannon' || blasterId === 'singularity_rifle') {
      this._tone(920, 180, 0.18, 'sawtooth', 0.28);
      this._noise(0.12, 2600, 0.22, 'bandpass');
    } else if (blasterId === 'cryo_scattergun') {
      this._noise(0.16, 950, 0.38, 'lowpass');
      this._tone(210, 60, 0.14, 'sawtooth', 0.25);
    } else {
      this._tone(680, 210, 0.09, 'sawtooth', 0.22);
      this._noise(0.06, 2000, 0.18, 'highpass');
    }
  }

  playElement(coreId = 'pyro', heavy = false) {
    const dur = heavy ? 0.34 : 0.2;
    if (coreId === 'pyro') {
      this._noise(dur, 700, 0.34, 'lowpass');
      this._tone(240, 85, dur, 'sawtooth', 0.26);
    } else if (coreId === 'cryo') {
      this._tone(980, 1480, dur, 'sine', 0.24);
      this._tone(1420, 820, dur, 'triangle', 0.18, 0.04);
    } else if (coreId === 'volt') {
      this._tone(1320, 280, 0.15, 'square', 0.22);
      this._noise(0.12, 3600, 0.26, 'highpass');
    } else if (coreId === 'gale') {
      this._noise(dur, 1800, 0.26, 'bandpass');
      this._tone(440, 660, dur, 'sine', 0.18);
    } else {
      this._tone(160, 65, dur, 'sawtooth', 0.3);
      this._tone(480, 140, dur, 'sine', 0.22, 0.03);
    }
  }

  playResonance() {
    this._tone(280, 880, 0.28, 'sawtooth', 0.3);
    this._tone(523.25, 1046.5, 0.35, 'triangle', 0.32, 0.06);
    this._noise(0.28, 1600, 0.32, 'bandpass');
  }

  playJump(doubleJump = false) {
    this._tone(doubleJump ? 340 : 220, doubleJump ? 640 : 420, 0.12, 'sine', 0.18);
  }

  playDash() {
    this._noise(0.16, 1500, 0.24, 'bandpass');
    this._tone(360, 190, 0.14, 'triangle', 0.18);
  }

  playGold() {
    this._tone(1174, 1567, 0.09, 'sine', 0.2);
    this._tone(1567, 2093, 0.14, 'sine', 0.18, 0.06);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(n, n * 1.01, 0.22, 'triangle', 0.26, i * 0.085);
    });
  }

  playGachaTick(step = 0) {
    this._tone(520 + (step % 5) * 85, 480, 0.06, 'sine', 0.18);
  }

  playGachaReveal(isMythic = false) {
    const notes = isMythic ? [440, 554.37, 659.25, 880, 1108.73] : [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this._tone(n, n, 0.28, 'triangle', 0.28, i * 0.09));
  }

  playLeviathanHorn() {
    this._tone(130, 92, 0.85, 'sawtooth', 0.32);
    this._tone(196, 146, 0.75, 'triangle', 0.26, 0.08);
  }
}

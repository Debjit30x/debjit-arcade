export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime);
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
      this.master.gain.value = this.muted ? 0 : 0.34;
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
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.014, duration * 0.2));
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
    const pitch = 420 + comboStep * 85;
    this._noise(0.11, 2400 + comboStep * 320, 0.28, 'bandpass');
    this._tone(pitch, pitch * 0.42, 0.12, 'triangle', 0.22);
    if (comboStep >= 3) {
      this._tone(160, 58, 0.22, 'sawtooth', 0.28, 0.02);
    }
  }

  playIaidoFlash() {
    this._tone(1680, 2240, 0.09, 'sine', 0.26);
    this._noise(0.16, 3800, 0.3, 'highpass');
    this._tone(640, 180, 0.18, 'sawtooth', 0.24, 0.05);
  }

  playDomainHum() {
    const freqs = [330, 495, 660, 990];
    freqs.forEach((f, idx) => this._tone(f, f * 1.06, 0.42, 'triangle', 0.16, idx * 0.04));
  }

  playHit(isCrit = false) {
    this._noise(0.07, isCrit ? 3000 : 1300, isCrit ? 0.34 : 0.22, 'lowpass');
    this._tone(isCrit ? 920 : 190, isCrit ? 1420 : 72, 0.09, isCrit ? 'sine' : 'square', 0.24);
    if (isCrit) {
      this._tone(1380, 1840, 0.14, 'triangle', 0.22, 0.03);
    }
  }

  playParryClang(perfect = true) {
    this._tone(perfect ? 1420 : 920, perfect ? 1960 : 720, 0.26, 'triangle', perfect ? 0.38 : 0.22);
    this._tone(perfect ? 2120 : 1240, 960, 0.3, 'sine', perfect ? 0.3 : 0.16, 0.015);
    this._noise(0.1, 4600, 0.26, 'highpass');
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
    this._tone(doubleJump ? 360 : 230, doubleJump ? 680 : 440, 0.12, 'sine', 0.18);
  }

  playDash() {
    this._noise(0.16, 1700, 0.24, 'bandpass');
    this._tone(380, 210, 0.14, 'triangle', 0.18);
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

  playGachaReveal(isMythic = false) {
    const notes = isMythic ? [440, 554.37, 659.25, 880, 1108.73] : [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this._tone(n, n, 0.28, 'triangle', 0.28, i * 0.09));
  }

  playLeviathanHorn() {
    this._tone(130, 92, 0.85, 'sawtooth', 0.32);
    this._tone(196, 146, 0.75, 'triangle', 0.26, 0.08);
  }

  playShieldBlock() {
    this._tone(310, 175, 0.14, 'square', 0.26);
    this._tone(620, 440, 0.12, 'triangle', 0.2, 0.01);
    this._noise(0.08, 2200, 0.22, 'bandpass');
  }

  playSniperCharge() {
    this._tone(420, 1380, 0.36, 'sine', 0.16);
  }

  playBossEnrage() {
    this._tone(160, 72, 0.65, 'sawtooth', 0.34);
    this._tone(240, 110, 0.55, 'square', 0.24, 0.08);
    this._noise(0.45, 780, 0.3, 'lowpass');
  }

  playHealFlask() {
    this._tone(523.25, 783.99, 0.18, 'sine', 0.24);
    this._tone(783.99, 1046.5, 0.24, 'triangle', 0.22, 0.08);
  }

  playDodgeRoll() {
    this._noise(0.14, 1500, 0.24, 'bandpass');
    this._tone(340, 190, 0.12, 'sine', 0.16);
  }

  playLootPickup(kind = 'gold') {
    if (kind === 'heal') {
      this._tone(660, 990, 0.14, 'sine', 0.22);
    } else if (kind === 'cooldown') {
      this._tone(880, 1320, 0.14, 'triangle', 0.22);
    } else {
      this._tone(1280, 1760, 0.08, 'sine', 0.16);
    }
  }

  playAchievement() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => this._tone(n, n * 1.01, 0.26, 'triangle', 0.26, i * 0.075));
  }
}

// Synthesized 16-bit Retro WebAudio SFX Engine

class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPickaxeClink() {
    this.tone(820, 0.06, 'triangle', 0.1, 0, 420);
    this.tone(1320, 0.05, 'square', 0.05, 0.02, 900);
  }

  playCrystalShatter() {
    this.tone(1046, 0.09, 'triangle', 0.1, 0, 1567);
    this.tone(1318, 0.1, 'sine', 0.09, 0.05, 2093);
    this.tone(1568, 0.14, 'triangle', 0.08, 0.1);
  }

  playWaterSplash() {
    this.tone(360, 0.12, 'sine', 0.09, 0, 180);
    this.tone(540, 0.1, 'triangle', 0.06, 0.06, 760);
  }

  playCropHarvest() {
    this.tone(523, 0.07, 'square', 0.06, 0);
    this.tone(659, 0.08, 'square', 0.06, 0.06);
    this.tone(784, 0.1, 'triangle', 0.07, 0.12);
  }

  playCoinChime() {
    this.tone(987, 0.07, 'square', 0.07, 0);
    this.tone(1318, 0.16, 'square', 0.07, 0.07);
  }

  playHoldLock() {
    this.tone(440, 0.11, 'triangle', 0.09, 0, 660);
    this.tone(660, 0.14, 'sine', 0.09, 0.1, 880);
  }

  playFiberSettleFanfare() {
    this.tone(523.25, 0.09, 'square', 0.07, 0);
    this.tone(659.25, 0.09, 'square', 0.07, 0.08);
    this.tone(783.99, 0.09, 'square', 0.07, 0.16);
    this.tone(1046.5, 0.28, 'triangle', 0.1, 0.24);
  }

  playErrorBuzz() {
    this.tone(180, 0.12, 'sawtooth', 0.07, 0, 130);
  }
}

export const retroAudio = new RetroAudio();

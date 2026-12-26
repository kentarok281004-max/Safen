class FarmSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPlant() {
    this.tone(190, 0.11, 'triangle', 0.12, 0, 120);
    this.tone(310, 0.09, 'sine', 0.07, 0.04, 420);
  }

  playWater() {
    this.tone(520, 0.12, 'sine', 0.08, 0, 740);
    this.tone(660, 0.14, 'sine', 0.07, 0.07, 940);
  }

  playHarvest() {
    this.tone(440, 0.12, 'triangle', 0.1, 0);
    this.tone(554.37, 0.12, 'triangle', 0.1, 0.06);
    this.tone(659.25, 0.18, 'triangle', 0.11, 0.12);
  }

  playCoin() {
    this.tone(880, 0.11, 'sine', 0.09, 0);
    this.tone(1174.66, 0.22, 'sine', 0.09, 0.07);
  }

  playAnimal() {
    this.tone(493.88, 0.1, 'sine', 0.08, 0, 620);
    this.tone(659.25, 0.16, 'sine', 0.08, 0.09, 783.99);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.28, 'triangle', 0.1, i * 0.09);
    });
  }

  playUpgrade() {
    this.tone(392, 0.15, 'triangle', 0.09, 0);
    this.tone(587.33, 0.18, 'triangle', 0.1, 0.08);
    this.tone(783.99, 0.26, 'sine', 0.09, 0.16);
  }

  playUnlock() {
    this.tone(329.63, 0.14, 'triangle', 0.1, 0);
    this.tone(440, 0.18, 'triangle', 0.1, 0.08);
    this.tone(659.25, 0.26, 'triangle', 0.11, 0.16);
  }

  playError() {
    this.tone(180, 0.14, 'sine', 0.07, 0, 140);
  }
}

export const soundEngine = new FarmSoundEngine();

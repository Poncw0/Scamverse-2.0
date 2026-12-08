class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.05, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playRing(): void {
    this.tone(587.33, 0.14, 'triangle', 0.05, 0);
    this.tone(783.99, 0.16, 'triangle', 0.05, 0.16);
  }

  playAnswer(): void {
    this.tone(523.25, 0.1, 'sine', 0.05, 0);
    this.tone(659.25, 0.14, 'sine', 0.05, 0.09);
  }

  playMessage(): void {
    this.tone(440, 0.05, 'sine', 0.03, 0);
  }

  playAlert(): void {
    this.tone(330, 0.12, 'sawtooth', 0.035, 0);
    this.tone(293.66, 0.16, 'sawtooth', 0.035, 0.13);
  }

  playHangup(): void {
    this.tone(392, 0.12, 'triangle', 0.05, 0);
    this.tone(246.94, 0.22, 'triangle', 0.05, 0.12);
  }

  playSuccess(): void {
    this.tone(523.25, 0.09, 'sine', 0.05, 0);
    this.tone(659.25, 0.09, 'sine', 0.05, 0.08);
    this.tone(783.99, 0.16, 'sine', 0.05, 0.16);
  }
}

export const soundFX = new SoundManager();

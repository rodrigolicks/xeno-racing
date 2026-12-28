class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('qgp_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('qgp_muted', String(this.muted));
    } catch {
      // ignore
    }
    return this.muted;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'triangle', gainVal = 0.08, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(520, 0.06, 'triangle', 0.05);
  }

  public playCoin(): void {
    this.tone(880, 0.09, 'sine', 0.07, 0);
    this.tone(1320, 0.14, 'sine', 0.07, 0.07);
  }

  public playTrain(): void {
    this.tone(440, 0.08, 'triangle', 0.07, 0);
    this.tone(554, 0.08, 'triangle', 0.07, 0.07);
    this.tone(659, 0.14, 'triangle', 0.08, 0.14);
  }

  public playEvolve(): void {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => this.tone(n, 0.16, 'triangle', 0.09, idx * 0.075));
  }

  public playCountdown(go = false): void {
    if (go) {
      this.tone(987, 0.25, 'sawtooth', 0.09, 0);
      this.tone(1318, 0.35, 'triangle', 0.1, 0.04);
    } else {
      this.tone(440, 0.12, 'square', 0.05, 0);
    }
  }

  public playBoost(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.22);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playSabotage(): void {
    this.tone(220, 0.12, 'sawtooth', 0.07, 0);
    this.tone(165, 0.2, 'sawtooth', 0.07, 0.1);
  }

  public playStumble(): void {
    this.tone(140, 0.12, 'square', 0.05, 0);
  }

  public playVictory(): void {
    const notes = [523, 659, 784, 659, 1046];
    const times = [0, 0.1, 0.2, 0.32, 0.42];
    notes.forEach((n, i) => this.tone(n, i === 4 ? 0.45 : 0.12, 'triangle', 0.09, times[i]));
  }
}

export const soundEngine = new ArcadeSoundEngine();

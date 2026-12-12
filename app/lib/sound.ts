/**
 * Web Audio API synthesizer for arcade sound effects.
 * Zero external audio assets required; degrades silently in SSR or unsupported browsers.
 */

const SOUND_PREF_KEY = "grames_sound_enabled";

type WaveformType = OscillatorType;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private listeners = new Set<() => void>();

  constructor() {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(SOUND_PREF_KEY);
      this.enabled = saved === null ? true : saved === "true";
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SOUND_PREF_KEY, String(next));
    }
    this.listeners.forEach((fn) => fn());
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      this.playClick();
    }
    return this.enabled;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  playTone(
    frequency: number,
    duration = 0.14,
    type: WaveformType = "sine",
    volume = 0.14,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.playTone(540, 0.055, "triangle", 0.08);
  }

  playFlip(): void {
    this.playTone(420, 0.06, "sine", 0.09);
    this.playTone(620, 0.06, "sine", 0.07, 0.03);
  }

  playSuccess(): void {
    this.playTone(523.25, 0.11, "triangle", 0.12, 0);
    this.playTone(659.25, 0.11, "triangle", 0.12, 0.07);
    this.playTone(783.99, 0.16, "triangle", 0.13, 0.14);
  }

  playError(): void {
    this.playTone(210, 0.14, "sawtooth", 0.09, 0);
    this.playTone(160, 0.22, "sawtooth", 0.09, 0.1);
  }

  playTick(pitchBoost = 0): void {
    this.playTone(360 + pitchBoost * 24, 0.05, "square", 0.05);
  }

  playWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, "triangle", 0.13, idx * 0.085);
    });
  }

  playSimonPad(padIndex: number, duration = 0.28): void {
    // Classic resonant Simon harmonic frequencies (G3, C4, E4, G4)
    const freqs = [329.63, 440.0, 554.37, 659.25];
    const freq = freqs[padIndex % freqs.length];
    this.playTone(freq, duration, "sine", 0.16);
    this.playTone(freq * 2, duration * 0.7, "triangle", 0.05);
  }

  playMerge(tileValue: number): void {
    const power = Math.min(11, Math.max(1, Math.log2(tileValue)));
    const freq = 220 * Math.pow(1.09, power);
    this.playTone(freq, 0.11, "triangle", 0.11);
  }

  playAimHit(streak = 0): void {
    const pitch = 740 + Math.min(streak, 18) * 26;
    this.playTone(pitch, 0.045, "triangle", 0.11);
    this.playTone(pitch * 1.5, 0.035, "sine", 0.06, 0.01);
  }

  playAimMiss(): void {
    this.playTone(170, 0.06, "sawtooth", 0.055);
  }

  playAimTrackTick(): void {
    this.playTone(620, 0.028, "sine", 0.038);
  }
}

export const sound = new SoundEngine();

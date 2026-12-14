import type { SoundPreset } from '@/types';

class SoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playKey(preset: SoundPreset, volume = 0.5): void {
    if (preset === 'off' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();

    // Slight pitch randomization for natural mechanical keyboard feel
    const jitter = 0.94 + Math.random() * 0.12;

    if (preset === 'thock') {
      // Deep tactile thock
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.045);

      gain.gain.setValueAtTime(0.28 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else {
      // Crisp blue-switch click
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1150 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.028);

      gain.gain.setValueAtTime(0.18 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playError(preset: SoundPreset, volume = 0.5): void {
    if (preset === 'off' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.085);

    gain.gain.setValueAtTime(0.14 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playComplete(preset: SoundPreset, volume = 0.5): void {
    if (preset === 'off' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.12 * volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }
}

export const soundEngine = new SoundEngine();

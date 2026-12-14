import type { SoundPreset } from '@/types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    // 100ms reusable white noise buffer for mechanical impact transients
    const length = Math.floor(ctx.sampleRate * 0.1);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTypewriterKey(ctx: AudioContext, volume: number): void {
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;
    const noiseBuffer = this.getNoiseBuffer(ctx);

    // 1. Sharp metal typebar strike against platen (bandpass-filtered noise)
    const strike = ctx.createBufferSource();
    strike.buffer = noiseBuffer;
    const strikeFilter = ctx.createBiquadFilter();
    strikeFilter.type = 'bandpass';
    strikeFilter.frequency.setValueAtTime(2800 * jitter, now);
    strikeFilter.Q.setValueAtTime(1.8, now);

    const strikeGain = ctx.createGain();
    strikeGain.gain.setValueAtTime(0.45 * volume, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    strike.connect(strikeFilter);
    strikeFilter.connect(strikeGain);
    strikeGain.connect(ctx.destination);
    strike.start(now);
    strike.stop(now + 0.028);

    // 2. Platen body thud (low-mid percussive resonance)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(260 * jitter, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(88, now + 0.032);

    bodyGain.gain.setValueAtTime(0.24 * volume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.04);

    // 3. Crisp metallic lever clack overtone
    const clackOsc = ctx.createOscillator();
    const clackGain = ctx.createGain();
    clackOsc.type = 'square';
    clackOsc.frequency.setValueAtTime(1850 * jitter, now);
    clackOsc.frequency.exponentialRampToValueAtTime(620, now + 0.014);

    clackGain.gain.setValueAtTime(0.08 * volume, now);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);

    clackOsc.connect(clackGain);
    clackGain.connect(ctx.destination);
    clackOsc.start(now);
    clackOsc.stop(now + 0.018);

    // 4. Subtle carriage escapement ratchet tick (~20ms later)
    const tickTime = now + 0.02;
    const tick = ctx.createBufferSource();
    tick.buffer = noiseBuffer;
    const tickFilter = ctx.createBiquadFilter();
    tickFilter.type = 'highpass';
    tickFilter.frequency.setValueAtTime(3400, tickTime);

    const tickGain = ctx.createGain();
    tickGain.gain.setValueAtTime(0.11 * volume, tickTime);
    tickGain.gain.exponentialRampToValueAtTime(0.001, tickTime + 0.012);

    tick.connect(tickFilter);
    tickFilter.connect(tickGain);
    tickGain.connect(ctx.destination);
    tick.start(tickTime);
    tick.stop(tickTime + 0.014);
  }

  private playTypewriterBell(ctx: AudioContext, volume: number): void {
    // Classic vintage typewriter carriage-return bell ("ding!")
    const now = ctx.currentTime;
    const partials = [
      { freq: 2180, amp: 0.16, decay: 0.72 },
      { freq: 4390, amp: 0.075, decay: 0.42 },
      { freq: 6560, amp: 0.035, decay: 0.22 },
    ];

    partials.forEach(({ freq, amp, decay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(amp * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.02);
    });
  }

  playKey(preset: SoundPreset, volume = 0.5): void {
    if (preset === 'off' || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (preset === 'typewriter') {
      this.playTypewriterKey(ctx, volume);
      return;
    }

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

    if (preset === 'typewriter') {
      // Dull jammed mechanical clunk
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.075);
      gain.gain.setValueAtTime(0.22 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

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

    if (preset === 'typewriter') {
      this.playTypewriterBell(ctx, volume);
      return;
    }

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

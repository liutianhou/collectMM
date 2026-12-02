import type { MaterialType } from './types';

/**
 * Procedural ASMR Clutter-Collecting Sound Engine (Web Audio API).
 * Synthesizes authentic everyday material sounds: guitar/violin plucks, metallic key jingles,
 * hollow thermos clinks, fabric rustles, paper flips, crispy snack crinkles, box plops, and tape seals!
 */
class ClutterAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.4);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.2) * 0.65;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private jitter(base: number, pct = 0.06): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  public playButtonClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playPitchSweep(ctx, now, this.jitter(540, 0.04), 310, 'triangle', 0.13, 0.048);
  }

  /** Rich material-specific ASMR pickup feedback */
  public playPickup(material: MaterialType): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gentle tactile suction pop
    this.playPitchSweep(ctx, now, this.jitter(310), 590, 'sine', 0.12, 0.065);

    switch (material) {
      case 'instrument': {
        // Warm acoustic string pluck!
        const notes = [329.63, 392.0, 440.0, 523.25, 587.33];
        const note = notes[Math.floor(Math.random() * notes.length)];
        this.playTone(ctx, now + 0.008, this.jitter(note, 0.015), 'triangle', 0.13, 0.24);
        this.playTone(ctx, now + 0.008, this.jitter(note * 2, 0.015), 'sine', 0.045, 0.14);
        break;
      }
      case 'keys': {
        // Crisp metallic key jingle
        this.playTone(ctx, now, this.jitter(2750, 0.08), 'sine', 0.075, 0.09);
        this.playTone(ctx, now + 0.025, this.jitter(3420, 0.08), 'sine', 0.065, 0.08);
        this.playTone(ctx, now + 0.05, this.jitter(4180, 0.08), 'sine', 0.045, 0.07);
        break;
      }
      case 'metal': {
        // Hollow thermos / soda can ping
        const f = this.jitter(1280, 0.06);
        this.playTone(ctx, now + 0.005, f, 'sine', 0.085, 0.11);
        this.playTone(ctx, now + 0.005, f * 1.56, 'triangle', 0.04, 0.065);
        break;
      }
      case 'glass': {
        // Delicate lens / glass tinkle
        const f = this.jitter(2150, 0.05);
        this.playTone(ctx, now + 0.004, f, 'sine', 0.08, 0.12);
        this.playTone(ctx, now + 0.004, f * 1.48, 'sine', 0.035, 0.08);
        break;
      }
      case 'fabric':
      case 'plush': {
        // Soft cloth / plush rustle
        this.playFilteredNoise(ctx, now, material === 'plush' ? 750 : 1250, 0.9, 0.11, 0.095);
        break;
      }
      case 'paper': {
        // Crisp magazine page flick
        this.playFilteredNoise(ctx, now, 2400, 1.4, 0.095, 0.07);
        break;
      }
      case 'plastic': {
        // Snack bag crinkle / keycap click
        this.playFilteredNoise(ctx, now, 3200, 1.8, 0.085, 0.055);
        this.playTone(ctx, now, this.jitter(1120, 0.06), 'triangle', 0.07, 0.035);
        break;
      }
    }
  }

  /** Soft tick when dragging over a valid Storage Box or Tray Slot */
  public playHoverTarget(isBox: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, now, isBox ? 940 : 720, 'triangle', 0.045, 0.028);
  }

  /** Satisfying bin plop + ascending marimba chime when collecting into a Storage Box */
  public playCollectIntoBox(collectedCount: number, combo: number, material: MaterialType): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Tactile storage bin soft thud
    this.playPitchSweep(ctx, now, 210, 88, 'sine', 0.2, 0.075);

    // 2. Ascending pentatonic reward chime driven by box progress + combo
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const idx = Math.min(scale.length - 1, Math.max(0, (collectedCount - 1) + Math.min(3, Math.max(0, combo - 1))));
    const freq = scale[idx];

    this.playTone(ctx, now + 0.012, freq, 'sine', 0.16, 0.2);
    this.playTone(ctx, now + 0.012, freq * 2, 'triangle', 0.05, 0.11);

    // 3. Subtle material settle accent
    if (material === 'keys' || material === 'glass') {
      this.playTone(ctx, now + 0.02, this.jitter(2680, 0.05), 'sine', 0.045, 0.09);
    } else if (material === 'metal') {
      this.playTone(ctx, now + 0.015, this.jitter(1420, 0.05), 'sine', 0.05, 0.08);
    }
  }

  /** Soft matte plastic tap when setting an item into the Holding Tray */
  public playPlaceInTray(slotIdx: number, material: MaterialType): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const baseFreq = 260 + slotIdx * 24;
    this.playPitchSweep(ctx, now, this.jitter(baseFreq, 0.04), baseFreq * 0.58, 'triangle', 0.16, 0.065);
    if (material === 'fabric' || material === 'plush') {
      this.playFilteredNoise(ctx, now, 900, 1.0, 0.07, 0.06);
    } else {
      this.playTone(ctx, now + 0.004, this.jitter(920 + slotIdx * 40, 0.04), 'sine', 0.065, 0.045);
    }
  }

  /** Light airy launch flick when a tapped item leaps upward in a parabolic arc */
  public playLaunchWhoosh(material: MaterialType): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playPitchSweep(ctx, now, this.jitter(360, 0.05), 760, 'sine', 0.085, 0.09);
    this.playFilteredNoise(ctx, now, 1800, 1.4, 0.045, 0.08);
    if (material === 'instrument') {
      const notes = [392.0, 440.0, 523.25, 587.33];
      const note = notes[Math.floor(Math.random() * notes.length)];
      this.playTone(ctx, now + 0.006, this.jitter(note, 0.02), 'triangle', 0.095, 0.19);
    } else if (material === 'keys') {
      this.playTone(ctx, now + 0.008, this.jitter(3100, 0.07), 'sine', 0.055, 0.08);
    } else if (material === 'glass' || material === 'metal') {
      this.playTone(ctx, now + 0.006, this.jitter(1680, 0.06), 'sine', 0.05, 0.08);
    }
  }

  /** Super-satisfying box lid slam + packing tape zip + celebration fanfare when a Storage Box hits 100% */
  public playBoxComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp hollow plastic lid snap-down thump
    this.playPitchSweep(ctx, now, 280, 96, 'triangle', 0.22, 0.085);
    this.playTone(ctx, now + 0.005, 920, 'sine', 0.09, 0.045);

    // 2. Satisfying packing tape zip across the seam
    this.playFilteredNoise(ctx, now + 0.065, 3200, 2.2, 0.13, 0.17);
    this.playPitchSweep(ctx, now + 0.07, 1400, 2900, 'triangle', 0.045, 0.14);

    // 3. Cheerful ascending celebration arpeggio
    const notes = [659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      const t = now + 0.09 + i * 0.055;
      this.playTone(ctx, t, f, 'sine', 0.15, 0.25);
      this.playTone(ctx, t, f * 2, 'triangle', 0.045, 0.14);
    });
  }

  /** Soft buoyant whoosh when the sealed completed storage box flies out */
  public playBoxSlideOut(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playPitchSweep(ctx, now, 340, 820, 'sine', 0.09, 0.14);
    this.playFilteredNoise(ctx, now, 1350, 1.0, 0.075, 0.15);
  }

  /** Cozy hollow pop-thump when a fresh replacement storage box bounces into position */
  public playBoxDropIn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playPitchSweep(ctx, now, 240, 118, 'sine', 0.18, 0.095);
    this.playTone(ctx, now + 0.035, 587.33, 'triangle', 0.085, 0.12);
  }

  /** Cheerful auto-sweep boop when waiting tray items hop straight into a newly arrived box */
  public playTrayAutoSweep(count: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [659.25, 783.99, 880.0, 1046.5, 1174.66];
    for (let i = 0; i < Math.min(count, 5); i++) {
      const t = now + i * 0.075;
      this.playPitchSweep(ctx, t, scale[i] * 0.72, scale[i], 'sine', 0.13, 0.12);
    }
  }

  public playUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, now, 783.99, 'sine', 0.13, 0.16);
    this.playTone(ctx, now + 0.06, 1174.66, 'sine', 0.14, 0.26);
  }

  public playTool(tool: 'autoFill' | 'undo' | 'hint'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (tool === 'autoFill') {
      this.playPitchSweep(ctx, now, 360, 1280, 'sine', 0.14, 0.18);
    } else if (tool === 'undo') {
      this.playTone(ctx, now, 520, 'sine', 0.1, 0.065);
      this.playTone(ctx, now + 0.05, 380, 'sine', 0.11, 0.09);
    } else {
      this.playTone(ctx, now, 880, 'sine', 0.11, 0.14);
      this.playTone(ctx, now + 0.08, 1318.5, 'sine', 0.11, 0.2);
    }
  }

  public playInvalid(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(ctx, now, 210, 'triangle', 0.12, 0.055);
    this.playTone(ctx, now + 0.065, 165, 'triangle', 0.1, 0.065);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    melody.forEach((f, i) => {
      const t = now + i * 0.085;
      this.playTone(ctx, t, f, 'sine', 0.16, 0.36);
      this.playTone(ctx, t, f * 2, 'triangle', 0.045, 0.2);
    });
  }

  public playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 392, 329.63, 261.63].forEach((f, i) => {
      this.playTone(ctx, now + i * 0.11, f, 'triangle', 0.13, 0.24);
    });
  }

  private playTone(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    type: OscillatorType,
    peakGain: number,
    duration: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  private playPitchSweep(
    ctx: AudioContext,
    startTime: number,
    startFreq: number,
    endFreq: number,
    type: OscillatorType,
    peakGain: number,
    duration: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    startTime: number,
    centerFreq: number,
    q: number,
    peakGain: number,
    duration: number,
  ): void {
    if (!this.noiseBuffer) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, startTime);
    filter.Q.setValueAtTime(q, startTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
    source.stop(startTime + duration + 0.02);
  }
}

export const soundEngine = new ClutterAudioEngine();

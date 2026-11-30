import { SoundPreset } from '../types/video';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private activeNodes: AudioNode[] = [];
  private currentPreset: SoundPreset | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.16;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    this.activeNodes = [];
    this.currentPreset = null;
  }

  public start(preset: SoundPreset): void {
    if (this.currentPreset === preset && this.timerId !== null) return;
    this.stop();

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.currentPreset = preset;
    this.step = 0;

    const intervalMap: Record<SoundPreset, number> = {
      'rain-lofi': 620,
      'cafe-chime': 520,
      'modular-arp': 210,
      'sunset-funk': 270,
      'wheel-ambient': 900,
      'alpine-drone': 1200,
      'kinetic-pulse': 230,
      'grid-percussion': 250,
    };

    const playTick = () => {
      if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
      this.triggerStep(this.ctx, this.masterGain, preset, this.step);
      this.step += 1;
    };

    playTick();
    this.timerId = window.setInterval(playTick, intervalMap[preset]);
  }

  public playLikePop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  private triggerStep(
    ctx: AudioContext,
    dest: AudioNode,
    preset: SoundPreset,
    step: number
  ): void {
    const now = ctx.currentTime;

    const note = (
      freq: number,
      duration: number,
      type: OscillatorType,
      peak: number,
      filterCutoff = 1800
    ) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterCutoff, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + duration + 0.02);
      this.activeNodes.push(osc);
      if (this.activeNodes.length > 24) {
        this.activeNodes.splice(0, this.activeNodes.length - 24);
      }
    };

    switch (preset) {
      case 'rain-lofi': {
        const chords = [
          [220, 261.63, 329.63, 392],
          [174.61, 220, 261.63, 329.63],
          [196, 246.94, 293.66, 349.23],
          [164.81, 196, 246.94, 293.66],
        ];
        const chord = chords[step % chords.length];
        chord.forEach((f, idx) => note(f, 0.58, 'triangle', 0.06 / (idx * 0.25 + 1), 900));
        break;
      }
      case 'cafe-chime': {
        const scale = [392, 440, 523.25, 587.33, 659.25, 523.25];
        note(scale[step % scale.length], 0.45, 'sine', 0.09, 2400);
        if (step % 2 === 0) note(196, 0.7, 'triangle', 0.05, 800);
        break;
      }
      case 'modular-arp': {
        const arp = [130.81, 196, 261.63, 311.13, 392, 311.13, 261.63, 196];
        note(arp[step % arp.length], 0.19, 'sawtooth', 0.075, 1100 + (step % 4) * 350);
        break;
      }
      case 'sunset-funk': {
        const bass = [110, 110, 146.83, 130.81, 98, 98, 130.81, 146.83];
        note(bass[step % bass.length], 0.24, 'triangle', 0.12, 950);
        if (step % 2 === 1) note(440, 0.12, 'sine', 0.05, 2200);
        break;
      }
      case 'wheel-ambient': {
        const pads = [196, 293.66, 329.63, 246.94];
        note(pads[step % pads.length], 0.88, 'sine', 0.08, 700);
        note(pads[(step + 1) % pads.length] * 0.5, 0.88, 'triangle', 0.05, 500);
        break;
      }
      case 'alpine-drone': {
        const drones = [146.83, 220, 164.81, 246.94];
        note(drones[step % drones.length], 1.15, 'sine', 0.09, 650);
        break;
      }
      case 'kinetic-pulse': {
        const pulse = [164.81, 164.81, 246.94, 329.63, 196, 293.66];
        note(pulse[step % pulse.length], 0.21, 'square', 0.045, 1300);
        break;
      }
      case 'grid-percussion': {
        const sub = step % 4 === 0 ? 75 : step % 2 === 0 ? 110 : 220;
        note(sub, 0.18, 'triangle', 0.11, 1200);
        if (step % 4 === 2) note(660, 0.08, 'sine', 0.04, 2800);
        break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();

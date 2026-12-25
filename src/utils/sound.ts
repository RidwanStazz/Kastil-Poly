import type { SoundEmoteId, ThrowableItemType } from '../data/socialData';

/**
 * Lightweight procedural Web Audio API sound effects (no external mp3 files).
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private chatMuted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public isChatMuted(): boolean {
    return this.chatMuted;
  }

  public setChatMuted(mute: boolean): void {
    this.chatMuted = mute;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playDiceRoll(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const clicks = 3;
    for (let i = 0; i < clicks; i++) {
      const jitter = (Math.random() - 0.5) * 110;
      this.playTone(420 + jitter, 0.036, 'triangle', 0.045, i * 0.048, 250 + i * 24);
    }
  }

  public playDiceBounce(intensity: 1 | 2 = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (intensity === 1) {
      this.playTone(215, 0.055, 'triangle', 0.085, 0, 105);
      this.playTone(620, 0.026, 'sine', 0.038, 0.012, 340);
    } else {
      this.playTone(270, 0.036, 'triangle', 0.045, 0, 145);
      this.playTone(720, 0.02, 'sine', 0.022, 0.008, 460);
    }
  }

  public playHop(stepIndex = 0): void {
    const pitchBoost = Math.min(stepIndex * 18, 160);
    this.playTone(320 + pitchBoost, 0.085, 'sine', 0.065, 0, 520 + pitchBoost);
  }

  public playBuy(): void {
    this.playTone(523.25, 0.11, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.08, 0.075);
    this.playTone(783.99, 0.2, 'triangle', 0.09, 0.15);
  }

  public playUpgrade(): void {
    this.playTone(440, 0.09, 'triangle', 0.08, 0);
    this.playTone(554.37, 0.09, 'triangle', 0.08, 0.065);
    this.playTone(659.25, 0.1, 'triangle', 0.085, 0.13);
    this.playTone(880, 0.26, 'sine', 0.1, 0.2);
  }

  public playRent(): void {
    this.playTone(392, 0.12, 'sawtooth', 0.045, 0, 290);
    this.playTone(261.63, 0.22, 'triangle', 0.075, 0.1, 196);
  }

  public playBonus(): void {
    this.playTone(587.33, 0.1, 'sine', 0.08, 0);
    this.playTone(880, 0.22, 'sine', 0.09, 0.08);
  }

  public playDouble(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.09, 0.08);
    this.playTone(783.99, 0.1, 'triangle', 0.09, 0.16);
    this.playTone(1046.5, 0.3, 'triangle', 0.1, 0.24);
  }

  public playPenalty(): void {
    this.playTone(240, 0.14, 'triangle', 0.08, 0, 170);
    this.playTone(180, 0.24, 'triangle', 0.075, 0.12, 120);
  }

  public playWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.65 : 0.13, 'triangle', 0.095, idx * 0.1);
    });
  }

  public playCardFlip(): void {
    this.playTone(340, 0.08, 'sine', 0.06, 0, 720);
    this.playTone(580, 0.12, 'triangle', 0.055, 0.09, 880);
  }

  public playTakeover(): void {
    this.playTone(150, 0.24, 'sawtooth', 0.085, 0, 62);
    this.playTone(220, 0.22, 'triangle', 0.08, 0.05, 110);
    this.playTone(523.25, 0.18, 'triangle', 0.075, 0.18);
  }

  public playBombExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(130, 0.42, 'sawtooth', 0.11, 0, 32);
    this.playTone(90, 0.35, 'triangle', 0.09, 0.04, 28);
    try {
      const length = Math.floor(ctx.sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.2);
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.34);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // ignore audio buffer error
    }
  }

  public playShield(): void {
    this.playTone(587.33, 0.14, 'sine', 0.08, 0, 783.99);
    this.playTone(987.77, 0.24, 'triangle', 0.07, 0.08, 1174.66);
  }

  public playEventChange(): void {
    this.playTone(392, 0.14, 'triangle', 0.075, 0);
    this.playTone(493.88, 0.14, 'triangle', 0.075, 0.11);
    this.playTone(587.33, 0.16, 'triangle', 0.08, 0.22);
    this.playTone(783.99, 0.36, 'sine', 0.09, 0.33);
  }

  public playQuake(): void {
    this.playTone(110, 0.35, 'sawtooth', 0.07, 0, 58);
    this.playTone(85, 0.32, 'triangle', 0.08, 0.12, 48);
  }

  public playTap(): void {
    this.playTone(620, 0.035, 'sine', 0.035, 0, 480);
  }

  public playChatNotify(): void {
    if (this.chatMuted) return;
    this.playTone(660, 0.07, 'sine', 0.045, 0);
    this.playTone(880, 0.11, 'sine', 0.04, 0.055);
  }

  public playEmoteSound(emoteId: SoundEmoteId): void {
    if (this.chatMuted) return;
    switch (emoteId) {
      case 'laugh': {
        [0, 0.09, 0.18, 0.27].forEach((d, i) => {
          this.playTone(540 + i * 55, 0.075, 'triangle', 0.07, d, 720 + i * 40);
        });
        break;
      }
      case 'shock': {
        this.playTone(300, 0.28, 'sine', 0.085, 0, 920);
        this.playTone(880, 0.12, 'triangle', 0.05, 0.22, 620);
        break;
      }
      case 'angry': {
        this.playTone(180, 0.18, 'sawtooth', 0.07, 0, 125);
        this.playTone(150, 0.22, 'sawtooth', 0.065, 0.14, 95);
        break;
      }
      case 'clap': {
        const ctx = this.ensureContext();
        if (!ctx) return;
        [0, 0.12, 0.24].forEach((delay) => {
          try {
            const length = Math.floor(ctx.sampleRate * 0.055);
            const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
              data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.8);
            }
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 1800;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.14, ctx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.055);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            src.start(ctx.currentTime + delay);
          } catch {
            // ignore noise error
          }
        });
        break;
      }
      case 'sultan': {
        this.playTone(784, 0.1, 'triangle', 0.07, 0);
        this.playTone(1046.5, 0.1, 'triangle', 0.07, 0.07);
        this.playTone(1318.5, 0.12, 'sine', 0.08, 0.14);
        this.playTone(1568, 0.3, 'sine', 0.08, 0.22);
        break;
      }
      case 'cry': {
        // Sad descending trombone
        this.playTone(392, 0.18, 'triangle', 0.075, 0, 370);
        this.playTone(349.23, 0.18, 'triangle', 0.075, 0.18, 330);
        this.playTone(311.13, 0.36, 'sawtooth', 0.055, 0.36, 265);
        break;
      }
    }
  }

  public playThrowHit(itemType: ThrowableItemType): void {
    if (this.chatMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    switch (itemType) {
      case 'tomato': {
        // Juicy splat
        this.playTone(220, 0.11, 'sawtooth', 0.065, 0, 85);
        try {
          const length = Math.floor(ctx.sampleRate * 0.14);
          const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.0);
          }
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 1100;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.14, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          src.start();
        } catch {
          // ignore
        }
        break;
      }
      case 'money': {
        // Whoosh + cash chime
        this.playTone(587.33, 0.1, 'sine', 0.065, 0, 987.77);
        this.playTone(1318.5, 0.22, 'triangle', 0.065, 0.08);
        break;
      }
      case 'bomb': {
        // Pop boom
        this.playTone(165, 0.22, 'sawtooth', 0.09, 0, 48);
        this.playTone(95, 0.18, 'triangle', 0.075, 0.04, 34);
        break;
      }
      case 'ice': {
        // Crisp ice clink
        this.playTone(1760, 0.12, 'sine', 0.065, 0, 1480);
        this.playTone(2349, 0.18, 'sine', 0.055, 0.055, 2093);
        break;
      }
    }
  }

  public playTradeSuccess(): void {
    this.playTone(587.33, 0.1, 'triangle', 0.08, 0);
    this.playTone(783.99, 0.11, 'triangle', 0.085, 0.08);
    this.playTone(1046.5, 0.14, 'sine', 0.09, 0.16);
    this.playTone(1318.5, 0.32, 'sine', 0.085, 0.24);
  }

  public playTradeReject(): void {
    this.playTone(310, 0.14, 'triangle', 0.065, 0, 260);
    this.playTone(230, 0.22, 'triangle', 0.06, 0.14, 195);
  }

  public playVoiceBeep(): void {
    if (this.chatMuted) return;
    this.playTone(1120, 0.055, 'sine', 0.045, 0, 1340);
    this.playTone(960, 0.045, 'sine', 0.035, 0.06);
  }
}

export const soundEngine = new SoundEngine();

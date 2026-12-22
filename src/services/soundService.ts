import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type SoundCue =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promotion'
  | 'brilliant'
  | 'blunder'
  | 'game-over';

class SoundService {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private hapticsEnabled = true;

  public configure(soundEnabled: boolean, hapticsEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.hapticsEnabled = hapticsEnabled;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delaySec = 0,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.01);
  }

  public async play(cue: SoundCue): Promise<void> {
    if (this.soundEnabled) {
      switch (cue) {
        case 'move':
          this.tone(240, 0.075, 'triangle', 0.12, 0, 145);
          break;
        case 'capture':
          this.tone(190, 0.095, 'sawtooth', 0.13, 0, 85);
          this.tone(420, 0.04, 'triangle', 0.08, 0.01, 200);
          break;
        case 'castle':
          this.tone(230, 0.065, 'triangle', 0.12, 0, 160);
          this.tone(290, 0.075, 'triangle', 0.12, 0.075, 190);
          break;
        case 'check':
          this.tone(620, 0.11, 'sine', 0.14, 0, 520);
          this.tone(930, 0.09, 'triangle', 0.08, 0.02, 740);
          break;
        case 'promotion':
          this.tone(440, 0.08, 'triangle', 0.11, 0);
          this.tone(554.37, 0.08, 'triangle', 0.11, 0.06);
          this.tone(659.25, 0.12, 'triangle', 0.13, 0.12);
          break;
        case 'brilliant':
          this.tone(523.25, 0.09, 'sine', 0.12, 0);
          this.tone(659.25, 0.09, 'sine', 0.12, 0.06);
          this.tone(783.99, 0.11, 'sine', 0.13, 0.12);
          this.tone(1046.5, 0.18, 'triangle', 0.12, 0.18);
          break;
        case 'blunder':
          this.tone(260, 0.14, 'sawtooth', 0.11, 0, 185);
          this.tone(175, 0.2, 'sawtooth', 0.12, 0.1, 110);
          break;
        case 'game-over':
          this.tone(392, 0.11, 'triangle', 0.12, 0);
          this.tone(493.88, 0.11, 'triangle', 0.12, 0.09);
          this.tone(587.33, 0.22, 'triangle', 0.14, 0.18);
          break;
      }
    }

    if (this.hapticsEnabled) {
      await this.triggerHaptic(cue);
    }
  }

  private async triggerHaptic(cue: SoundCue): Promise<void> {
    try {
      if (Capacitor.isNativePlatform()) {
        if (cue === 'blunder') {
          await Haptics.notification({ type: NotificationType.Error });
        } else if (cue === 'brilliant' || cue === 'promotion' || cue === 'game-over') {
          await Haptics.notification({ type: NotificationType.Success });
        } else if (cue === 'capture' || cue === 'check') {
          await Haptics.impact({ style: ImpactStyle.Medium });
        } else {
          await Haptics.impact({ style: ImpactStyle.Light });
        }
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        const ms = cue === 'blunder' ? 40 : cue === 'capture' || cue === 'check' ? 20 : 10;
        navigator.vibrate(ms);
      }
    } catch {
      // Silently ignore haptics errors on unsupported devices
    }
  }
}

export const soundService = new SoundService();

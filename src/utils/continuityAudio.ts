/**
 * Synthesizes authentic benchtop digital multimeter continuity piezo tones
 * using the Web Audio API (zero external audio files, zero bundle overhead).
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Play a crisp multimeter continuity beep.
 * - 'signal': classic 2.75 kHz Fluke-style continuity chirp (~120 ms)
 * - 'rail': distinct double-tone beep for VCC / GND power planes
 * - 'open': soft muted low tap for unconnected (NC) pins
 */
export function playContinuityBeep(kind: 'signal' | 'rail' | 'open' = 'signal'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (kind === 'open') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
      return;
    }

    const triggerTone = (startOffset: number, freqHz: number, durationSec: number, peakGain: number) => {
      const t0 = now + startOffset;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqHz, t0);

      // Subtle 2nd harmonic gives the crisp piezo buzzer timbre without harshness
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freqHz * 2, t0);
      harmGain.gain.setValueAtTime(0.18, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.007);
      gain.gain.setValueAtTime(peakGain, t0 + Math.max(0.012, durationSec - 0.028));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

      osc.connect(gain);
      harmonic.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t0);
      harmonic.start(t0);
      osc.stop(t0 + durationSec + 0.01);
      harmonic.stop(t0 + durationSec + 0.01);
    };

    if (kind === 'rail') {
      triggerTone(0, 2450, 0.075, 0.065);
      triggerTone(0.095, 2950, 0.09, 0.07);
    } else {
      triggerTone(0, 2760, 0.125, 0.075);
    }
  } catch {
    // Silently ignore restricted autoplay contexts
  }
}

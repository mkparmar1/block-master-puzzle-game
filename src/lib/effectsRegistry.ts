/**
 * Reusable Effect Design System for Block Master Puzzle.
 * Every visual, audio, and haptic effect registers its timing, easing,
 * particle budget, and accessibility behavior in one place.
 */

export type AudioCue =
  | 'pickup'
  | 'place'
  | 'snap'
  | 'line_single'
  | 'line_multi'
  | 'combo'
  | 'new_record'
  | 'invalid'
  | 'game_over'
  | 'refresh';

export interface EffectSpec {
  name: string;
  trigger: string;
  durationMs: number;
  easing: string;
  maxParticles: number;
  audioCue?: AudioCue;
  hapticPattern?: number | number[];
}

export const EFFECT_REGISTRY: Record<string, EffectSpec> = {
  blockPickup: {
    name: 'Floating Drag Preview',
    trigger: 'pointerdown on tray block',
    durationMs: 120,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    maxParticles: 0,
    audioCue: 'pickup',
  },
  blockSnap: {
    name: 'Grid Snap Feedback',
    trigger: 'valid block placement',
    durationMs: 130,
    easing: 'ease-out',
    maxParticles: 0,
    audioCue: 'snap',
  },
  blockLanding: {
    name: 'Block Landing Impact',
    trigger: 'valid block placement',
    durationMs: 200,
    easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    maxParticles: 6,
    audioCue: 'place',
    hapticPattern: 35,
  },
  lineFlash: {
    name: 'Completion Flash',
    trigger: '1+ lines completed',
    durationMs: 150,
    easing: 'ease-out',
    maxParticles: 0,
  },
  energySweep: {
    name: 'Energy Sweep',
    trigger: '1+ lines completed',
    durationMs: 300,
    easing: 'ease-out',
    maxParticles: 0,
    audioCue: 'line_single',
    hapticPattern: 40,
  },
  particleDissolve: {
    name: 'Particle Dissolve',
    trigger: '1+ lines completed',
    durationMs: 380,
    easing: 'ease-out',
    maxParticles: 12,
  },
  microShatter: {
    name: 'Micro Shatter',
    trigger: '2+ simultaneous lines cleared',
    durationMs: 420,
    easing: 'ease-out',
    maxParticles: 12,
    audioCue: 'line_multi',
    hapticPattern: [45, 35, 55],
  },
  floatingScore: {
    name: 'Floating Score Text',
    trigger: 'score awarded on clear',
    durationMs: 650,
    easing: 'ease-out',
    maxParticles: 0,
  },
  comboPopup: {
    name: 'Combo Pop-Up',
    trigger: 'combo >= 2 or multi-clear',
    durationMs: 550,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    maxParticles: 0,
    audioCue: 'combo',
    hapticPattern: [60, 40, 80],
  },
  newRecord: {
    name: 'New Record Celebration',
    trigger: 'score exceeds previous highScore',
    durationMs: 1300,
    easing: 'ease-out',
    maxParticles: 24,
    audioCue: 'new_record',
    hapticPattern: [80, 40, 120],
  },
  invalidPlacement: {
    name: 'Placement Rejection Shake',
    trigger: 'drop on occupied cell',
    durationMs: 260,
    easing: 'ease-in-out',
    maxParticles: 0,
    audioCue: 'invalid',
    hapticPattern: 25,
  },
  gameOverTransition: {
    name: 'Board Freeze and Fade',
    trigger: 'isGameOver becomes true',
    durationMs: 600,
    easing: 'ease-out',
    maxParticles: 0,
    audioCue: 'game_over',
    hapticPattern: [90, 50, 90],
  },
};

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let sharedAudioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function tone(
  ctx: AudioContext,
  startFreq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delaySec = 0
): void {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  gain.gain.setValueAtTime(Math.max(0.001, volume), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playEffectAudio(
  cue: AudioCue,
  soundEnabled: boolean,
  soundVolume: number,
  combo = 1
): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const vol = Math.max(0.05, Math.min(1, soundVolume));

    switch (cue) {
      case 'pickup':
        tone(ctx, 300, 420, 0.055, 'sine', vol * 0.45);
        break;
      case 'place':
        tone(ctx, 240, 320, 0.08, 'triangle', vol * 0.85);
        break;
      case 'snap':
        tone(ctx, 520, 360, 0.04, 'sine', vol * 0.5, 0.02);
        break;
      case 'line_single': {
        const mult = Math.min(1.5, 1 + Math.max(0, combo - 1) * 0.07);
        tone(ctx, 440 * mult, 720 * mult, 0.18, 'sine', vol * 0.85);
        break;
      }
      case 'line_multi': {
        const mult = Math.min(1.4, 1 + Math.max(0, combo - 1) * 0.06);
        tone(ctx, 440 * mult, 660 * mult, 0.2, 'sine', vol * 0.8);
        tone(ctx, 554 * mult, 830 * mult, 0.22, 'triangle', vol * 0.6, 0.04);
        tone(ctx, 659 * mult, 988 * mult, 0.24, 'sine', vol * 0.65, 0.08);
        break;
      }
      case 'combo': {
        const mult = Math.min(1.7, 1 + Math.max(0, combo - 1) * 0.1);
        tone(ctx, 520 * mult, 920 * mult, 0.2, 'triangle', vol * 0.75, 0.05);
        break;
      }
      case 'new_record':
        tone(ctx, 523, 523, 0.14, 'triangle', vol * 0.7, 0);
        tone(ctx, 659, 659, 0.14, 'triangle', vol * 0.7, 0.09);
        tone(ctx, 784, 784, 0.16, 'triangle', vol * 0.75, 0.18);
        tone(ctx, 1046, 1175, 0.3, 'sine', vol * 0.85, 0.27);
        break;
      case 'invalid':
        tone(ctx, 180, 110, 0.14, 'sawtooth', vol * 0.45);
        break;
      case 'game_over':
        tone(ctx, 392, 311, 0.22, 'triangle', vol * 0.65, 0);
        tone(ctx, 294, 196, 0.34, 'sine', vol * 0.6, 0.16);
        break;
      case 'refresh':
        tone(ctx, 360, 520, 0.12, 'sine', vol * 0.85);
        break;
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function triggerEffectHaptic(
  pattern: number | number[],
  hapticEnabled: boolean
): void {
  if (!hapticEnabled || prefersReducedMotion()) return;
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
}

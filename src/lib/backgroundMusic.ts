/**
 * Royalty-free, procedural Aztec Temple ambient background music engine.
 * Synthesizes a soothing marimba + warm pad + temple chime loop via WebAudio
 * with zero external audio assets or copyright dependencies.
 */

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let padFilter: BiquadFilterNode | null = null;
let schedulerId: number | null = null;

let isEnabled = true;
let targetVolume = 0.45;
let tempPaused = false;
let currentStep = 0;
let nextNoteTime = 0;
let lifecycleBound = false;

const STEP_DURATION_SEC = 60 / 84 / 2; // 84 BPM eighth-note (~0.357s)
const LOOKAHEAD_SEC = 0.14;
const SCHEDULER_MS = 65;

// 4-bar calming Dorian/pentatonic temple progression (32 eighth-note steps)
// Frequencies in Hz
const PAD_CHORDS: number[][] = [
  [146.83, 220.0, 261.63, 329.63], // Dm9: D3, A3, C4, E4
  [116.54, 174.61, 220.0, 293.66], // Bbmaj7: Bb2, F3, A3, D4
  [98.0, 146.83, 174.61, 233.08],  // Gm7: G2, D3, F3, Bb3
  [110.0, 164.81, 220.0, 261.63],  // Am7: A2, E3, A3, C4
];

// Gentle marimba arpeggio melody across 32 eighth-note steps (0 = rest)
const MARIMBA_STEPS: number[] = [
  // Bar 1 (Dm9)
  293.66, 0, 329.63, 349.23, 440.0, 0, 349.23, 329.63,
  // Bar 2 (Bbmaj7)
  233.08, 0, 293.66, 349.23, 440.0, 0, 349.23, 293.66,
  // Bar 3 (Gm7)
  196.0, 0, 293.66, 349.23, 392.0, 0, 349.23, 293.66,
  // Bar 4 (Am7)
  220.0, 0, 261.63, 329.63, 440.0, 0, 329.63, 261.63,
];

// Soft temple chime notes on bar starts (step 0 and step 16)
const CHIME_STEPS: Record<number, number> = {
  0: 587.33,  // D5
  16: 523.25, // C5
};

function ensureAudioGraph(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.connect(ctx.destination);

    padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(850, ctx.currentTime);
    padFilter.Q.setValueAtTime(0.7, ctx.currentTime);
    padFilter.connect(masterGain);
  }
  return ctx;
}

function updateMasterGain(): void {
  if (!ctx || !masterGain) return;
  const hidden = typeof document !== 'undefined' && document.hidden;
  const active = isEnabled && !tempPaused && !hidden;
  const level = active ? Math.max(0, Math.min(1, targetVolume)) * 0.24 : 0;
  const now = ctx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setTargetAtTime(level, now, 0.12);
}

function schedulePadChord(time: number, freqs: number[]): void {
  if (!ctx || !padFilter) return;
  const duration = STEP_DURATION_SEC * 8;
  freqs.forEach((freq) => {
    if (!ctx || !padFilter) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.09, time + 0.55);
    gain.gain.setValueAtTime(0.08, time + duration - 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(padFilter);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  });
}

function scheduleMarimba(time: number, freq: number): void {
  if (!ctx || !masterGain) return;
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.16, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);

  overGain.gain.setValueAtTime(0.0001, time);
  overGain.gain.linearRampToValueAtTime(0.035, time + 0.008);
  overGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  gain.connect(masterGain);

  osc.start(time);
  overtone.start(time);
  osc.stop(time + 0.48);
  overtone.stop(time + 0.2);
}

function scheduleChime(time: number, freq: number): void {
  if (!ctx || !masterGain) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.08, time + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.8);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(time);
  osc.stop(time + 1.9);
}

function schedulerTick(): void {
  if (!ctx || ctx.state !== 'running') return;
  const hidden = typeof document !== 'undefined' && document.hidden;
  if (!isEnabled || tempPaused || hidden) return;

  while (nextNoteTime < ctx.currentTime + LOOKAHEAD_SEC) {
    if (currentStep % 8 === 0) {
      const chordIdx = Math.floor(currentStep / 8) % PAD_CHORDS.length;
      schedulePadChord(nextNoteTime, PAD_CHORDS[chordIdx]);
    }
    const marimbaFreq = MARIMBA_STEPS[currentStep];
    if (marimbaFreq > 0) {
      scheduleMarimba(nextNoteTime, marimbaFreq);
    }
    const chimeFreq = CHIME_STEPS[currentStep];
    if (chimeFreq) {
      scheduleChime(nextNoteTime, chimeFreq);
    }
    nextNoteTime += STEP_DURATION_SEC;
    currentStep = (currentStep + 1) % MARIMBA_STEPS.length;
  }
}

function startScheduler(): void {
  if (!ctx) return;
  if (schedulerId === null) {
    nextNoteTime = ctx.currentTime + 0.05;
    schedulerId = window.setInterval(schedulerTick, SCHEDULER_MS);
  }
}

export function unlockAndStartMusic(): void {
  if (!isEnabled || tempPaused) return;
  const audioCtx = ensureAudioGraph();
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().then(() => {
      if (audioCtx.state === 'running') {
        nextNoteTime = audioCtx.currentTime + 0.05;
        updateMasterGain();
        startScheduler();
      }
    });
  } else {
    updateMasterGain();
    startScheduler();
  }
}

export function syncMusicState(enabled: boolean, volume: number): void {
  isEnabled = enabled;
  targetVolume = volume;
  if (!ctx) {
    if (enabled) unlockAndStartMusic();
    return;
  }
  if (enabled && !tempPaused && ctx.state === 'suspended') {
    void ctx.resume().then(() => {
      updateMasterGain();
      startScheduler();
    });
  } else {
    updateMasterGain();
    if (enabled) startScheduler();
  }
}

export function setMusicTemporaryPause(paused: boolean): void {
  tempPaused = paused;
  updateMasterGain();
  if (!paused && isEnabled && ctx && ctx.state === 'running') {
    nextNoteTime = ctx.currentTime + 0.08;
  }
}

export function initMusicLifecycle(): () => void {
  if (lifecycleBound || typeof window === 'undefined') return () => {};
  lifecycleBound = true;

  const onFirstGesture = () => {
    unlockAndStartMusic();
  };
  const onVisibility = () => {
    if (!ctx) return;
    if (document.hidden) {
      updateMasterGain();
      if (ctx.state === 'running') void ctx.suspend();
    } else if (isEnabled && !tempPaused) {
      void ctx.resume().then(() => {
        if (ctx) nextNoteTime = ctx.currentTime + 0.08;
        updateMasterGain();
        startScheduler();
      });
    }
  };

  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onVisibility);

  return () => {
    lifecycleBound = false;
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onVisibility);
  };
}

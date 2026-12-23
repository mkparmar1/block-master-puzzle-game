import { vfxPool } from '../components/CanvasVfxLayer';
import { playEffectAudio, prefersReducedMotion, triggerEffectHaptic } from './effectsRegistry';
import type { ClearEventSnapshot } from '../store/useGameStore';
import { displayColor } from '../game/surges';

export interface DirectorTuning {
  durationScale: number;
  intensity: number;
  particleCountScale: number;
}

const DEFAULT_TUNING: DirectorTuning = {
  durationScale: 1,
  intensity: 1,
  particleCountScale: 1,
};

/**
 * Event-driven GameAnimationDirector.
 * Coordinates multi-stage sequences (Anticipation -> Sweep -> Destruction -> Score)
 * with safe cancellation and zero coupling to gameplay scoring.
 */
class GameAnimationDirector {
  private timers = new Set<ReturnType<typeof setTimeout>>();
  public tuning: DirectorTuning = { ...DEFAULT_TUNING };

  private schedule(fn: () => void, ms: number): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, Math.max(0, ms * this.tuning.durationScale));
    this.timers.add(t);
  }

  cancelAll(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    vfxPool.clear();
  }

  playBlockPlaced(
    x: number,
    y: number,
    color: string,
    soundEnabled: boolean,
    soundVolume: number,
    hapticEnabled: boolean
  ): void {
    playEffectAudio('place', soundEnabled, soundVolume);
    playEffectAudio('snap', soundEnabled, soundVolume);
    triggerEffectHaptic(35, hapticEnabled);
    const count = Math.max(2, Math.round(5 * this.tuning.particleCountScale));
    vfxPool.emitLanding(x, y, displayColor(color), count, this.tuning.durationScale);
  }

  playLineCompleted(
    event: ClearEventSnapshot,
    gridEl: HTMLElement | null,
    soundEnabled: boolean,
    soundVolume: number,
    hapticEnabled: boolean,
    onSweep: (rows: number[], cols: number[]) => void,
    onShake?: () => void
  ): void {
    const isMulti = event.lines >= 2;
    playEffectAudio(isMulti ? 'line_multi' : 'line_single', soundEnabled, soundVolume, event.combo);
    if (event.combo > 1) {
      playEffectAudio('combo', soundEnabled, soundVolume, event.combo);
    }
    triggerEffectHaptic(isMulti ? [45, 35, 60] : 40, hapticEnabled);

    const board = (gridEl?.querySelector('.gs-grid') as HTMLElement | null) ?? gridEl;
    if (board && !prefersReducedMotion()) {
      onSweep(event.rows, event.cols);

      // Per-cell dissolve & shatter timed with the energy sweep
      const gridRect = board.getBoundingClientRect();
      const size = Math.round(Math.sqrt(board.children.length)) || 8;
      const dissolveCount = Math.max(2, Math.round((isMulti ? 4 : 3) * this.tuning.particleCountScale));
      const shatterCount = Math.max(2, Math.round(4 * this.tuning.particleCountScale));

      this.schedule(() => {
        for (const cell of event.cells) {
          const child = board.children[cell.row * size + cell.col] as HTMLElement | undefined;
          const r = child?.getBoundingClientRect();
          const cx = r ? r.left + r.width / 2 : gridRect.left + ((cell.col + 0.5) / size) * gridRect.width;
          const cy = r ? r.top + r.height / 2 : gridRect.top + ((cell.row + 0.5) / size) * gridRect.height;
          const c = displayColor(cell.color);
          vfxPool.emitDissolve(cx, cy, c, dissolveCount, this.tuning.durationScale);
          if (isMulti) {
            vfxPool.emitShatter(cx, cy, c, shatterCount, this.tuning.durationScale);
          }
        }
      }, 65);

      if (isMulti && onShake && this.tuning.intensity > 0.2) {
        this.schedule(onShake, 40);
      }
    }
  }

  playGameOver(soundEnabled: boolean, soundVolume: number, hapticEnabled: boolean): void {
    this.cancelAll();
    playEffectAudio('game_over', soundEnabled, soundVolume);
    triggerEffectHaptic([90, 50, 90], hapticEnabled);
  }
}

export const animationDirector = new GameAnimationDirector();

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows game state, pure functions only. A tap updates the state at once (the arrow
 * is removed immediately), so the slide-out animation never blocks the next tap.
 */

import { Arrow, ArrowLevel } from './types';
import { arrowShapeProblem, firstBlocker, hasOverlap, occupancy } from './rules';
import { GENERATOR_VERSION, MAX_BOARD_SIZE } from './config';

export const START_LIVES = 3;

export type ArrowStatus = 'playing' | 'complete' | 'over';

export interface ArrowGameState {
  level: number;
  size: number;
  /** Arrows still on the board */
  arrows: Arrow[];
  lives: number;
  status: ArrowStatus;
  /** The rewarded extra life can be used once per level */
  extraLifeUsed: boolean;
  /** Generator that built this board */
  generatorVersion: number;
}

export type TapOutcome =
  | { kind: 'cleared'; arrow: Arrow }
  | { kind: 'blocked'; arrow: Arrow; blockerId: number }
  | { kind: 'ignored' };

export function newGame(level: ArrowLevel): ArrowGameState {
  return {
    level: level.level,
    size: level.size,
    arrows: level.arrows.map((a) => ({ ...a, cells: [...a.cells] })),
    lives: START_LIVES,
    status: 'playing',
    extraLifeUsed: false,
    generatorVersion: level.generatorVersion,
  };
}

/**
 * One tap on an arrow. A free arrow leaves; a blocked one costs a life. Taps on an arrow that
 * is already gone, or after the level ended, are ignored.
 */
export function tapArrow(state: ArrowGameState, arrowId: number): { state: ArrowGameState; outcome: TapOutcome } {
  if (state.status !== 'playing') return { state, outcome: { kind: 'ignored' } };
  const arrow = state.arrows.find((a) => a.id === arrowId);
  if (!arrow) return { state, outcome: { kind: 'ignored' } };
  const blocker = firstBlocker(arrow, occupancy(state.arrows, state.size), state.size);
  if (blocker === null) {
    const arrows = state.arrows.filter((a) => a.id !== arrowId);
    return { state: { ...state, arrows, status: arrows.length === 0 ? 'complete' : 'playing' }, outcome: { kind: 'cleared', arrow } };
  }
  const lives = state.lives - 1;
  return { state: { ...state, lives, status: lives <= 0 ? 'over' : 'playing' }, outcome: { kind: 'blocked', arrow, blockerId: blocker } };
}

/** Rewarded ad on Game Over: one extra life, once per level */
export function grantExtraLife(state: ArrowGameState): ArrowGameState {
  if (state.status !== 'over' || state.extraLifeUsed) return state;
  return { ...state, lives: 1, status: 'playing', extraLifeUsed: true };
}

// ---- Saves: the full board in progress, so closing the app never loses the level ----

export const ARROW_SAVE_VERSION = 1;

export interface ArrowSave {
  saveVersion: number;
  generatorVersion: number;
  level: number;
  size: number;
  arrows: { id: number; cells: [number, number][]; dir: Arrow['dir'] }[];
  lives: number;
  status: ArrowStatus;
  extraLifeUsed: boolean;
}

export function toSave(s: ArrowGameState): ArrowSave {
  return {
    saveVersion: ARROW_SAVE_VERSION,
    generatorVersion: s.generatorVersion,
    level: s.level,
    size: s.size,
    arrows: s.arrows.map((a) => ({ id: a.id, cells: a.cells.map(([r, c]) => [r, c] as [number, number]), dir: a.dir })),
    lives: s.lives,
    status: s.status,
    extraLifeUsed: s.extraLifeUsed,
  };
}

/**
 * Restores a save. The board comes from the save, not from the generator, so a later change to
 * the difficulty table can't change a level in progress. Anything malformed returns null and the
 * level is simply started fresh.
 */
export function fromSave(raw: unknown): ArrowGameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<ArrowSave>;
  if (s.saveVersion !== ARROW_SAVE_VERSION) return null;
  if (typeof s.level !== 'number' || s.level < 1 || typeof s.size !== 'number' || s.size < 2 || s.size > MAX_BOARD_SIZE) return null;
  if (!Array.isArray(s.arrows) || typeof s.lives !== 'number') return null;
  if (s.status !== 'playing' && s.status !== 'complete' && s.status !== 'over') return null;
  const arrows: Arrow[] = s.arrows.map((a) => ({ id: a.id, cells: a.cells.map(([r, c]) => [r, c] as const), dir: a.dir }));
  if (arrows.some((a) => arrowShapeProblem(a, s.size as number) !== null) || hasOverlap(arrows, s.size)) return null;
  return {
    level: s.level,
    size: s.size,
    arrows,
    lives: Math.max(0, Math.min(START_LIVES, s.lives)),
    status: s.status,
    extraLifeUsed: Boolean(s.extraLifeUsed),
    generatorVersion: typeof s.generatorVersion === 'number' ? s.generatorVersion : GENERATOR_VERSION,
  };
}

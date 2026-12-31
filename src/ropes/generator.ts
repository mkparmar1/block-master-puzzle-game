/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createRng } from '../traffic/rng';
import { emptyHoles, hasAnyCrossing, Rope, RopeBoard, ropesCross } from './game';
import { solve } from './solver';

export const GENERATOR_VERSION = 4;

/** Difficulty by level: grid, rope count and spare moves above the solver's solution */
export const ROPE_BANDS: ReadonlyArray<{ fromLevel: number; rows: number; cols: number; ropes: number; spare: number }> = [
  { fromLevel: 1, rows: 4, cols: 3, ropes: 2, spare: 2 },
  { fromLevel: 2, rows: 4, cols: 3, ropes: 3, spare: 2 },
  { fromLevel: 4, rows: 4, cols: 4, ropes: 4, spare: 2 },
  { fromLevel: 9, rows: 5, cols: 4, ropes: 5, spare: 2 },
  { fromLevel: 21, rows: 5, cols: 5, ropes: 6, spare: 2 },
  { fromLevel: 41, rows: 6, cols: 5, ropes: 7, spare: 2 },
  { fromLevel: 81, rows: 5, cols: 5, ropes: 8, spare: 2 },
];

export function bandForLevel(level: number) {
  let band = ROPE_BANDS[0];
  for (const b of ROPE_BANDS) if (level >= b.fromLevel) band = b;
  return band;
}

/** Validates that a generated puzzle has unique holes, initial crossings, free slots, and a solution */
export function validatePuzzle(board: RopeBoard): { valid: boolean; reason?: string; par?: number } {
  const { rows, cols, ropes } = board;
  const totalHoles = rows * cols;
  if (rows <= 0 || cols <= 0 || ropes.length === 0) return { valid: false, reason: 'invalid dimensions' };

  const used = new Set<number>();
  for (const r of ropes) {
    for (const h of r.ends) {
      if (h < 0 || h >= totalHoles) return { valid: false, reason: 'hole out of bounds' };
      if (used.has(h)) return { valid: false, reason: 'duplicate endpoint hole' };
      used.add(h);
    }
  }
  if (emptyHoles(board).length < 1) return { valid: false, reason: 'no empty holes' };
  if (!hasAnyCrossing(ropes, cols)) return { valid: false, reason: 'no initial crossings' };

  const solution = solve(board, 12, 14);
  if (!solution || solution.length === 0) return { valid: false, reason: 'unsolvable' };
  return { valid: true, par: solution.length };
}

/** Seeded random tangle, kept only if every rope starts crossed and the solver can finish it */
export function generateLevel(level: number): { board: RopeBoard; par: number; spare: number } {
  const { rows, cols, ropes: count, spare } = bandForLevel(level);
  const rng = createRng(`temple-ropes-v${GENERATOR_VERSION}-level-${level}`);
  for (let attempt = 0; attempt < 500; attempt++) {
    const holes = Array.from({ length: rows * cols }, (_, i) => i);
    for (let i = holes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [holes[i], holes[j]] = [holes[j], holes[i]];
    }
    const ropes: Rope[] = Array.from({ length: count }, (_, id) => ({ id, ends: [holes[id * 2], holes[id * 2 + 1]] }));
    if (!ropes.every((a) => ropes.some((b) => a !== b && ropesCross(a, b, cols)))) continue;
    const board = { rows, cols, ropes };
    const solution = solve(board, 12, 14);
    const minMoves = count <= 2 ? 1 : Math.max(2, count - 1);
    if (solution && solution.length >= minMoves) return { board, par: solution.length, spare };
  }
  throw new Error(`No Temple Ropes board for level ${level}`);
}

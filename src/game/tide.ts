/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Rising Tide: every few moves a new row of blocks pushes in from the bottom (or, every third
 * time, from the top). The new row always has gaps, so it never clears by itself.
 * A tide is skipped when the edge it pushes toward is not empty, so it never ends a run on its own.
 */

import { Grid, checkLines } from './gridLogic';

export const DEFAULT_TIDE_EVERY = 12;
/** Countdown shown in the HUD from this many moves before a tide */
export const TIDE_WARNING_MOVES = 3;
/** Every Nth tide comes down from the top instead of up from the bottom */
export const TIDE_FROM_TOP_EVERY = 3;

const TIDE_COLORS = ['#FF5252', '#448AFF', '#FFD740', '#69F0AE', '#E040FB', '#FFAB40', '#40C4FF'];

export type TideDirection = 'up' | 'down';

export function tideDirection(tideCount: number): TideDirection {
  return (tideCount + 1) % TIDE_FROM_TOP_EVERY === 0 ? 'down' : 'up';
}

/** A row with `gaps` empty cells (at least 2, at most half the row) */
export function makeTideRow(size: number, gaps: number, random: () => number = Math.random): (string | null)[] {
  const holes = Math.max(2, Math.min(Math.floor(size / 2), gaps));
  const row: (string | null)[] = Array.from({ length: size }, () => TIDE_COLORS[Math.floor(random() * TIDE_COLORS.length)]);
  const cols = Array.from({ length: size }, (_, i) => i);
  for (let i = 0; i < holes; i++) {
    const pick = cols.splice(Math.floor(random() * cols.length), 1)[0];
    row[pick] = null;
  }
  return row;
}

/**
 * Pushes a new row in. `up`: everything moves up one row and the new row fills the bottom.
 * `down`: everything moves down and the new row fills the top. Returns null when the far edge
 * has blocks (nothing is ever pushed off the board). Columns completed by the push clear
 * straight away, without points.
 */
export function applyTide(
  grid: Grid,
  direction: TideDirection,
  random: () => number = Math.random,
): { grid: Grid; clearedLines: number } | null {
  const size = grid.length;
  const edge = direction === 'up' ? grid[0] : grid[size - 1];
  if (edge.some((c) => c !== null)) return null;
  const gaps = size >= 10 ? 3 : 2;
  const row = makeTideRow(size, gaps, random);
  const moved = direction === 'up'
    ? [...grid.slice(1).map((r) => [...r]), row]
    : [row, ...grid.slice(0, size - 1).map((r) => [...r])];
  const { newGrid, clearedLines } = checkLines(moved);
  return { grid: newGrid, clearedLines };
}

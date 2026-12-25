/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Direction an arrowhead points */
export type Dir = 'U' | 'D' | 'L' | 'R';

/** A board cell: [row, col], row 0 at the top */
export type Cell = readonly [number, number];

export const DIR_STEP: Record<Dir, Cell> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

/**
 * One arrow: a bent line over 2+ connected cells.
 * `cells` runs from the tail to the head; the head is the last cell.
 * The cell before the head is directly behind it (opposite `dir`), so the head
 * points straight out of the body.
 */
export interface Arrow {
  id: number;
  cells: Cell[];
  dir: Dir;
}

/** A generated level */
export interface ArrowLevel {
  level: number;
  size: number;
  /** In placement order. Removing them in reverse order always solves the level. */
  arrows: Arrow[];
  /** Which generator built this board (saves keep the board, so a later change can't break it) */
  generatorVersion: number;
}

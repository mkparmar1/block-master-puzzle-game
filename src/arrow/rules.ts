/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows rules, pure functions only (no React). An arrow can leave when every cell
 * from its head to the board edge, in the head's direction, is empty.
 */

import { Arrow, Cell, DIR_STEP, Dir } from './types';

export const cellKey = (r: number, c: number, size: number) => r * size + c;
export const inBounds = (r: number, c: number, size: number) => r >= 0 && r < size && c >= 0 && c < size;
export const headOf = (a: Arrow): Cell => a.cells[a.cells.length - 1];

/** Cells from just past the head to the board edge, in the head's direction */
export function exitPath(a: Arrow, size: number): Cell[] {
  const [dr, dc] = DIR_STEP[a.dir];
  const [hr, hc] = headOf(a);
  const out: Cell[] = [];
  for (let r = hr + dr, c = hc + dc; inBounds(r, c, size); r += dr, c += dc) out.push([r, c]);
  return out;
}

/** cell index -> arrow id, -1 for empty */
export function occupancy(arrows: readonly Arrow[], size: number): Int32Array {
  const occ = new Int32Array(size * size).fill(-1);
  for (const a of arrows) for (const [r, c] of a.cells) occ[cellKey(r, c, size)] = a.id;
  return occ;
}

/** Id of the first arrow in the way, or null if the arrow can leave */
export function firstBlocker(a: Arrow, occ: Int32Array, size: number): number | null {
  for (const [r, c] of exitPath(a, size)) {
    const id = occ[cellKey(r, c, size)];
    if (id !== -1 && id !== a.id) return id;
  }
  return null;
}

export const isFree = (a: Arrow, occ: Int32Array, size: number) => firstBlocker(a, occ, size) === null;

/** How many arrows are blocked right now */
export function blockedCount(arrows: readonly Arrow[], size: number): number {
  const occ = occupancy(arrows, size);
  return arrows.filter((a) => !isFree(a, occ, size)).length;
}

/** Arrows that can leave right now (hint candidates) */
export function freeArrows(arrows: readonly Arrow[], size: number): Arrow[] {
  const occ = occupancy(arrows, size);
  return arrows.filter((a) => isFree(a, occ, size));
}

const dirBetween = (from: Cell, to: Cell): Dir | null => {
  const dr = to[0] - from[0];
  const dc = to[1] - from[1];
  if (dr === -1 && dc === 0) return 'U';
  if (dr === 1 && dc === 0) return 'D';
  if (dr === 0 && dc === -1) return 'L';
  if (dr === 0 && dc === 1) return 'R';
  return null;
};

/**
 * Shape check for one arrow: 2+ cells, all on the board, each next to the previous one,
 * no cell twice, the cell behind the head in line with the head's direction, and its own
 * body not on its own exit path.
 */
export function arrowShapeProblem(a: Arrow, size: number): string | null {
  if (a.cells.length < 2) return 'shorter than 2 cells';
  const seen = new Set<number>();
  for (let i = 0; i < a.cells.length; i++) {
    const [r, c] = a.cells[i];
    if (!inBounds(r, c, size)) return `cell ${r},${c} off the board`;
    const k = cellKey(r, c, size);
    if (seen.has(k)) return `cell ${r},${c} used twice`;
    seen.add(k);
    if (i > 0 && !dirBetween(a.cells[i - 1], a.cells[i])) return `cells ${i - 1} and ${i} not connected`;
  }
  const behind = a.cells[a.cells.length - 2];
  if (dirBetween(behind, headOf(a)) !== a.dir) return 'head does not point away from its body';
  for (const [r, c] of exitPath(a, size)) if (seen.has(cellKey(r, c, size))) return 'body lies on its own exit path';
  return null;
}

/** True if any cell is covered by two arrows */
export function hasOverlap(arrows: readonly Arrow[], size: number): boolean {
  const seen = new Set<number>();
  for (const a of arrows) for (const [r, c] of a.cells) {
    const k = cellKey(r, c, size);
    if (seen.has(k)) return true;
    seen.add(k);
  }
  return false;
}

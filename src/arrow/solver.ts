/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows solver: keep removing any arrow that can leave. Removing an arrow only ever
 * frees cells, so it can never make another arrow stuck: if this greedy loop clears the
 * board, the level is solvable, and if it gets stuck, no order of taps can solve it.
 */

import { Arrow } from './types';
import { cellKey, isFree, occupancy } from './rules';

/** Ids in a working removal order, or null if the board can't be cleared */
export function solve(arrows: readonly Arrow[], size: number): number[] | null {
  const occ = occupancy(arrows, size);
  const left = [...arrows];
  const order: number[] = [];
  while (left.length > 0) {
    const i = left.findIndex((a) => isFree(a, occ, size));
    if (i === -1) return null;
    const [a] = left.splice(i, 1);
    for (const [r, c] of a.cells) occ[cellKey(r, c, size)] = -1;
    order.push(a.id);
  }
  return order;
}

export const isSolvable = (arrows: readonly Arrow[], size: number) => solve(arrows, size) !== null;

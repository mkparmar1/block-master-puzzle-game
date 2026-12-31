/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createRng } from '../traffic/rng';
import { isTubeDone, Tube, TUBE_CAPACITY } from './game';
import { solve } from './solver';

export const GENERATOR_VERSION = 1;
export const EMPTY_TUBES = 2;

/** Difficulty: number of colours by level (saved levels keep their own board, so tuning is safe) */
export const ORB_BANDS: ReadonlyArray<{ fromLevel: number; colors: number }> = [
  { fromLevel: 1, colors: 3 },
  { fromLevel: 4, colors: 4 },
  { fromLevel: 9, colors: 5 },
  { fromLevel: 21, colors: 6 },
  { fromLevel: 41, colors: 7 },
  { fromLevel: 81, colors: 8 },
  { fromLevel: 151, colors: 9 },
];

export function colorsForLevel(level: number): number {
  let colors = ORB_BANDS[0].colors;
  for (const b of ORB_BANDS) if (level >= b.fromLevel) colors = b.colors;
  return colors;
}

/** Deals a seeded random board and keeps it only if the solver can finish it */
export function generateLevel(level: number): Tube[] {
  const colors = colorsForLevel(level);
  const rng = createRng(`temple-orbs-v${GENERATOR_VERSION}-level-${level}`);
  for (let attempt = 0; attempt < 200; attempt++) {
    const orbs: number[] = [];
    for (let c = 0; c < colors; c++) for (let i = 0; i < TUBE_CAPACITY; i++) orbs.push(c);
    for (let i = orbs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [orbs[i], orbs[j]] = [orbs[j], orbs[i]];
    }
    const tubes: Tube[] = [];
    for (let c = 0; c < colors; c++) tubes.push(orbs.slice(c * TUBE_CAPACITY, (c + 1) * TUBE_CAPACITY));
    for (let e = 0; e < EMPTY_TUBES; e++) tubes.push([]);
    if (tubes.some(isTubeDone)) continue;
    if (solve(tubes)) return tubes;
  }
  throw new Error(`No solvable Temple Orbs board for level ${level}`);
}

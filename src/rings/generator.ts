/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createRng } from '../traffic/rng';
import { Clasp, Ring, RingLevel, Side, sideTowards } from './game';

export const GENERATOR_VERSION = 1;

/** Difficulty by level: grid size and how many clasps beyond the minimum that joins all rings */
export const RING_BANDS: ReadonlyArray<{ fromLevel: number; rows: number; cols: number; extra: number }> = [
  { fromLevel: 1, rows: 2, cols: 2, extra: 0 },
  { fromLevel: 4, rows: 3, cols: 2, extra: 1 },
  { fromLevel: 9, rows: 3, cols: 3, extra: 2 },
  { fromLevel: 21, rows: 4, cols: 3, extra: 4 },
  { fromLevel: 41, rows: 4, cols: 4, extra: 6 },
  { fromLevel: 81, rows: 5, cols: 4, extra: 8 },
];

export function bandForLevel(level: number) {
  let band = RING_BANDS[0];
  for (const b of RING_BANDS) if (level >= b.fromLevel) band = b;
  return band;
}

/**
 * Seeded and always solvable: rings get a random release order and every clasp is owned by the
 * ring that comes later in it, so no rings can lock each other in a circle.
 */
export function generateLevel(level: number): RingLevel {
  const rng = createRng(`temple-rings-v${GENERATOR_VERSION}-level-${level}`);
  for (let attempt = 0; attempt < 200; attempt++) {
    const data = deal(level, rng);
    // A ring gripped from all four sides would have no safe side for its gap: deal again
    if (data.rings.every((r) => data.clasps.filter((c) => c.target === r.id).length < 4)) return data;
  }
  throw new Error(`No Temple Rings board for level ${level}`);
}

function deal(level: number, rng: () => number): RingLevel {
  const { rows, cols, extra } = bandForLevel(level);
  const count = rows * cols;
  const shuffle = <T>(list: T[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };

  const rank = shuffle(Array.from({ length: count }, (_, i) => i));
  const neighbours: Array<[number, number]> = [];
  for (let id = 0; id < count; id++) {
    if (id % cols < cols - 1) neighbours.push([id, id + 1]);
    if (id + cols < count) neighbours.push([id, id + cols]);
  }

  // Join every ring (random spanning tree), then add a few extra clasps
  const group = Array.from({ length: count }, (_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  const chosen: Array<[number, number]> = [];
  const spare: Array<[number, number]> = [];
  for (const [a, b] of shuffle(neighbours)) {
    if (root(a) === root(b)) spare.push([a, b]);
    else {
      group[root(a)] = root(b);
      chosen.push([a, b]);
    }
  }
  chosen.push(...spare.slice(0, extra));

  const clasps: Clasp[] = chosen.map(([a, b]) =>
    rank[a] > rank[b] ? { owner: a, target: b, released: false } : { owner: b, target: a, released: false },
  );
  const rings: Ring[] = Array.from({ length: count }, (_, id) => ({
    id,
    row: Math.floor(id / cols),
    col: id % cols,
    gap: 0 as Side,
    removed: false,
  }));
  // The gap starts on a side without a clasp, so nothing lets go before the first turn
  for (const ring of rings) {
    const gripped = new Set(clasps.filter((c) => c.target === ring.id).map((c) => sideTowards(ring, rings[c.owner])));
    const open = ([0, 1, 2, 3] as Side[]).filter((s) => !gripped.has(s));
    // Also avoid the sides of its own clasps when possible, so none seems to float in the opening
    const owned = new Set(clasps.filter((c) => c.owner === ring.id).map((c) => sideTowards(ring, rings[c.target])));
    const clear = open.filter((s) => !owned.has(s));
    const pool = clear.length ? clear : open;
    ring.gap = pool[Math.floor(rng() * pool.length)] ?? 0;
  }

  return { rows, cols, rings, clasps };
}

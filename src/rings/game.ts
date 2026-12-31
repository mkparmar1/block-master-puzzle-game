/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Rings rules. Open rings sit on a grid. A clasp belongs to one ring and grips a
 * neighbouring ring. A ring that is gripping cannot turn. Turning a free ring moves its gap a
 * quarter turn; when the gap reaches a clasp, that clasp lets go. A ring with no clasps left
 * flies off.
 */

export const MAX_HEARTS = 3;

/** 0 up, 1 right, 2 down, 3 left */
export type Side = 0 | 1 | 2 | 3;

export interface Ring {
  id: number;
  row: number;
  col: number;
  gap: Side;
  removed: boolean;
}

export interface Clasp {
  owner: number;
  target: number;
  released: boolean;
}

export type RingStatus = 'playing' | 'complete' | 'over';

export interface RingLevel {
  rows: number;
  cols: number;
  rings: Ring[];
  clasps: Clasp[];
}

export interface RingGameState extends RingLevel {
  level: number;
  hearts: number;
  mistakes: number;
  status: RingStatus;
  generatorVersion: number;
}

export type RingTap =
  | { kind: 'ignored' }
  | { kind: 'locked' }
  | { kind: 'turned'; released: number; removed: number[] };

/** Side of ring `from` that faces its neighbour `to` */
export function sideTowards(from: Ring, to: Ring): Side {
  if (to.row < from.row) return 0;
  if (to.col > from.col) return 1;
  if (to.row > from.row) return 2;
  return 3;
}

export const isLocked = (state: RingLevel, id: number): boolean =>
  state.clasps.some((c) => !c.released && c.owner === id);

export function newGame(level: number, data: RingLevel, generatorVersion: number): RingGameState {
  return {
    level,
    rows: data.rows,
    cols: data.cols,
    rings: data.rings.map((r) => ({ ...r })),
    clasps: data.clasps.map((c) => ({ ...c })),
    hearts: MAX_HEARTS,
    mistakes: 0,
    status: 'playing',
    generatorVersion,
  };
}

export function tapRing(state: RingGameState, id: number): { state: RingGameState; tap: RingTap } {
  const ring = state.rings[id];
  if (state.status !== 'playing' || !ring || ring.removed) return { state, tap: { kind: 'ignored' } };

  if (isLocked(state, id)) {
    const hearts = state.hearts - 1;
    return {
      state: { ...state, hearts, mistakes: state.mistakes + 1, status: hearts <= 0 ? 'over' : 'playing' },
      tap: { kind: 'locked' },
    };
  }

  const gap = ((ring.gap + 1) % 4) as Side;
  const turned = state.rings.map((r) => (r.id === id ? { ...r, gap } : r));
  let released = 0;
  const clasps = state.clasps.map((c) => {
    if (c.released || c.target !== id || sideTowards(turned[id], turned[c.owner]) !== gap) return c;
    released++;
    return { ...c, released: true };
  });
  const removed: number[] = [];
  const rings = turned.map((r) => {
    if (r.removed || clasps.some((c) => !c.released && (c.owner === r.id || c.target === r.id))) return r;
    removed.push(r.id);
    return { ...r, removed: true };
  });

  return {
    state: { ...state, rings, clasps, status: rings.every((r) => r.removed) ? 'complete' : 'playing' },
    tap: { kind: 'turned', released, removed },
  };
}

/** A ring that is safe to tap; every unlocked ring still on the board has a clasp to shed */
export function hintRing(state: RingGameState): number | null {
  const ring = state.rings.find((r) => !r.removed && !isLocked(state, r.id));
  return ring ? ring.id : null;
}

export function grantHeart(state: RingGameState): RingGameState {
  if (state.status !== 'over') return state;
  return { ...state, hearts: 1, status: 'playing' };
}

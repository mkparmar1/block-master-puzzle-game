/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Which arrow a tap means. Positions are in cell units (one cell = 1, cell centres at .5).
 * A tap anywhere near an arrow's line counts, so even small cells on a 12x12 board are easy
 * to hit. A mis-tap costs a life, so when two arrows are almost equally near, the tap is
 * ignored instead of guessing.
 */

import { Arrow } from './types';

/** A tap farther than this from every arrow line hits nothing */
export const PICK_MAX_DISTANCE = 0.62;
/** If the second-nearest arrow is within this much of the nearest, the tap is ambiguous */
export const PICK_AMBIGUITY_MARGIN = 0.14;

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Distance from a point to an arrow's line through its cell centres */
export function distanceToArrow(a: Arrow, x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < a.cells.length - 1; i++) {
    const [r1, c1] = a.cells[i];
    const [r2, c2] = a.cells[i + 1];
    best = Math.min(best, distToSegment(x, y, c1 + 0.5, r1 + 0.5, c2 + 0.5, r2 + 0.5));
  }
  return best;
}

export type PickResult = { kind: 'arrow'; id: number } | { kind: 'none' } | { kind: 'ambiguous'; ids: [number, number] };

export function pickArrow(arrows: readonly Arrow[], x: number, y: number): PickResult {
  let first = { id: -1, d: Infinity };
  let second = { id: -1, d: Infinity };
  for (const a of arrows) {
    const d = distanceToArrow(a, x, y);
    if (d < first.d) { second = first; first = { id: a.id, d }; }
    else if (d < second.d) second = { id: a.id, d };
  }
  if (first.id === -1 || first.d > PICK_MAX_DISTANCE) return { kind: 'none' };
  if (second.id !== -1 && second.d <= PICK_MAX_DISTANCE && second.d - first.d < PICK_AMBIGUITY_MARGIN) {
    return { kind: 'ambiguous', ids: [first.id, second.id] };
  }
  return { kind: 'arrow', id: first.id };
}

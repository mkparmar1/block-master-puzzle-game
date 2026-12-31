/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { applyMove, emptyHoles, hasAnyCrossing, isRopePinned, Rope, RopeBoard, RopeMove, ropesCross } from './game';

interface Node {
  ropes: Rope[];
  path: RopeMove[];
  score: number;
}

/** Fewer crossings is closer to solved */
function score(ropes: Rope[], cols: number): number {
  let crossings = 0;
  for (let i = 0; i < ropes.length; i++) for (let j = i + 1; j < ropes.length; j++) if (ropesCross(ropes[i], ropes[j], cols)) crossings++;
  return crossings;
}

/**
 * Beam search for a short winning move list. Work is limited by counts (never time), so results are
 * identical on slow and fast phones. Returns null if none was found.
 */
export function solve(board: RopeBoard, maxDepth = 14, width = 24): RopeMove[] | null {
  const { rows, cols } = board;
  let beam: Node[] = [{ ropes: board.ropes, path: [], score: 0 }];
  const seen = new Set<string>();

  for (let depth = 0; depth < maxDepth; depth++) {
    const next: Node[] = [];
    for (const node of beam) {
      const holes = emptyHoles({ rows, cols, ropes: node.ropes });
      for (const rope of node.ropes) {
        if (isRopePinned(node.ropes, rope.id, cols)) continue;
        for (const end of [0, 1] as const) {
          for (const to of holes) {
            const move: RopeMove = { rope: rope.id, end, to };
            const ropes = applyMove(node.ropes, move);
            if (!hasAnyCrossing(ropes, cols)) return [...node.path, move];
            const key = ropes.map((r) => `${r.id}:${Math.min(...r.ends)}-${Math.max(...r.ends)}`).join('|');
            if (seen.has(key)) continue;
            seen.add(key);
            next.push({ ropes, path: [...node.path, move], score: score(ropes, cols) });
          }
        }
      }
    }
    if (next.length === 0) return null;
    beam = next.sort((a, b) => a.score - b.score).slice(0, width);
  }
  return null;
}

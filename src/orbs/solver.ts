/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { canMove, isSolved, isTubeDone, Move, Tube } from './game';

/** Positions that differ only in tube order are the same position */
const stateKey = (tubes: Tube[]) => tubes.map((t) => String.fromCharCode(...t.map((c) => 65 + c))).sort().join('|');

/** Useful moves only, the most promising first */
function candidates(tubes: Tube[]): Move[] {
  const scored: Array<{ move: Move; score: number }> = [];
  const firstEmpty = tubes.findIndex((t) => t.length === 0);
  for (let from = 0; from < tubes.length; from++) {
    const a = tubes[from];
    if (a.length === 0 || isTubeDone(a)) continue;
    const uniform = a.every((c) => c === a[0]);
    for (let to = 0; to < tubes.length; to++) {
      if (!canMove(tubes, from, to)) continue;
      const b = tubes[to];
      if (b.length === 0 && (to !== firstEmpty || uniform)) continue;
      const matching = b.length === 0 ? 0 : 10 + b.filter((c) => c === b[0]).length * (b.every((c) => c === b[0]) ? 3 : 1);
      scored.push({ move: [from, to], score: matching });
    }
  }
  return scored.sort((x, y) => y.score - x.score).map((s) => s.move);
}

/**
 * Depth-first search for a winning move list. The limit counts positions (never time), so results
 * are identical on slow and fast phones. Returns null if none was found within the limit.
 */
export function solve(start: Tube[], maxNodes = 40000): Move[] | null {
  const tubes = start.map((t) => t.slice());
  const seen = new Set<string>();
  const path: Move[] = [];
  let nodes = 0;

  const search = (): boolean => {
    if (isSolved(tubes)) return true;
    if (++nodes > maxNodes) return false;
    const key = stateKey(tubes);
    if (seen.has(key)) return false;
    seen.add(key);
    for (const move of candidates(tubes)) {
      const [from, to] = move;
      tubes[to].push(tubes[from].pop()!);
      path.push(move);
      if (search()) return true;
      path.pop();
      tubes[from].push(tubes[to].pop()!);
    }
    return false;
  };

  return search() ? path : null;
}

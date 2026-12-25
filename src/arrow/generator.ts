/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows level generator (pure TypeScript, no React).
 *
 * A board is built on an empty grid, one arrow at a time. An arrow is placed only if the path
 * from its head to the edge is clear of every arrow already placed and of its own body.
 * Arrows placed later may sit on the paths of earlier ones, which is what blocks them.
 * Removing arrows in reverse placement order always works, so every board is solvable.
 *
 * Each level builds a fixed number of candidate boards (never a time limit, so slow phones get
 * the same board) and keeps the one closest to the band's target fill with enough blocked arrows.
 */

import { Arrow, ArrowLevel, Cell, DIR_STEP, Dir } from './types';
import { ArrowBand, GENERATOR_BUDGET, GENERATOR_VERSION, bandForLevel, levelSeed, placementTriesFor } from './config';
import { Rng, createRng, hashSeed } from './rng';
import { blockedCount, cellKey, exitPath, inBounds } from './rules';

const DIRS: Dir[] = ['U', 'D', 'L', 'R'];
const OPPOSITE: Record<Dir, Dir> = { U: 'D', D: 'U', L: 'R', R: 'L' };

interface Candidate {
  arrows: Arrow[];
  fill: number;
  blockedPct: number;
}

/**
 * One arrow shape that fits the board as it stands, or null. Built head first: pick an empty
 * head cell and a direction with a clear exit path, put the next cell directly behind the head,
 * then let the body wander (bending allowed) away from its own exit path.
 */
function tryShape(rng: Rng, occ: Int32Array, size: number, band: ArrowBand, id: number): Arrow | null {
  const head = size > 12 ? deepEmptyCell(rng, occ, size) : [rng.int(0, size - 1), rng.int(0, size - 1)];
  if (!head) return null;
  const [hr, hc] = head;
  if (occ[cellKey(hr, hc, size)] !== -1) return null;
  for (const dir of rng.shuffle(DIRS)) {
    const probe: Arrow = { id, cells: [[hr, hc], [hr, hc]], dir };
    const path = exitPath(probe, size);
    if (path.some(([r, c]) => occ[cellKey(r, c, size)] !== -1)) continue;
    const pathKeys = new Set(path.map(([r, c]) => cellKey(r, c, size)));
    const [br, bc] = DIR_STEP[OPPOSITE[dir]];
    const behind: Cell = [hr + br, hc + bc];
    if (!inBounds(behind[0], behind[1], size) || occ[cellKey(behind[0], behind[1], size)] !== -1) continue;

    const len = rng.int(band.minLen, band.maxLen);
    const body: Cell[] = [[hr, hc], behind];
    const used = new Set([cellKey(hr, hc, size), cellKey(behind[0], behind[1], size)]);
    while (body.length < len) {
      const [lr, lc] = body[body.length - 1];
      const [pr, pc] = body[body.length - 2];
      const straight: Cell = [lr + (lr - pr), lc + (lc - pc)];
      // Bodies bend often (L, U and S shapes): most of the time a turn is tried before going straight
      const preferTurn = rng.next() < 0.65;
      const next = rng
        .shuffle(DIRS)
        .map((d) => [lr + DIR_STEP[d][0], lc + DIR_STEP[d][1]] as Cell)
        .sort((a, b) => {
          const sa = a[0] === straight[0] && a[1] === straight[1] ? 1 : 0;
          const sb = b[0] === straight[0] && b[1] === straight[1] ? 1 : 0;
          return preferTurn ? sa - sb : sb - sa;
        })
        .find(([r, c]) => {
          if (!inBounds(r, c, size)) return false;
          const k = cellKey(r, c, size);
          return occ[k] === -1 && !used.has(k) && !pathKeys.has(k);
        });
      if (!next) break;
      body.push(next);
      used.add(cellKey(next[0], next[1], size));
    }
    if (body.length < band.minLen) continue;
    return { id, cells: body.reverse(), dir };
  }
  return null;
}

/**
 * Big boards (over 12x12) only: a few random empty cells, keeping the one deepest inside the board.
 * Middle arrows are then placed while their long path to the edge is still clear, so the middle
 * of a big board fills up instead of staying empty. Boards up to 12x12 never call this.
 */
function deepEmptyCell(rng: Rng, occ: Int32Array, size: number): [number, number] | null {
  let best: [number, number] | null = null;
  let bestDepth = -1;
  for (let found = 0, tries = 0; found < 3 && tries < 24; tries++) {
    const r = rng.int(0, size - 1);
    const c = rng.int(0, size - 1);
    if (occ[cellKey(r, c, size)] !== -1) continue;
    found++;
    const depth = Math.min(r, c, size - 1 - r, size - 1 - c);
    if (depth > bestDepth) { best = [r, c]; bestDepth = depth; }
  }
  return best;
}

/** Builds one board with a fixed number of placement tries */
function buildBoard(rng: Rng, band: ArrowBand): Candidate {
  const { size } = band;
  const occ = new Int32Array(size * size).fill(-1);
  const arrows: Arrow[] = [];
  const paths: number[][] = []; // exit path cell keys per placed arrow
  const free: boolean[] = []; // placed arrows that nothing blocks yet
  let covered = 0;
  const tries = placementTriesFor(size);
  for (let t = 0; t < tries && covered / (size * size) < band.targetFill; t++) {
    // Compare a few shapes and keep the one that blocks the most arrows that are still free
    // (blocking an arrow that is already blocked adds no difficulty)
    let best: Arrow | null = null;
    let bestScore = -1;
    for (let o = 0; o < GENERATOR_BUDGET.optionsPerPlacement; o++) {
      const shape = tryShape(rng, occ, size, band, arrows.length);
      if (!shape) continue;
      const keys = new Set(shape.cells.map(([r, c]) => cellKey(r, c, size)));
      let score = 0;
      for (let i = 0; i < paths.length; i++) if (free[i] && paths[i].some((k) => keys.has(k))) score++;
      if (score > bestScore) { best = shape; bestScore = score; }
    }
    if (!best) continue;
    for (const [r, c] of best.cells) occ[cellKey(r, c, size)] = best.id;
    covered += best.cells.length;
    const placedKeys = new Set(best.cells.map(([r, c]) => cellKey(r, c, size)));
    for (let i = 0; i < paths.length; i++) if (free[i] && paths[i].some((k) => placedKeys.has(k))) free[i] = false;
    arrows.push(best);
    paths.push(exitPath(best, size).map(([r, c]) => cellKey(r, c, size)));
    free.push(true);
  }
  return {
    arrows,
    fill: covered / (size * size),
    blockedPct: arrows.length ? blockedCount(arrows, size) / arrows.length : 0,
  };
}

/** Higher is better: close to the target fill, and at least the band's blocked share */
function score(c: Candidate, band: ArrowBand): number {
  const meetsBlocked = c.blockedPct >= band.minBlockedPct ? 10 : 0;
  return meetsBlocked - Math.abs(c.fill - band.targetFill) * 4 + c.blockedPct;
}

/** The board for a level. Same level number, same board, on every device. */
export function generateLevel(level: number): ArrowLevel {
  const band = bandForLevel(level);
  const rng = createRng(hashSeed(levelSeed(level)));
  let best: Candidate | null = null;
  const tryCandidates = (count: number) => {
    for (let i = 0; i < count; i++) {
      const c = buildBoard(rng, band);
      if (blockedCount(c.arrows, band.size) === 0) continue; // never a board with nothing blocked
      if (!best || score(c, band) > score(best, band)) best = c;
    }
  };
  tryCandidates(GENERATOR_BUDGET.candidates);
  if (!best || (best as Candidate).blockedPct < band.minBlockedPct) tryCandidates(GENERATOR_BUDGET.extraCandidates);
  // Practically unreachable; a fixed fallback keeps the result deterministic
  for (let i = 0; !best && i < 50; i++) tryCandidates(1);
  const chosen = best as Candidate | null;
  return { level, size: band.size, arrows: chosen ? chosen.arrows : [], generatorVersion: GENERATOR_VERSION };
}

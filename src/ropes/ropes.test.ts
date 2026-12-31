/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeBoard, findRopeIntersections, grantMoves, moveEnd, newGame, Rope, ropesCross } from './game';
import { generateLevel, validatePuzzle } from './generator';
import { solve } from './solver';

const rope = (id: number, a: number, b: number): Rope => ({ id, ends: [a, b] });

test('1 & 2. two ropes crossing vs not crossing on curved centerlines', () => {
  assert.equal(ropesCross(rope(0, 0, 8), rope(1, 2, 6), 3), true);
  assert.equal(ropesCross(rope(0, 0, 2), rope(1, 6, 8), 3), false);
});

test('3. one rope crossing multiple ropes distinguishes totalCrossings from tangled/untangled counts', () => {
  // Rope 0 (0->15 diagonal) crosses Rope 1 (1->4 top-left) and Rope 2 (11->14 bottom-right); Rope 1 & 2 do not cross
  const ropes = [rope(0, 0, 15), rope(1, 1, 4), rope(2, 11, 14)];
  const analysis = analyzeBoard(ropes, 4);
  assert.equal(analysis.totalCrossings, 2);
  assert.equal(analysis.tangledCount, 3);
  assert.equal(analysis.untangledCount, 0);
});

test('4. multiple independent crossings track crossing count separately from rope count', () => {
  // Two separate X-crossings on a 4x4 grid (top half: 0-5 & 1-4; bottom half: 10-15 & 11-14)
  const ropes = [rope(0, 0, 5), rope(1, 1, 4), rope(2, 10, 15), rope(3, 11, 14)];
  const analysis = analyzeBoard(ropes, 4);
  assert.equal(analysis.totalCrossings, 2);
  assert.equal(analysis.tangledCount, 4);
  assert.equal(analysis.untangledCount, 0);
});

test('5. shared endpoint exclusion does not count a shared hole as a crossing', () => {
  // Two ropes meeting at hole 0 (0->2 and 0->6) without crossing elsewhere
  assert.deepEqual(findRopeIntersections(rope(0, 0, 2), rope(1, 0, 6), 3), []);
  assert.equal(ropesCross(rope(0, 0, 2), rope(1, 0, 6), 3), false);
});

test('6, 7, 9, 10, 11, 12. empty/occupied/invalid moves, counters, untangled progress, and win condition', () => {
  const board = { rows: 3, cols: 3, ropes: [rope(0, 0, 8), rope(1, 2, 6)] };
  const start = newGame(1, board, 1, 2, 4);
  assert.equal(start.movesLeft, 3);
  assert.equal(start.movesUsed, 0);
  assert.equal(analyzeBoard(start.ropes, 3).untangledCount, 0);

  // Occupied hole move rejected -> counters unchanged
  const occupied = moveEnd(start, { rope: 1, end: 0, to: 8 });
  assert.equal(occupied, start);

  // Out-of-bounds hole rejected -> counters unchanged
  const oob = moveEnd(start, { rope: 1, end: 0, to: 99 });
  assert.equal(oob, start);

  // Pinned bottom rope (rope 0 under rope 1) rejected -> counters unchanged
  const pinnedAttempt = moveEnd(start, { rope: 0, end: 1, to: 1 });
  assert.equal(pinnedAttempt, start);

  // Valid move of top rope 1 to empty hole 1 untangles both ropes and wins
  const won = moveEnd(start, { rope: 1, end: 1, to: 1 });
  assert.equal(won.status, 'complete');
  assert.equal(won.movesUsed, 1);
  assert.equal(won.movesLeft, 2);
  assert.equal(won.ropes.length, 2);
  const wonAnalysis = analyzeBoard(won.ropes, 3);
  assert.equal(wonAnalysis.totalCrossings, 0);
  assert.equal(wonAnalysis.untangledCount, 2);

  // Moving after completion is ignored
  assert.equal(moveEnd(won, { rope: 1, end: 1, to: 7 }), won);
});

test('8. restart restores original rope positions and move counters', () => {
  const made = generateLevel(5);
  const initial = newGame(5, made.board, made.par, made.spare, 4);
  const solution = solve(made.board)!;
  assert.ok(solution.length >= 1);
  const afterMove = moveEnd(initial, solution[0]);
  assert.equal(afterMove.movesUsed, 1);
  assert.equal(afterMove.movesLeft, initial.movesLeft - 1);

  // Deterministic regeneration on restart restores exact initial board & counters
  const restartedMade = generateLevel(5);
  const restarted = newGame(5, restartedMade.board, restartedMade.par, restartedMade.spare, 4);
  assert.deepEqual(restarted, initial);
});

test('out of moves and grantMoves recovery', () => {
  const board = { rows: 3, cols: 3, ropes: [rope(0, 0, 8), rope(1, 2, 6)] };
  const start = newGame(1, board, 1, 0, 4);
  const lost = moveEnd(start, { rope: 1, end: 0, to: 1 });
  assert.equal(lost.status, 'over');
  assert.equal(lost.movesLeft, 0);
  assert.equal(grantMoves(lost, 5).movesLeft, 5);
  assert.equal(grantMoves(lost, 5).status, 'playing');
});

test('phase 5: levels 1..120 across all difficulty bands pass validatePuzzle, are deterministic, and solve within moves', () => {
  let slowest = 0;
  for (let level = 1; level <= 120; level++) {
    const t0 = performance.now();
    const made = generateLevel(level);
    slowest = Math.max(slowest, performance.now() - t0);
    if (level % 30 === 0) assert.deepEqual(generateLevel(level), made);
    const check = validatePuzzle(made.board);
    assert.equal(check.valid, true, `level ${level} failed validation: ${check.reason}`);
    let state = newGame(level, made.board, made.par, made.spare, 4);
    for (const move of solve(made.board, 12, 14)!) {
      const next = moveEnd(state, move);
      assert.notEqual(next, state, `level ${level}: illegal move`);
      state = next;
    }
    assert.equal(state.status, 'complete', `level ${level} not solved`);
  }
  console.log(`slowest level generation: ${slowest.toFixed(0)} ms`);
});

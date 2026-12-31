/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { addExtraTube, canMove, isSolved, moveOrb, newGame, TUBE_CAPACITY, undoMove } from './game';
import { colorsForLevel, generateLevel } from './generator';
import { solve } from './solver';

test('an orb moves only onto the same colour or into an empty tube with room', () => {
  const tubes = [[0, 1], [1], [0], [2, 2, 2, 2], []];
  assert.equal(canMove(tubes, 0, 1), true);
  assert.equal(canMove(tubes, 0, 2), false);
  assert.equal(canMove(tubes, 0, 4), true);
  assert.equal(canMove(tubes, 0, 3), false);
  assert.equal(canMove(tubes, 4, 0), false);
});

test('move, undo, win and extra tube', () => {
  const start = newGame(1, [[0, 0, 0], [0], []], 1);
  const won = moveOrb(start, 1, 0);
  assert.equal(won.status, 'complete');
  assert.equal(undoMove(won), won);
  const moved = moveOrb(start, 1, 2);
  const undone = undoMove(moved);
  assert.deepEqual(undone.tubes, start.tubes);
  assert.equal(undone.undos, 1);
  const extra = addExtraTube(start);
  assert.equal(extra.tubes.length, 4);
  assert.equal(addExtraTube(extra), extra);
});

test('a board with no legal move is stuck and an extra tube frees it', () => {
  const stuck = newGame(1, [[0, 1, 0, 1], [1, 0, 1, 0]], 1);
  assert.equal(stuck.status, 'stuck');
  assert.equal(addExtraTube(stuck).status, 'playing');
});

test('levels 1..500 are deterministic, well formed and solvable', () => {
  let slowest = 0;
  for (let level = 1; level <= 500; level++) {
    const t0 = performance.now();
    const tubes = generateLevel(level);
    slowest = Math.max(slowest, performance.now() - t0);
    if (level % 50 === 0) assert.deepEqual(generateLevel(level), tubes);
    assert.equal(tubes.flat().length, colorsForLevel(level) * TUBE_CAPACITY);
    let game = newGame(level, tubes, 1);
    for (const [from, to] of solve(tubes)!) {
      const next = moveOrb(game, from, to);
      assert.notEqual(next, game, `level ${level}: solver made an illegal move`);
      game = next;
    }
    assert.equal(isSolved(game.tubes), true, `level ${level} not solved`);
  }
  console.log(`slowest level generation: ${slowest.toFixed(1)} ms`);
});

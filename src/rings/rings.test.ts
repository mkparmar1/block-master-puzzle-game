/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { grantHeart, hintRing, isLocked, MAX_HEARTS, newGame, RingLevel, sideTowards, tapRing } from './game';
import { generateLevel } from './generator';

/** Ring 1 (right) grips ring 0 (left); ring 0's gap is at the top */
const pair: RingLevel = {
  rows: 1,
  cols: 2,
  rings: [
    { id: 0, row: 0, col: 0, gap: 0, removed: false },
    { id: 1, row: 0, col: 1, gap: 0, removed: false },
  ],
  clasps: [{ owner: 1, target: 0, released: false }],
};

test('a gripping ring is locked and costs a heart; turning the free ring releases it', () => {
  let { state, tap } = tapRing(newGame(1, pair, 1), 1);
  assert.equal(tap.kind, 'locked');
  assert.equal(state.hearts, MAX_HEARTS - 1);
  ({ state, tap } = tapRing(state, 0));
  assert.deepEqual(tap, { kind: 'turned', released: 1, removed: [0, 1] });
  assert.equal(state.status, 'complete');
});

test('three locked taps end the level and a heart revives it', () => {
  let state = newGame(1, pair, 1);
  for (let i = 0; i < MAX_HEARTS; i++) state = tapRing(state, 1).state;
  assert.equal(state.status, 'over');
  assert.equal(tapRing(state, 0).tap.kind, 'ignored');
  assert.equal(grantHeart(state).status, 'playing');
});

test('levels 1..500 are deterministic, well formed and solvable by following hints', () => {
  for (let level = 1; level <= 500; level++) {
    const data = generateLevel(level);
    if (level % 50 === 0) assert.deepEqual(generateLevel(level), data);
    for (const ring of data.rings) {
      const sides = data.clasps.filter((c) => c.target === ring.id).map((c) => sideTowards(ring, data.rings[c.owner]));
      assert.equal(sides.includes(ring.gap), false, `level ${level}: ring ${ring.id} starts on a clasp`);
      assert.ok(data.clasps.some((c) => c.owner === ring.id || c.target === ring.id), `level ${level}: loose ring`);
    }
    let state = newGame(level, data, 1);
    for (let taps = 0; state.status === 'playing' && taps < 400; taps++) {
      const id = hintRing(state);
      assert.notEqual(id, null, `level ${level}: no free ring`);
      assert.equal(isLocked(state, id!), false);
      state = tapRing(state, id!).state;
    }
    assert.equal(state.status, 'complete', `level ${level} not solved`);
    assert.equal(state.mistakes, 0);
  }
});

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tapVehicle } from './game';
import { generateLevel } from './generator';
import { findHint } from './hint';

test('following hints never fills the lot and wins levels 1..120 and a sample up to 500', () => {
  let slowest = 0;
  for (const level of [...Array.from({ length: 120 }, (_, i) => i + 1), 150, 201, 233, 305, 500]) {
    let state = newGame(generateLevel(level));
    while (state.status === 'playing') {
      const t0 = performance.now();
      const id = findHint(state);
      slowest = Math.max(slowest, performance.now() - t0);
      assert.notEqual(id, null, `level ${level}: no hint`);
      const { state: next, outcome } = tapVehicle(state, id!);
      assert.equal(outcome.kind, 'dispatched', `level ${level}: hint was not a legal move`);
      state = next;
    }
    assert.equal(state.status, 'complete', `level ${level} ended as ${state.status}`);
  }
  console.log(`slowest hint: ${slowest.toFixed(0)} ms`);
});

test('no hint is offered when every move would fill the lot', () => {
  const car = { row: 0, col: 0, dir: 'L' as const, kind: 'car' as const, color: 'red' as const, capacity: 4, cells: [[0, 0]] as const };
  const state = { ...newGame(generateLevel(1)), bays: 1, lot: [{ ...car, id: 1 }], parked: [], queue: ['blue' as const] };
  assert.equal(findHint(state), null);
});

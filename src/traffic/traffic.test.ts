/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { TRAFFIC_BANDS, bandForLevel } from './config';
import { generateLevel, renderLevelAscii } from './generator';
import { verifySolution } from './solver';
import { newGame, tapVehicle } from './game';
import { buildOccupancy, findBlocker } from './rules';

test('deterministic: same level generates identical board twice', () => {
  const a = generateLevel(12);
  const b = generateLevel(12);
  assert.deepEqual(a, b);
});

test('all levels 1..500 are 100% solvable and report speed + band stats', () => {
  let slowestMs = 0;
  let slowestLevel = 1;
  const stats = new Map<number, { count: number; vehicles: number; blockedPct: number; passengers: number }>();

  for (let lvl = 1; lvl <= 500; lvl++) {
    const t0 = performance.now();
    const level = generateLevel(lvl);
    const dt = performance.now() - t0;
    if (dt > slowestMs) {
      slowestMs = dt;
      slowestLevel = lvl;
    }

    assert.equal(verifySolution(level), true, `Level ${lvl} must be solvable`);
    assert.equal(
      level.queue.length,
      level.vehicles.reduce((sum, v) => sum + v.capacity, 0),
      `Level ${lvl} passenger count must equal total vehicle capacity`,
    );

    const occ = buildOccupancy(level.vehicles, level.cols);
    const blocked = level.vehicles.filter((v) => findBlocker(v, level.rows, level.cols, occ) !== null).length;
    const band = bandForLevel(lvl);
    const entry = stats.get(band.fromLevel) ?? { count: 0, vehicles: 0, blockedPct: 0, passengers: 0 };
    entry.count++;
    entry.vehicles += level.vehicles.length;
    entry.blockedPct += (blocked / level.vehicles.length) * 100;
    entry.passengers += level.queue.length;
    stats.set(band.fromLevel, entry);
  }

  console.log(`\nSLOWEST LEVEL: #${slowestLevel} in ${slowestMs.toFixed(2)} ms`);
  console.log('BAND STATS:');
  for (const b of TRAFFIC_BANDS) {
    const s = stats.get(b.fromLevel)!;
    console.log(
      `  Lv ${String(b.fromLevel).padStart(3)}+: ${b.rows}x${b.cols}, bays=${b.bays}, avgVehicles=${(s.vehicles / s.count).toFixed(1)}, avgBlocked=${(s.blockedPct / s.count).toFixed(1)}%, avgQueue=${(s.passengers / s.count).toFixed(1)}`,
    );
  }

  console.log('\nSAMPLE BOARD:');
  console.log('\n' + renderLevelAscii(generateLevel(1)));
});

test('tapping blocked vehicle increments mistakes without removing it', () => {
  const level = generateLevel(30);
  const occ = buildOccupancy(level.vehicles, level.cols);
  const blocked = level.vehicles.find((v) => findBlocker(v, level.rows, level.cols, occ) !== null);
  if (!blocked) return;
  const { state, outcome } = tapVehicle(newGame(level), blocked.id);
  assert.equal(outcome.kind, 'blocked');
  assert.equal(state.mistakes, 1);
  assert.equal(state.lot.length, level.vehicles.length);
});

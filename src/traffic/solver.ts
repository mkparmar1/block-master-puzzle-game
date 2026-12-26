/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { newGame, tapVehicle } from './game';
import { TrafficLevel } from './types';

/** Verify a specific exit sequence solves the level completely within bay limits */
export function verifySolution(level: TrafficLevel, order: readonly number[] = level.solution): boolean {
  let state = newGame(level);
  for (const id of order) {
    const { state: next, outcome } = tapVehicle(state, id);
    if (outcome.kind !== 'dispatched') return false;
    state = next;
  }
  return state.status === 'complete' && state.lot.length === 0 && state.queue.length === 0 && state.parked.length === 0;
}

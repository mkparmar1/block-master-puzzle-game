/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { tapVehicle, TrafficGameState } from './game';
import { freeVehicles } from './rules';

/** Moves that do not fill the lot, the most useful first */
function safeMoves(state: TrafficGameState) {
  return freeVehicles(state.lot, state.rows, state.cols)
    .map((vehicle) => ({ vehicle, ...tapVehicle(state, vehicle.id) }))
    .filter((m) => m.outcome.kind === 'dispatched' && m.state.status !== 'over')
    .map((m) => ({
      id: m.vehicle.id,
      next: m.state,
      score: m.outcome.kind === 'dispatched' ? m.outcome.departedIds.length * 100 + m.outcome.boardedNow : 0,
    }))
    .sort((a, b) => b.score - a.score);
}

/**
 * The vehicle to hint at: the first move of a winning line if one is found within the budget,
 * otherwise the most useful move that does not end the level. Null if every move would end it.
 * The budget counts positions (never time), so it behaves the same on slow and fast phones.
 */
export function findHint(state: TrafficGameState, budget = 4000): number | null {
  if (state.status !== 'playing') return null;
  const moves = safeMoves(state);
  if (moves.length === 0) return null;

  const seen = new Set<string>();
  let nodes = 0;
  const canWin = (s: TrafficGameState): boolean => {
    if (s.status === 'complete') return true;
    if (++nodes > budget) return false;
    const key = `${s.lot.map((v) => v.id).join(',')}|${s.parked.map((p) => `${p.vehicle.id}:${p.boarded}`).join(',')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return safeMoves(s).some((m) => canWin(m.next));
  };

  return (moves.find((m) => canWin(m.next)) ?? moves[0]).id;
}

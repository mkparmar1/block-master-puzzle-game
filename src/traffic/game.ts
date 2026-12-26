/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { buildOccupancy, findBlocker } from './rules';
import { TrafficLevel, Vehicle, VehicleColor } from './types';

export interface ParkedVehicle {
  vehicle: Vehicle;
  boarded: number;
}

export type TrafficStatus = 'playing' | 'complete' | 'over';

export interface TrafficGameState {
  level: number;
  rows: number;
  cols: number;
  bays: number;
  extraBayUsed: boolean;
  lot: Vehicle[];
  parked: ParkedVehicle[];
  queue: VehicleColor[];
  status: TrafficStatus;
  mistakes: number;
  generatorVersion: number;
}

export type TapOutcome =
  | { kind: 'ignored' }
  | { kind: 'no_bay'; vehicle: Vehicle }
  | { kind: 'blocked'; vehicle: Vehicle; blockerId: number }
  | { kind: 'dispatched'; vehicle: Vehicle; boardedNow: number; departedIds: number[] };

export function newGame(level: TrafficLevel): TrafficGameState {
  return {
    level: level.level,
    rows: level.rows,
    cols: level.cols,
    bays: level.bays,
    extraBayUsed: false,
    lot: level.vehicles.map((v) => ({ ...v })),
    parked: [],
    queue: [...level.queue],
    status: 'playing',
    mistakes: 0,
    generatorVersion: level.generatorVersion,
  };
}

/**
 * Repeatedly boards matching front-of-queue passengers into parked vehicles
 * and removes any vehicle that reaches full capacity.
 */
export function resolveBoarding(
  parked: ParkedVehicle[],
  queue: VehicleColor[],
): { parked: ParkedVehicle[]; queue: VehicleColor[]; boardedCount: number; departedIds: number[] } {
  const nextParked = parked.map((p) => ({ vehicle: p.vehicle, boarded: p.boarded }));
  let qIdx = 0;
  let boardedCount = 0;
  const departedIds: number[] = [];

  while (qIdx < queue.length) {
    const color = queue[qIdx];
    const matchIdx = nextParked.findIndex(
      (p) => p.vehicle.color === color && p.boarded < p.vehicle.capacity,
    );
    if (matchIdx === -1) break;
    const slot = nextParked[matchIdx];
    slot.boarded++;
    boardedCount++;
    qIdx++;
    if (slot.boarded >= slot.vehicle.capacity) {
      departedIds.push(slot.vehicle.id);
      nextParked.splice(matchIdx, 1);
    }
  }

  return {
    parked: nextParked,
    queue: queue.slice(qIdx),
    boardedCount,
    departedIds,
  };
}

export function tapVehicle(state: TrafficGameState, vehicleId: number): { state: TrafficGameState; outcome: TapOutcome } {
  if (state.status !== 'playing') return { state, outcome: { kind: 'ignored' } };
  const idx = state.lot.findIndex((v) => v.id === vehicleId);
  if (idx === -1) return { state, outcome: { kind: 'ignored' } };
  const vehicle = state.lot[idx];

  const occ = buildOccupancy(state.lot, state.cols);
  const blockerId = findBlocker(vehicle, state.rows, state.cols, occ);
  if (blockerId !== null) {
    return {
      state: { ...state, mistakes: state.mistakes + 1 },
      outcome: { kind: 'blocked', vehicle, blockerId },
    };
  }

  if (state.parked.length >= state.bays) {
    return { state, outcome: { kind: 'no_bay', vehicle } };
  }

  const nextLot = state.lot.filter((v) => v.id !== vehicleId);
  const res = resolveBoarding([...state.parked, { vehicle, boarded: 0 }], state.queue);

  let status: TrafficStatus = 'playing';
  if (nextLot.length === 0 && res.queue.length === 0 && res.parked.length === 0) {
    status = 'complete';
  } else if (res.parked.length >= state.bays && res.queue.length > 0) {
    status = 'over';
  }

  return {
    state: {
      ...state,
      lot: nextLot,
      parked: res.parked,
      queue: res.queue,
      status,
    },
    outcome: {
      kind: 'dispatched',
      vehicle,
      boardedNow: res.boardedCount,
      departedIds: res.departedIds,
    },
  };
}

export function grantExtraBay(state: TrafficGameState): TrafficGameState {
  if (state.extraBayUsed) return state;
  const next: TrafficGameState = {
    ...state,
    bays: state.bays + 1,
    extraBayUsed: true,
    status: state.status === 'over' ? 'playing' : state.status,
  };
  return next;
}

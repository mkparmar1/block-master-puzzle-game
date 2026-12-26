/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Direction a vehicle exits when tapped */
export type Dir = 'U' | 'D' | 'L' | 'R';

/** Vehicle color matching passenger queue colors */
export type VehicleColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';

/** Vehicle size class (determines seat capacity & grid length) */
export type VehicleKind = 'car' | 'van' | 'bus';

export const DIR_STEP: Record<Dir, readonly [number, number]> = {
  U: [-1, 0],
  D: [1, 0],
  L: [0, -1],
  R: [0, 1],
};

export const VEHICLE_CAPACITY: Record<VehicleKind, number> = {
  car: 4,
  van: 6,
  bus: 8,
};

/** Grid cells occupied by each vehicle kind along its facing axis */
export const VEHICLE_LEN: Record<VehicleKind, number> = {
  car: 2,
  van: 2,
  bus: 3,
};

export interface Vehicle {
  id: number;
  /** Front-most (head) row in the grid, 0 = top */
  row: number;
  /** Front-most (head) col in the grid, 0 = left */
  col: number;
  dir: Dir;
  kind: VehicleKind;
  color: VehicleColor;
  capacity: number;
  /** Occupied cells from head -> tail */
  cells: ReadonlyArray<readonly [number, number]>;
}

/** A generated, guaranteed-solvable Traffic Escape level */
export interface TrafficLevel {
  level: number;
  rows: number;
  cols: number;
  bays: number;
  vehicles: Vehicle[];
  /** Color of every waiting passenger, front of queue at index 0 */
  queue: VehicleColor[];
  /** Reference valid exit order (vehicle IDs) proven by the generator */
  solution: number[];
  generatorVersion: number;
}

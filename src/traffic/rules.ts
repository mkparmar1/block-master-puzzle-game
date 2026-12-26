/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DIR_STEP, Dir, Vehicle } from './types';

export function buildVehicleCells(
  headRow: number,
  headCol: number,
  dir: Dir,
  len: number,
): Array<readonly [number, number]> {
  const [dr, dc] = DIR_STEP[dir];
  const cells: Array<readonly [number, number]> = [];
  for (let i = 0; i < len; i++) {
    cells.push([headRow - dr * i, headCol - dc * i]);
  }
  return cells;
}

/** Build an occupancy map keyed by `r * cols + c` -> vehicle.id */
export function buildOccupancy(vehicles: readonly Vehicle[], cols: number): Map<number, number> {
  const occ = new Map<number, number>();
  for (const v of vehicles) {
    for (const [r, c] of v.cells) {
      occ.set(r * cols + c, v.id);
    }
  }
  return occ;
}

/**
 * Returns the ID of the first vehicle blocking `vehicle` along its forward exit ray,
 * or `null` if the path to the grid edge is completely clear.
 */
export function findBlocker(
  vehicle: Vehicle,
  rows: number,
  cols: number,
  occ: ReadonlyMap<number, number>,
): number | null {
  const [dr, dc] = DIR_STEP[vehicle.dir];
  let r = vehicle.row + dr;
  let c = vehicle.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const id = occ.get(r * cols + c);
    if (id !== undefined && id !== vehicle.id) return id;
    r += dr;
    c += dc;
  }
  return null;
}

export function freeVehicles(vehicles: readonly Vehicle[], rows: number, cols: number): Vehicle[] {
  const occ = buildOccupancy(vehicles, cols);
  return vehicles.filter((v) => findBlocker(v, rows, cols, occ) === null);
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GENERATOR_BUDGET, GENERATOR_VERSION, TRAFFIC_COLORS, bandForLevel, levelSeed } from './config';
import { createRng } from './rng';
import { buildOccupancy, buildVehicleCells, findBlocker, freeVehicles } from './rules';
import { verifySolution } from './solver';
import { Dir, TrafficLevel, VEHICLE_CAPACITY, VEHICLE_LEN, Vehicle, VehicleColor, VehicleKind } from './types';

const DIRS: Dir[] = ['U', 'D', 'L', 'R'];

function canPlace(
  cells: ReadonlyArray<readonly [number, number]>,
  rows: number,
  cols: number,
  occ: ReadonlyMap<number, number>,
): boolean {
  for (const [r, c] of cells) {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
    if (occ.has(r * cols + c)) return false;
  }
  return true;
}

/**
 * Generates a parking lot strictly in valid-exit order:
 * placing vehicle k while keeping at least one clear exit path ensures
 * every generated board can be cleared in reverse placement order.
 */
function buildCandidate(level: number, rng: () => number): TrafficLevel | null {
  const band = bandForLevel(level);
  const palette = TRAFFIC_COLORS.slice(0, band.colors);
  const placed: Vehicle[] = [];
  const occ = new Map<number, number>();
  let nextId = 1;

  for (let i = 0; i < GENERATOR_BUDGET.placementTries && placed.length < band.targetVehicles; i++) {
    const dir = DIRS[Math.floor(rng() * DIRS.length)];
    const roll = rng();
    const kind: VehicleKind =
      roll < band.largeShare * 0.45 ? 'bus' : roll < band.largeShare ? 'van' : 'car';
    const len = VEHICLE_LEN[kind];
    const row = Math.floor(rng() * band.rows);
    const col = Math.floor(rng() * band.cols);
    const cells = buildVehicleCells(row, col, dir, len);

    if (!canPlace(cells, band.rows, band.cols, occ)) continue;

    // Ensure the new vehicle doesn't block itself into a deadlock with already-placed vehicles
    const candidate: Vehicle = {
      id: nextId,
      row,
      col,
      dir,
      kind,
      color: palette[Math.floor(rng() * palette.length)],
      capacity: VEHICLE_CAPACITY[kind],
      cells,
    };

    if (findBlocker(candidate, band.rows, band.cols, occ) !== null) continue;

    placed.push(candidate);
    for (const [r, c] of cells) occ.set(r * band.cols + c, candidate.id);
    nextId++;
  }

  if (placed.length < Math.min(3, band.targetVehicles)) return null;

  // Build guaranteed-solvable exit order by peeling free vehicles (preferring realistic blocking order)
  const remaining = placed.map((v) => ({ ...v }));
  const solution: number[] = [];
  while (remaining.length > 0) {
    const free = freeVehicles(remaining, band.rows, band.cols);
    if (free.length === 0) return null;
    const pick = free[Math.floor(rng() * free.length)];
    solution.push(pick.id);
    const idx = remaining.findIndex((v) => v.id === pick.id);
    remaining.splice(idx, 1);
  }

  // Build passenger queue matching the proven exit order
  const byId = new Map(placed.map((v) => [v.id, v]));
  const queue: VehicleColor[] = [];
  for (const id of solution) {
    const v = byId.get(id)!;
    for (let s = 0; s < v.capacity; s++) queue.push(v.color);
  }

  const built: TrafficLevel = {
    level,
    rows: band.rows,
    cols: band.cols,
    bays: band.bays,
    vehicles: placed,
    queue,
    solution,
    generatorVersion: GENERATOR_VERSION,
  };

  return verifySolution(built) ? built : null;
}

/** Deterministic level generator: same level number always yields the exact same board. */
export function generateLevel(level: number): TrafficLevel {
  const safeLevel = Math.max(1, Math.floor(level));
  const seed = levelSeed(safeLevel);
  let best: TrafficLevel | null = null;
  let bestBlocked = -1;

  for (let c = 0; c < GENERATOR_BUDGET.candidates; c++) {
    const rng = createRng(`${seed}-cand-${c}`);
    const cand = buildCandidate(safeLevel, rng);
    if (!cand) continue;
    const occ = buildOccupancy(cand.vehicles, cand.cols);
    const blockedCount = cand.vehicles.filter((v) => findBlocker(v, cand.rows, cand.cols, occ) !== null).length;
    const score = cand.vehicles.length * 10 + blockedCount * 3;
    if (score > bestBlocked) {
      bestBlocked = score;
      best = cand;
    }
  }

  if (!best) {
    // Guaranteed fallback tiny solvable level
    const fallback: Vehicle = {
      id: 1, row: 1, col: 2, dir: 'U', kind: 'car', color: 'red', capacity: 4,
      cells: buildVehicleCells(1, 2, 'U', 2),
    };
    return {
      level: safeLevel, rows: 6, cols: 6, bays: 4,
      vehicles: [fallback], queue: ['red', 'red', 'red', 'red'],
      solution: [1], generatorVersion: GENERATOR_VERSION,
    };
  }
  return best;
}

/** Render a Traffic Escape board as readable ASCII text for debugging/review */
export function renderLevelAscii(level: TrafficLevel): string {
  const grid: string[][] = Array.from({ length: level.rows }, () =>
    Array.from({ length: level.cols }, () => ' . '),
  );
  const arrow: Record<Dir, string> = { U: '^', D: 'v', L: '<', R: '>' };
  for (const v of level.vehicles) {
    const tag = v.color[0].toUpperCase();
    v.cells.forEach(([r, c], i) => {
      grid[r][c] = i === 0 ? `${tag}${arrow[v.dir]} ` : `${tag}${v.id} `.slice(0, 3);
    });
  }
  return [
    `Level ${level.level} (${level.rows}x${level.cols}, ${level.bays} bays, ${level.vehicles.length} vehicles, ${level.queue.length} passengers)`,
    ...grid.map((row) => row.join('')),
    `Queue head: ${level.queue.slice(0, 12).map((c) => c[0].toUpperCase()).join(' ')}${level.queue.length > 12 ? ' ...' : ''}`,
  ].join('\n');
}

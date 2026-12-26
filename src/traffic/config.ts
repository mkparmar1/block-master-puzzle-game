/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VehicleColor } from './types';

export interface TrafficBand {
  fromLevel: number;
  rows: number;
  cols: number;
  bays: number;
  targetVehicles: number;
  colors: number;
  /** Share of vehicles placed as vans/buses */
  largeShare: number;
  /** Extra shuffle window when mixing passenger groups while staying solvable */
  queueMix: number;
}

export const TRAFFIC_COLORS: VehicleColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

/**
 * Single source of truth for Traffic Escape difficulty scaling.
 * Saved levels keep their own full state, so tuning these numbers never breaks active saves.
 */
export const TRAFFIC_BANDS: TrafficBand[] = [
  { fromLevel: 1, rows: 6, cols: 6, bays: 4, targetVehicles: 8, colors: 3, largeShare: 0.15, queueMix: 0 },
  { fromLevel: 6, rows: 7, cols: 7, bays: 4, targetVehicles: 12, colors: 4, largeShare: 0.25, queueMix: 1 },
  { fromLevel: 21, rows: 8, cols: 8, bays: 5, targetVehicles: 16, colors: 5, largeShare: 0.35, queueMix: 2 },
  { fromLevel: 51, rows: 9, cols: 9, bays: 5, targetVehicles: 22, colors: 5, largeShare: 0.40, queueMix: 2 },
  { fromLevel: 101, rows: 10, cols: 10, bays: 5, targetVehicles: 28, colors: 6, largeShare: 0.45, queueMix: 3 },
  { fromLevel: 201, rows: 12, cols: 12, bays: 5, targetVehicles: 36, colors: 6, largeShare: 0.50, queueMix: 3 },
];

/** Fixed candidate work per level (never a time limit — identical boards on slow & fast phones). */
export const GENERATOR_BUDGET = {
  candidates: 6,
  placementTries: 260,
};

export const GENERATOR_VERSION = 3;

export const levelSeed = (level: number) => `traffic-escape-v${GENERATOR_VERSION}-level-${level}`;

export function bandForLevel(level: number): TrafficBand {
  let band = TRAFFIC_BANDS[0];
  for (const b of TRAFFIC_BANDS) if (level >= b.fromLevel) band = b;
  return band;
}

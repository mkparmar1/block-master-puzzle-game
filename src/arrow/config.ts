/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows difficulty table: the only place board size, arrow length, fill and
 * blocked share are set. Saved games keep their own board, so changing these numbers
 * never breaks a level someone is in the middle of.
 */

export interface ArrowBand {
  /** First level of the band (bands are in ascending order) */
  fromLevel: number;
  size: number;
  minLen: number;
  maxLen: number;
  /** Share of cells the arrows should cover */
  targetFill: number;
  /** At the start, at least this share of arrows must be blocked */
  minBlockedPct: number;
}

export const ARROW_BANDS: ArrowBand[] = [
  // Boards are nearly full, like a dense maze of arrows: 88% on small boards, about 80% on large ones
  { fromLevel: 1, size: 5, minLen: 2, maxLen: 4, targetFill: 0.88, minBlockedPct: 0.25 },
  { fromLevel: 6, size: 7, minLen: 2, maxLen: 5, targetFill: 0.88, minBlockedPct: 0.4 },
  { fromLevel: 21, size: 9, minLen: 3, maxLen: 6, targetFill: 0.86, minBlockedPct: 0.55 },
  { fromLevel: 51, size: 10, minLen: 3, maxLen: 7, targetFill: 0.82, minBlockedPct: 0.6 },
  { fromLevel: 101, size: 11, minLen: 3, maxLen: 7, targetFill: 0.81, minBlockedPct: 0.62 },
  { fromLevel: 201, size: 12, minLen: 3, maxLen: 8, targetFill: 0.8, minBlockedPct: 0.64 },
];

/**
 * Fixed work per level, never a time limit: a time limit would give different boards on slow
 * and fast phones. Raising any of these changes every board, so bump GENERATOR_VERSION too.
 */
export const GENERATOR_BUDGET = {
  /** Whole boards built per level; the best one is kept */
  candidates: 10,
  /** Extra boards tried when none of the first ones reaches minBlockedPct */
  extraCandidates: 30,
  /** Placement tries per board before it is considered full */
  placementTries: 800,
  /** Arrow shapes compared per placement; the one that blocks the most is used */
  optionsPerPlacement: 8,
};

/** Bump when the generator or this table changes the boards it produces */
export const GENERATOR_VERSION = 2;

/** Seed text per level: same level, same board, everywhere */
export const levelSeed = (level: number) => `temple-arrows-v${GENERATOR_VERSION}-level-${level}`;

export function bandForLevel(level: number): ArrowBand {
  let band = ARROW_BANDS[0];
  for (const b of ARROW_BANDS) if (level >= b.fromLevel) band = b;
  return band;
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Shape } from '../game/blockShapes';
import { createEmptyGrid, Grid } from '../game/gridLogic';

export interface PuzzlePieceDef {
  shape: Shape;
  color: string;
}

export interface PuzzleLevel {
  id: number;
  title: string;
  rewardStars: number;
  grid: Grid;
  pieces: PuzzlePieceDef[];
}

function makeGridFromRowsCols(
  rows: number[],
  cols: number[],
  holes: [number, number][],
  fillColor = '#448AFF'
): Grid {
  const g = createEmptyGrid(8);
  const holeSet = new Set(holes.map(([r, c]) => `${r}-${c}`));
  for (const r of rows) {
    for (let c = 0; c < 8; c++) {
      if (!holeSet.has(`${r}-${c}`)) g[r][c] = fillColor;
    }
  }
  for (const c of cols) {
    for (let r = 0; r < 8; r++) {
      if (!holeSet.has(`${r}-${c}`)) g[r][c] = fillColor;
    }
  }
  return g;
}

export const PUZZLE_LEVELS: PuzzleLevel[] = [
  {
    id: 1,
    title: 'First Line',
    rewardStars: 15,
    grid: makeGridFromRowsCols([3], [], [[3, 6], [3, 7]], '#40C4FF'),
    pieces: [{ shape: [[1, 1]], color: '#FFD740' }],
  },
  {
    id: 2,
    title: 'Crossroads',
    rewardStars: 15,
    grid: makeGridFromRowsCols([4], [4], [[4, 4]], '#E040FB'),
    pieces: [{ shape: [[1]], color: '#69F0AE' }],
  },
  {
    id: 3,
    title: 'Twin Gate',
    rewardStars: 20,
    grid: makeGridFromRowsCols([2, 3], [], [[2, 2], [2, 3], [3, 2], [3, 3]], '#FF5252'),
    pieces: [{ shape: [[1, 1], [1, 1]], color: '#40C4FF' }],
  },
  {
    id: 4,
    title: 'Temple Corner',
    rewardStars: 20,
    grid: makeGridFromRowsCols([5], [5], [[4, 5], [5, 5], [5, 6]], '#FFAB40'),
    pieces: [{ shape: [[1, 0], [1, 1]], color: '#69F0AE' }],
  },
  {
    id: 5,
    title: 'Double Bridge',
    rewardStars: 25,
    grid: makeGridFromRowsCols([1, 6], [], [[1, 0], [1, 1], [6, 6], [6, 7]], '#448AFF'),
    pieces: [
      { shape: [[1, 1]], color: '#FFD740' },
      { shape: [[1, 1]], color: '#FF5252' },
    ],
  },
  {
    id: 6,
    title: 'Triple Beam',
    rewardStars: 25,
    grid: makeGridFromRowsCols([0, 7], [3], [[0, 0], [0, 1], [7, 6], [7, 7], [3, 3], [4, 3]], '#E040FB'),
    pieces: [
      { shape: [[1, 1]], color: '#40C4FF' },
      { shape: [[1, 1]], color: '#69F0AE' },
      { shape: [[1], [1]], color: '#FFAB40' },
    ],
  },
  {
    id: 7,
    title: 'Sun Pillar',
    rewardStars: 30,
    grid: makeGridFromRowsCols([2, 3, 4], [], [[2, 4], [3, 4], [4, 4]], '#FFD740'),
    pieces: [{ shape: [[1], [1], [1]], color: '#FF5252' }],
  },
  {
    id: 8,
    title: 'Jade T-Lock',
    rewardStars: 30,
    grid: makeGridFromRowsCols([3], [2, 3, 4], [[3, 2], [3, 3], [3, 4], [4, 3]], '#69F0AE'),
    pieces: [{ shape: [[1, 1, 1], [0, 1, 0]], color: '#E040FB' }],
  },
  {
    id: 9,
    title: 'Split Vault',
    rewardStars: 35,
    grid: makeGridFromRowsCols([1, 2], [6], [[1, 1], [1, 2], [2, 1], [2, 2], [4, 6], [5, 6], [6, 6]], '#40C4FF'),
    pieces: [
      { shape: [[1, 1], [1, 1]], color: '#FFAB40' },
      { shape: [[1], [1], [1]], color: '#FF5252' },
    ],
  },
  {
    id: 10,
    title: 'Aztec Zigzag',
    rewardStars: 40,
    grid: makeGridFromRowsCols([3, 4], [], [[3, 3], [3, 4], [4, 4], [4, 5]], '#FF5252'),
    pieces: [{ shape: [[1, 1, 0], [0, 1, 1]], color: '#FFD740' }],
  },
  {
    id: 11,
    title: 'Four Corners',
    rewardStars: 45,
    grid: makeGridFromRowsCols([0, 7], [0, 7], [[0, 0], [0, 7], [7, 0], [7, 7]], '#448AFF'),
    pieces: [
      { shape: [[1]], color: '#69F0AE' },
      { shape: [[1]], color: '#FFD740' },
      { shape: [[1]], color: '#FF5252' },
      { shape: [[1]], color: '#E040FB' },
    ],
  },
  {
    id: 12,
    title: 'Grand Altar',
    rewardStars: 50,
    grid: makeGridFromRowsCols(
      [2, 5],
      [2, 5],
      [[2, 2], [2, 3], [5, 4], [5, 5], [3, 2], [4, 5]],
      '#E040FB'
    ),
    pieces: [
      { shape: [[1, 1], [1, 0]], color: '#FFD740' },
      { shape: [[0, 1], [1, 1]], color: '#40C4FF' },
    ],
  },
];

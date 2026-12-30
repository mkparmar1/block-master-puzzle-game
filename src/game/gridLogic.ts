/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Shape } from './blockShapes';

export type Grid = (string | null)[][];

export type BoardShape = 'square' | 'star' | 'curve' | 'diamond' | 'cross';
export const VOID_CELL = 'sp:void';

export const createEmptyGrid = (size: number): Grid => {
  return Array(size)
    .fill(null)
    .map(() => Array(size).fill(null));
};

/** Builds a square or shaped challenge grid where masked cells are marked `sp:void` */
export const createShapedGrid = (size: number, shape: BoardShape = 'square'): Grid => {
  const g = createEmptyGrid(size);
  if (shape === 'square') return g;
  const mid = (size - 1) / 2;
  const cut = Math.max(1, Math.floor(size / 4));

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const dr = Math.abs(r - mid);
      const dc = Math.abs(c - mid);
      let isVoid = false;

      if (shape === 'curve') {
        // Stepped rounded corners forming a curved octagon
        isVoid = dr + dc > size - 1 - Math.max(1, Math.floor(size / 5));
      } else if (shape === 'diamond') {
        // Tighter stepped diamond arena
        isVoid = dr + dc > mid + 1.1;
      } else if (shape === 'cross') {
        // 4 corner quadrant cutouts forming a temple cross
        isVoid = (r < cut || r >= size - cut) && (c < cut || c >= size - cut);
      } else if (shape === 'star') {
        // 8-point / 4-arm star: keep center + axial arms + inner diagonals, carve mid-edge notches
        const inCore = dr <= Math.max(1.6, size * 0.22) && dc <= Math.max(1.6, size * 0.22);
        const inArm = dr <= Math.max(1.1, size * 0.14) || dc <= Math.max(1.1, size * 0.14);
        const inDiag = Math.abs(dr - dc) <= 0.8 && dr <= mid * 0.85;
        isVoid = !(inCore || inArm || inDiag);
      }

      if (isVoid) g[r][c] = VOID_CELL;
    }
  }
  return g;
};

export const canPlaceBlock = (
  grid: Grid,
  shape: Shape,
  row: number,
  col: number
): boolean => {
  const size = grid.length;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 1) {
        const targetRow = row + r;
        const targetCol = col + c;

        if (
          targetRow < 0 ||
          targetRow >= size ||
          targetCol < 0 ||
          targetCol >= size ||
          grid[targetRow][targetCol] !== null
        ) {
          return false;
        }
      }
    }
  }
  return true;
};

export const placeBlock = (
  grid: Grid,
  shape: Shape,
  color: string,
  row: number,
  col: number
): Grid => {
  const newGrid = grid.map((r) => [...r]);
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 1) {
        newGrid[row + r][col + c] = color;
      }
    }
  }
  return newGrid;
};

/** Zen mode: empties the two fullest rows so a stuck board can keep going */
export const relieveBoard = (grid: Grid): Grid => {
  const fullest = grid
    .map((row, r) => ({ r, filled: row.filter((c) => c !== null).length }))
    .sort((a, b) => b.filled - a.filled)
    .slice(0, 2)
    .map((x) => x.r);
  return grid.map((row, r) =>
    fullest.includes(r) ? row.map((cell) => (cell === VOID_CELL ? VOID_CELL : null)) : [...row],
  );
};

/** Full 3×3 squares (Block Sudoku), as [boxRow, boxCol] in square units */
export const fullBoxes = (grid: Grid): [number, number][] => {
  const size = grid.length;
  if (size % 3 !== 0) return [];
  const boxes: [number, number][] = [];
  for (let br = 0; br < size / 3; br++) {
    for (let bc = 0; bc < size / 3; bc++) {
      let full = true;
      for (let r = br * 3; r < br * 3 + 3 && full; r++) {
        for (let c = bc * 3; c < bc * 3 + 3; c++) {
          if (grid[r][c] === null) { full = false; break; }
        }
      }
      if (full) boxes.push([br, bc]);
    }
  }
  return boxes;
};

/** Clears full rows and columns, and with `boxes` (Block Sudoku) full 3×3 squares too */
export const checkLines = (grid: Grid, boxes = false): { newGrid: Grid; clearedLines: number } => {
  const size = grid.length;
  const newGrid = grid.map((r) => [...r]);
  const rowsToClear: number[] = [];
  const colsToClear: number[] = [];
  const boxesToClear = boxes ? fullBoxes(grid) : [];

  // Check rows (skip void cells; require at least 1 playable cell)
  for (let r = 0; r < size; r++) {
    const playable = newGrid[r].filter((cell) => cell !== VOID_CELL);
    if (playable.length > 0 && playable.every((cell) => cell !== null)) {
      rowsToClear.push(r);
    }
  }

  // Check columns (skip void cells; require at least 1 playable cell)
  for (let c = 0; c < size; c++) {
    let playableCount = 0;
    let full = true;
    for (let r = 0; r < size; r++) {
      if (newGrid[r][c] === VOID_CELL) continue;
      playableCount++;
      if (newGrid[r][c] === null) {
        full = false;
        break;
      }
    }
    if (playableCount > 0 && full) {
      colsToClear.push(c);
    }
  }

  const toClear = new Set<string>();
  rowsToClear.forEach((r) => {
    for (let c = 0; c < size; c++) toClear.add(`${r}-${c}`);
  });
  colsToClear.forEach((c) => {
    for (let r = 0; r < size; r++) toClear.add(`${r}-${c}`);
  });
  boxesToClear.forEach(([br, bc]) => {
    for (let r = br * 3; r < br * 3 + 3; r++) {
      for (let c = bc * 3; c < bc * 3 + 3; c++) toClear.add(`${r}-${c}`);
    }
  });

  // Clear marked cells (never clear void cells; 2-hit ice cracks to sp:ice1 first)
  toClear.forEach((key) => {
    const [rStr, cStr] = key.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    if (newGrid[r][c] === VOID_CELL) return;
    if (newGrid[r][c] === 'sp:ice2') {
      newGrid[r][c] = 'sp:ice1';
    } else {
      newGrid[r][c] = null;
    }
  });

  return {
    newGrid,
    clearedLines: rowsToClear.length + colsToClear.length + boxesToClear.length,
  };
};

export const rotateShapeMatrix = (shape: Shape): Shape => {
  const rows = shape.length;
  const cols = shape[0]?.length ?? 0;
  const rotated: Shape = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = shape[r][c];
    }
  }
  return rotated;
};

export const isGameOver = (grid: Grid, availableBlocks: { shape: Shape; power?: string }[]): boolean => {
  if (availableBlocks.length === 0) return false;
  // A power piece (bomb or rainbow) can always be used
  if (availableBlocks.some((b) => b.power)) return false;
  const size = grid.length;

  for (const block of availableBlocks) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (canPlaceBlock(grid, block.shape, r, c)) {
          return false;
        }
      }
    }
  }
  return true;
};

export const isTrueDeadlock = (grid: Grid, availableBlocks: { shape: Shape; power?: string }[]): boolean => {
  if (availableBlocks.length === 0) return false;
  if (availableBlocks.some((b) => b.power)) return false;
  const size = grid.length;

  for (const block of availableBlocks) {
    let shape = block.shape;
    for (let rot = 0; rot < 4; rot++) {
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (canPlaceBlock(grid, shape, r, c)) {
            return false;
          }
        }
      }
      shape = rotateShapeMatrix(shape);
    }
  }
  return true;
};

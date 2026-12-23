/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Surges: a surprise every N points in Classic.
 *
 * Special cells live in the grid as strings starting with "sp:" (normal cells hold a colour):
 *   sp:gold      clear its row or column for stars
 *   sp:chest     clear its row or column for a free refresh
 *   sp:bomb:N    ticking bomb, N moves left; clear its line to defuse, at 0 it turns to stone
 *   sp:stone     plain filler left by an explosion; clears with its line like any block
 * Power pieces are tray pieces with `power` set; their colour is also an "sp:" string so the
 * tray and ghost can draw them.
 */

import { Grid, canPlaceBlock, fullBoxes } from './gridLogic';
import { BlockTemplate, Shape } from './blockShapes';

export type SurgeKind = 'gold' | 'bombPiece' | 'tickingBomb' | 'rainbow' | 'fever' | 'chest' | 'mystery';
export type PowerKind = 'bomb' | 'rainbow' | 'wave' | 'lava' | 'vortex' | 'nova';

/** The order surprises arrive in: rewards and helpers alternate with the one challenge */
export const SURGE_SEQUENCE: SurgeKind[] = ['gold', 'bombPiece', 'tickingBomb', 'rainbow', 'fever', 'chest', 'mystery'];

export const SURGE_INFO: Record<SurgeKind, { title: string; text: string; icon: string }> = {
  gold: { title: 'Gold Block!', text: 'Clear its row or column for +10 stars', icon: '🪙' },
  bombPiece: { title: 'Bomb Piece!', text: 'Drop it anywhere to blast a 3×3 area', icon: '💣' },
  tickingBomb: { title: 'Ticking Bomb!', text: 'Clear its line before the countdown ends', icon: '⏳' },
  rainbow: { title: 'Rainbow Piece!', text: 'Fits any gap and clears its row and column', icon: '🌈' },
  fever: { title: 'Fever!', text: 'Double points for the next 5 moves', icon: '🔥' },
  chest: { title: 'Treasure Chest!', text: 'Clear its line to win a free refresh', icon: '🎁' },
  mystery: { title: 'Mystery Box!', text: 'Clear its line for a random prize', icon: '❓' },
};

/** Fever lasts this many moves, at double points */
export const FEVER_MOVES = 5;
/** Moves without any clear before a Lucky Break helper arrives */
export const DRY_SPELL_MOVES = 7;
/** Board this full (share of cells) brings a Rescue bomb piece, at most once every RESCUE_COOLDOWN moves */
export const RESCUE_FILL = 0.7;
export const RESCUE_COOLDOWN = 10;

export type MysteryPrize = 'stars' | 'refresh' | 'rainbow' | 'bomb' | 'wave' | 'lava' | 'vortex' | 'nova';
export function rollMysteryPrize(random: () => number = Math.random): MysteryPrize {
  const prizes: MysteryPrize[] = ['stars', 'refresh', 'rainbow', 'bomb', 'wave', 'lava', 'vortex', 'nova'];
  return prizes[Math.floor(random() * prizes.length)];
}

export const DEFAULT_SURGE_STEP = 1000;
export const DEFAULT_BOMB_MOVES = 8;
export const MIN_BOMB_MOVES = 4;
/** Defusing a ticking bomb is worth this many points */
export const BOMB_DEFUSE_POINTS = 500;
/** Score from which larger (hard) pieces start mixing into Classic trays */
export const HARD_MIX_FROM_SCORE = 6000;

export const GOLD = 'sp:gold';
export const CHEST = 'sp:chest';
export const STONE = 'sp:stone';
export const MYSTERY = 'sp:mystery';
export const bombCell = (moves: number) => `sp:bomb:${moves}`;

export const isSpecial = (cell: string | null): cell is string => !!cell && cell.startsWith('sp:');
export const bombMovesLeft = (cell: string | null): number | null =>
  cell && cell.startsWith('sp:bomb:') ? Number(cell.slice(8)) : null;

/** Colour to use where a real CSS colour is needed (ghost preview, glow) for an "sp:" colour */
export function displayColor(color: string): string {
  if (!color.startsWith('sp:')) return color;
  if (color === 'sp:rainbow') return '#E879F9';
  if (color === 'sp:bombpiece') return '#F97316';
  if (color === 'sp:wave') return '#22D3EE';
  if (color === 'sp:lava') return '#FB7185';
  if (color === 'sp:vortex') return '#34D399';
  if (color === 'sp:nova') return '#FACC15';
  return '#F5C443';
}

const POWER_COLORS: Record<PowerKind, string> = {
  bomb: 'sp:bombpiece',
  rainbow: 'sp:rainbow',
  wave: 'sp:wave',
  lava: 'sp:lava',
  vortex: 'sp:vortex',
  nova: 'sp:nova',
};

export function makePowerPiece(power: PowerKind): BlockTemplate {
  return {
    id: `${power}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    shape: [[1]],
    color: POWER_COLORS[power],
    power,
    rotationIndex: 0,
  };
}

/** Countdown for the ticking bomb: shorter each full cycle of surprises */
export function bombMovesFor(surgeCount: number, baseMoves = DEFAULT_BOMB_MOVES): number {
  const cycle = Math.floor(surgeCount / SURGE_SEQUENCE.length);
  return Math.max(MIN_BOMB_MOVES, baseMoves - cycle);
}

/** Where a piece may be dropped: bombs anywhere on the board, rainbows on any empty cell */
export function canPlacePiece(
  grid: Grid,
  block: { shape: Shape; power?: PowerKind },
  row: number,
  col: number,
): boolean {
  const size = grid.length;
  if (block.power === 'bomb' || block.power === 'lava' || block.power === 'nova') {
    return row >= 0 && row < size && col >= 0 && col < size;
  }
  if (block.power === 'rainbow' || block.power === 'wave' || block.power === 'vortex') {
    return row >= 0 && row < size && col >= 0 && col < size && grid[row][col] === null;
  }
  return canPlaceBlock(grid, block.shape, row, col);
}

/** Rows and columns (and with `boxes`, 3×3 squares) that are full right now */
export function fullLines(grid: Grid, boxes = false): { rows: number[]; cols: number[]; boxes: [number, number][] } {
  const size = grid.length;
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < size; r++) if (grid[r].every((c) => c !== null)) rows.push(r);
  for (let c = 0; c < size; c++) if (grid.every((row) => row[c] !== null)) cols.push(c);
  return { rows, cols, boxes: boxes ? fullBoxes(grid) : [] };
}

/** Special cells sitting in the given rows/columns/3×3 squares (each cell once) */
export function specialsInLines(grid: Grid, rows: number[], cols: number[], boxes: [number, number][] = []): string[] {
  const found: string[] = [];
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = grid[r][c];
      const inBox = boxes.some(([br, bc]) => Math.floor(r / 3) === br && Math.floor(c / 3) === bc);
      if (isSpecial(cell) && (rows.includes(r) || cols.includes(c) || inBox)) found.push(cell);
    }
  }
  return found;
}

/**
 * Drops a power piece. Bomb: empties the 3×3 area around the target (no points for what it removes,
 * and a bomb cell blasted this way is defused). Rainbow: fills the gap, then clears its row and column.
 */
export function applyPowerPiece(
  grid: Grid,
  power: PowerKind,
  row: number,
  col: number,
): { grid: Grid; clearedLines: number; specialsHit: string[] } {
  const size = grid.length;
  const g = grid.map((r) => [...r]);
  const specialsHit: string[] = [];
  if (power === 'bomb') {
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        if (isSpecial(g[r][c])) specialsHit.push(g[r][c] as string);
        g[r][c] = null;
      }
    }
    return { grid: g, clearedLines: 0, specialsHit };
  }
  if (power === 'wave') {
    let rowsCleared = 0;
    for (let r = row - 1; r <= row + 1; r++) {
      if (r < 0 || r >= size) continue;
      rowsCleared++;
      for (let c = 0; c < size; c++) {
        if (isSpecial(g[r][c])) specialsHit.push(g[r][c] as string);
        g[r][c] = null;
      }
    }
    return { grid: g, clearedLines: rowsCleared, specialsHit };
  }
  if (power === 'lava') {
    for (let r = row - 2; r <= row + 2; r++) {
      for (let c = col - 2; c <= col + 2; c++) {
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        if (Math.abs(r - row) + Math.abs(c - col) > 2) continue;
        if (isSpecial(g[r][c])) specialsHit.push(g[r][c] as string);
        g[r][c] = null;
      }
    }
    return { grid: g, clearedLines: 1, specialsHit };
  }
  if (power === 'vortex') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r - c !== row - col && r + c !== row + col) continue;
        if (isSpecial(g[r][c])) specialsHit.push(g[r][c] as string);
        g[r][c] = null;
      }
    }
    return { grid: g, clearedLines: 2, specialsHit };
  }
  if (power === 'nova') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isSpecial(g[r][c])) specialsHit.push(g[r][c] as string);
        g[r][c] = null;
      }
    }
    return { grid: g, clearedLines: 4, specialsHit };
  }
  for (let i = 0; i < size; i++) {
    for (const [r, c] of [[row, i], [i, col]] as const) {
      if (r === row && c === col) continue;
      if (isSpecial(g[r][c])) specialsHit.push(g[r][c] as string);
      g[r][c] = null;
    }
  }
  g[row][col] = null;
  return { grid: g, clearedLines: 2, specialsHit };
}

/** True if putting something in (r, c) would leave its row or column completely full */
function wouldCompleteLine(grid: Grid, r: number, c: number): boolean {
  const size = grid.length;
  let rowEmpty = 0;
  let colEmpty = 0;
  for (let i = 0; i < size; i++) {
    if (grid[r][i] === null) rowEmpty++;
    if (grid[i][c] === null) colEmpty++;
  }
  return rowEmpty <= 1 || colEmpty <= 1;
}

/**
 * Puts a special cell on an empty spot that does not complete a line by itself.
 * Ticking bombs go where a line is closest to full, so they can always be defused.
 * Returns null when there is no safe spot.
 */
export function spawnSpecialCell(grid: Grid, cell: string, random: () => number = Math.random): Grid | null {
  const size = grid.length;
  const spots: { r: number; c: number; filled: number }[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== null || wouldCompleteLine(grid, r, c)) continue;
      const rowFilled = grid[r].filter((x) => x !== null).length;
      const colFilled = grid.filter((row) => row[c] !== null).length;
      spots.push({ r, c, filled: Math.max(rowFilled, colFilled) });
    }
  }
  if (spots.length === 0) return null;
  let pool = spots;
  if (cell.startsWith('sp:bomb:')) {
    const best = Math.max(...spots.map((s) => s.filled));
    pool = spots.filter((s) => s.filled >= best - 1);
  }
  const pick = pool[Math.floor(random() * pool.length)];
  const g = grid.map((row) => [...row]);
  g[pick.r][pick.c] = cell;
  return g;
}

/**
 * One move passes for every ticking bomb. A bomb that reaches 0 turns into stone and drops
 * up to 2 more stones on empty neighbours (never completing a line).
 */
export function tickBombs(
  grid: Grid,
  random: () => number = Math.random,
): { grid: Grid; exploded: number; explodedAt: [number, number][] } {
  const size = grid.length;
  const g = grid.map((row) => [...row]);
  let exploded = 0;
  const explodedAt: [number, number][] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const left = bombMovesLeft(g[r][c]);
      if (left === null) continue;
      if (left > 1) {
        g[r][c] = bombCell(left - 1);
        continue;
      }
      exploded++;
      explodedAt.push([r, c]);
      g[r][c] = STONE;
      const neighbours: [number, number][] = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if ((dr || dc) && nr >= 0 && nr < size && nc >= 0 && nc < size && g[nr][nc] === null) {
            neighbours.push([nr, nc]);
          }
        }
      }
      let added = 0;
      while (added < 2 && neighbours.length > 0) {
        const [nr, nc] = neighbours.splice(Math.floor(random() * neighbours.length), 1)[0];
        if (!wouldCompleteLine(g, nr, nc)) {
          g[nr][nc] = STONE;
          added++;
        }
      }
    }
  }
  return { grid: g, exploded, explodedAt };
}

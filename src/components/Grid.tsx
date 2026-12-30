/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Grid as GridType } from '../game/gridLogic';
import { Cell } from './Cell';
import { displayColor } from '../game/surges';
import { HintSparkle } from './ParticleEffect';
import { usePlayerStore } from '../store/usePlayerStore';
import { useDragGhostStore, GhostBlockState } from '../store/useDragGhostStore';
import { getBoardStyle } from '../lib/boardStyles';
import { VOID_CELL } from '../game/gridLogic';
import { ArtName, artUrl } from '../lib/gameArt';

function cn(...classes: any[]) {
  return classes.filter(Boolean).filter(c => typeof c === 'string').join(' ');
}

const CELL_WRAPPER_STYLE: React.CSSProperties = { borderRadius: '6px', overflow: 'hidden' };
const SUDOKU_SHADE_STYLE: React.CSSProperties = { background: 'rgba(245,196,67,0.09)' };

interface GridProps {
  grid: GridType;
  ghostBlock?: GhostBlockState | null;
  hintCell?: { row: number; col: number } | null;
  onCellClick?: (row: number, col: number) => void;
  /** Block Sudoku: 3×3 squares are shaded and clear when full */
  sudokuBoxes?: boolean;
}

const BOARD_ART_PADDING: Record<string, string> = {
  temple: '4.5%',
  ice: '10.5%',
  jade: '13.2%',
  neon: '13.5%',
  royal: '14.5%',
  lava: '18.5%',
  stone: '7.5%',
  wood: '7.5%',
};

export const Grid: React.FC<GridProps> = React.memo(({ grid, ghostBlock: ghostProp, hintCell, onCellClick, sudokuBoxes = false }) => {
  const size = grid.length;
  const blockSkin = usePlayerStore((s) => s.blockSkin);
  const board = getBoardStyle(usePlayerStore((s) => s.boardStyle));
  const storeGhost = useDragGhostStore((s) => s.ghostBlock);
  const ghostBlock = ghostProp !== undefined ? ghostProp : storeGhost;
  // A board image in src/assets/art (board_<style>) replaces the drawn texture
  const boardArt = artUrl(`board_${board.id}` as ArtName);
  const emptyCellStyle = React.useMemo(
    () =>
      boardArt
        ? {
            background: board.id === 'temple' ? 'rgba(54,32,16,0.72)' : 'rgba(6, 12, 16, 0.42)',
            boxShadow: board.id === 'temple'
              ? 'inset 0 2px 4px rgba(0,0,0,0.58), inset 0 0 0 1px rgba(188,128,68,0.22)'
              : 'inset 0 2px 5px rgba(0,0,0,0.58), inset 0 0 0 1px rgba(255,255,255,0.14)',
          }
        : board.emptyCell,
    [boardArt, board.emptyCell, board.id]
  );

  // Pre-drop line-clear detection: compute which rows/cols will clear if ghostBlock is valid
  const clearingRows = new Set<number>();
  const clearingCols = new Set<number>();
  // Power pieces: a rainbow clears its row and column, a bomb blasts the 3×3 around it
  const blastCells = new Set<string>();
  if (ghostBlock?.isValid && ghostBlock.color === 'sp:rainbow') {
    clearingRows.add(ghostBlock.row);
    clearingCols.add(ghostBlock.col);
  } else if (ghostBlock?.isValid && ghostBlock.color === 'sp:bombpiece') {
    for (let r = ghostBlock.row - 1; r <= ghostBlock.row + 1; r++) {
      for (let c = ghostBlock.col - 1; c <= ghostBlock.col + 1; c++) blastCells.add(`${r}-${c}`);
    }
  } else if (ghostBlock?.isValid && ghostBlock.color === 'sp:wave') {
    for (let r = ghostBlock.row - 1; r <= ghostBlock.row + 1; r++) {
      if (r >= 0 && r < size) clearingRows.add(r);
    }
  } else if (ghostBlock?.isValid && ghostBlock.color === 'sp:lava') {
    for (let r = ghostBlock.row - 2; r <= ghostBlock.row + 2; r++) {
      for (let c = ghostBlock.col - 2; c <= ghostBlock.col + 2; c++) {
        if (Math.abs(r - ghostBlock.row) + Math.abs(c - ghostBlock.col) <= 2) blastCells.add(`${r}-${c}`);
      }
    }
  } else if (ghostBlock?.isValid && ghostBlock.color === 'sp:vortex') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r - c === ghostBlock.row - ghostBlock.col || r + c === ghostBlock.row + ghostBlock.col) {
          blastCells.add(`${r}-${c}`);
        }
      }
    }
  } else if (ghostBlock?.isValid && ghostBlock.color === 'sp:nova') {
    for (let r = 0; r < size; r++) clearingRows.add(r);
  } else if (ghostBlock && ghostBlock.isValid) {
    const { row: gR, col: gC, shape } = ghostBlock;
    const isFilledAfterDrop = (r: number, c: number): boolean => {
      if (grid[r][c] === VOID_CELL) return true;
      if (grid[r][c] !== null) return true;
      const sr = r - gR;
      const sc = c - gC;
      return sr >= 0 && sr < shape.length && sc >= 0 && sc < shape[0].length && shape[sr][sc] === 1;
    };
    for (let r = 0; r < size; r++) {
      let playable = 0;
      let rowFull = true;
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== VOID_CELL) playable++;
        if (!isFilledAfterDrop(r, c)) { rowFull = false; break; }
      }
      if (playable > 0 && rowFull) clearingRows.add(r);
    }
    for (let c = 0; c < size; c++) {
      let playable = 0;
      let colFull = true;
      for (let r = 0; r < size; r++) {
        if (grid[r][c] !== VOID_CELL) playable++;
        if (!isFilledAfterDrop(r, c)) { colFull = false; break; }
      }
      if (playable > 0 && colFull) clearingCols.add(c);
    }
    if (sudokuBoxes && size % 3 === 0) {
      for (let br = 0; br < size; br += 3) {
        for (let bc = 0; bc < size; bc += 3) {
          let boxFull = true;
          for (let r = br; r < br + 3 && boxFull; r++) {
            for (let c = bc; c < bc + 3; c++) {
              if (!isFilledAfterDrop(r, c)) { boxFull = false; break; }
            }
          }
          if (boxFull) {
            for (let r = br; r < br + 3; r++) for (let c = bc; c < bc + 3; c++) blastCells.add(`${r}-${c}`);
          }
        }
      }
    }
  }

  return (
    <div
      className="gs-grid aspect-square w-full max-w-md relative overflow-hidden"
      style={{
        ...board.frame,
        ...(boardArt
          ? {
              background: `url("${boardArt}") center / cover no-repeat`,
              border: 'none',
            }
          : {}),
        borderRadius: '1rem',
        padding: boardArt ? (BOARD_ART_PADDING[board.id] ?? '10%') : '8px',
        display: 'grid',
        gridTemplateColumns: `repeat(${size}, 1fr)`,
        gridTemplateRows: `repeat(${size}, 1fr)`,
        gap: '2px',
        // Own GPU layer: the drag preview repaints only the board, never the background art around it
        willChange: 'transform',
      }}
    >
      {/* Grid cells */}
      {grid.map((row, r) =>
        row.map((cell, c) => {
          let color = cell;
          let isGhost = false;
          let isInvalid = false;
          const isHint = hintCell?.row === r && hintCell?.col === c;

          if (ghostBlock) {
            const { row: gR, col: gC, shape, color: gColor, isValid } = ghostBlock;
            const shapeR = r - gR;
            const shapeC = c - gC;

            if (
              shapeR >= 0 &&
              shapeR < shape.length &&
              shapeC >= 0 &&
              shapeC < shape[0].length &&
              shape[shapeR][shapeC] === 1
            ) {
              color = isValid ? displayColor(gColor) : '#EF4444';
              isGhost = true;
              isInvalid = !isValid;
            }
          }

          const isClearingPreview = Boolean(
            ghostBlock?.isValid && (clearingRows.has(r) || clearingCols.has(c) || blastCells.has(`${r}-${c}`))
          );

          if (cell === VOID_CELL) {
            return <div key={`${r}-${c}`} className="relative pointer-events-none opacity-0" style={CELL_WRAPPER_STYLE} />;
          }

          return (
            <div
              key={`${r}-${c}`}
              className="relative"
              style={CELL_WRAPPER_STYLE}
              onClick={onCellClick ? () => onCellClick(r, c) : undefined}
            >
              <Cell
                color={color}
                isGhost={isGhost}
                isInvalid={isInvalid}
                clearPreviewColor={isClearingPreview && ghostBlock ? displayColor(ghostBlock.color) : undefined}
                skin={blockSkin}
                emptyCellStyle={emptyCellStyle}
                emptyDotColor={board.dot}
              />
              {isHint && !color && <HintSparkle show={true} />}
              {sudokuBoxes && !color && (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 0 && (
                <div className="absolute inset-0 pointer-events-none rounded-[6px]" style={SUDOKU_SHADE_STYLE} />
              )}
            </div>
          );
        })
      )}
    </div>
  );
});

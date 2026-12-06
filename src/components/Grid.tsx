/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Grid as GridType } from '../game/gridLogic';
import { Cell } from './Cell';
import { HintSparkle } from './ParticleEffect';

function cn(...classes: any[]) {
  return classes.filter(Boolean).filter(c => typeof c === 'string').join(' ');
}

interface GridProps {
  grid: GridType;
  ghostBlock?: {
    row: number;
    col: number;
    shape: number[][];
    color: string;
    isValid: boolean;
  } | null;
  hintCell?: { row: number; col: number } | null;
  onCellClick?: (row: number, col: number) => void;
}

export const Grid: React.FC<GridProps> = ({ grid, ghostBlock, hintCell, onCellClick }) => {
  const size = grid.length;

  // Pre-drop line-clear detection: compute which rows/cols will clear if ghostBlock is valid
  const clearingRows = new Set<number>();
  const clearingCols = new Set<number>();
  if (ghostBlock && ghostBlock.isValid) {
    const { row: gR, col: gC, shape } = ghostBlock;
    const isFilledAfterDrop = (r: number, c: number): boolean => {
      if (grid[r][c] !== null) return true;
      const sr = r - gR;
      const sc = c - gC;
      return sr >= 0 && sr < shape.length && sc >= 0 && sc < shape[0].length && shape[sr][sc] === 1;
    };
    for (let r = 0; r < size; r++) {
      let rowFull = true;
      for (let c = 0; c < size; c++) {
        if (!isFilledAfterDrop(r, c)) { rowFull = false; break; }
      }
      if (rowFull) clearingRows.add(r);
    }
    for (let c = 0; c < size; c++) {
      let colFull = true;
      for (let r = 0; r < size; r++) {
        if (!isFilledAfterDrop(r, c)) { colFull = false; break; }
      }
      if (colFull) clearingCols.add(c);
    }
  }

  return (
    <div
      className="gs-grid aspect-square w-full max-w-md relative overflow-hidden"
      style={{
        background: 'rgba(15, 7, 29, 0.94)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1.5px solid rgba(229, 184, 66, 0.25)',
        borderRadius: '1.5rem',
        padding: '8px',
        boxShadow: `
          0 0 0 1px rgba(229,184,66,0.08),
          0 20px 60px rgba(0,0,0,0.68),
          inset 0 1px 0 rgba(255,255,255,0.06),
          0 0 36px rgba(139,92,246,0.12)
        `,
        display: 'grid',
        gridTemplateColumns: `repeat(${size}, 1fr)`,
        gridTemplateRows: `repeat(${size}, 1fr)`,
        gap: '4px',
      }}
    >
      {/* Grid inner ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none rounded-[1.4rem] opacity-25"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(245,196,67,0.14) 0%, transparent 65%)',
        }}
      />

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
              color = isValid ? gColor : '#EF4444';
              isGhost = true;
              isInvalid = !isValid;
            }
          }

          const isClearingPreview = Boolean(
            ghostBlock?.isValid && (clearingRows.has(r) || clearingCols.has(c))
          );

          return (
            <div
              key={`${r}-${c}`}
              className="relative"
              style={{ borderRadius: '6px', overflow: 'hidden' }}
              onClick={() => onCellClick?.(r, c)}
            >
              <Cell
                color={color}
                isGhost={isGhost}
                isInvalid={isInvalid}
                clearPreviewColor={isClearingPreview ? ghostBlock?.color : undefined}
              />
              {isHint && !color && <HintSparkle show={true} />}
            </div>
          );
        })
      )}
    </div>
  );
};

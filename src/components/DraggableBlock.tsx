/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { BlockTemplate, rotateBlock } from '../game/blockShapes';
import { Grid as GridType } from '../game/gridLogic';
import { canPlacePiece } from '../game/surges';
import { useGameStore } from '../store/useGameStore';
import { Cell } from './Cell';

interface DraggableBlockProps {
  block: BlockTemplate;
  gridRef: React.RefObject<HTMLDivElement | null>;
  gridOverride?: GridType;
  cellSize: number;
  onDrop: (row: number, col: number) => void;
  onDrag: (ghost: { row: number; col: number; shape: number[][]; color: string; isValid: boolean } | null) => void;
  onRotate: (blockId: string, rotated: BlockTemplate) => void;
  onError?: () => void;
}

const TOUCH_LIFT_PX = 84; // Lifts block cleanly above thumb on touch
const TOUCH_GAIN_X = 1.22; // Lets a small thumb movement reach left/right edges easily
const TOUCH_GAIN_Y = 1.38; // Lets a small thumb movement reach top of board effortlessly

export const DraggableBlock: React.FC<DraggableBlockProps> = React.memo(({
  block,
  gridRef,
  gridOverride,
  cellSize,
  onDrop,
  onDrag,
  onRotate,
  onError,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isInvalidDrop, setIsInvalidDrop] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const blockNodeRef = useRef<HTMLDivElement>(null);
  const storeGrid = useGameStore((s) => s.grid);
  const grid = gridOverride ?? storeGrid;
  const setInvalidAction = useGameStore((s) => s.setInvalidAction);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    liftY: number;
    gainX: number;
    gainY: number;
    gridRect: DOMRect | null;
    startBlockRect: DOMRect | null;
    exactCellWidth: number;
    gap: number;
    gridPadding: number;
    firstActiveRow: number;
    firstActiveCol: number;
    lastGhostKey: string;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    liftY: 0,
    gainX: 1,
    gainY: 1,
    gridRect: null,
    startBlockRect: null,
    exactCellWidth: 36,
    gap: 4,
    gridPadding: 8,
    firstActiveRow: 0,
    firstActiveCol: 0,
    lastGhostKey: '',
  });

  const computeGridMetrics = useCallback(() => {
    const size = grid.length;
    const gridRect = gridRef.current?.getBoundingClientRect() ?? null;
    const gridPadding = 8;
    const gap = 4;
    const exactCellWidth = gridRect
      ? (gridRect.width - gridPadding * 2 - (size - 1) * gap) / size
      : Math.max(28, cellSize - gap);

    let firstActiveRow = 0;
    let firstActiveCol = 0;
    let found = false;
    for (let r = 0; r < block.shape.length && !found; r++) {
      for (let c = 0; c < block.shape[r].length; c++) {
        if (block.shape[r][c] === 1) {
          firstActiveRow = r;
          firstActiveCol = c;
          found = true;
          break;
        }
      }
    }

    return { gridRect, exactCellWidth, gap, gridPadding, firstActiveRow, firstActiveCol };
  }, [block.shape, cellSize, grid.length, gridRef]);

  const getOriginFromOffset = useCallback((tx: number, ty: number) => {
    const st = dragStateRef.current;
    if (!st.gridRect || !st.startBlockRect) return null;

    const { gridRect, startBlockRect, exactCellWidth, gap, gridPadding, firstActiveRow, firstActiveCol } = st;
    const span = exactCellWidth + gap;

    // Position of the dragged block's top-left corner at full 1:1 scale (matching translate3d(tx, ty, 0))
    const blockFullW = block.shape[0].length * exactCellWidth + (block.shape[0].length - 1) * gap;
    const blockFullH = block.shape.length * exactCellWidth + (block.shape.length - 1) * gap;
    const restCenterX = startBlockRect.left + startBlockRect.width / 2;
    const restCenterY = startBlockRect.top + startBlockRect.height / 2;

    const currentLeft = restCenterX + tx - blockFullW / 2;
    const currentTop = restCenterY + ty - blockFullH / 2;

    const cellCenterX = currentLeft + firstActiveCol * span + exactCellWidth / 2;
    const cellCenterY = currentTop + firstActiveRow * span + exactCellWidth / 2;

    const relX = cellCenterX - gridRect.left - gridPadding;
    const relY = cellCenterY - gridRect.top - gridPadding;

    const col = Math.round((relX - exactCellWidth / 2) / span);
    const row = Math.round((relY - exactCellWidth / 2) / span);

    return {
      originRow: row - firstActiveRow,
      originCol: col - firstActiveCol,
      currentLeft,
      currentTop,
    };
  }, [block.shape]);

  const finishDrag = useCallback((clientX: number, clientY: number, cancelled: boolean) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;

    const node = blockNodeRef.current;
    if (node) {
      node.style.transition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)';
      node.style.transform = 'translate3d(0px, 0px, 0px) scale(0.62)';
    }

    setIsDragging(false);
    st.lastGhostKey = '';
    onDrag(null);

    if (cancelled) return;

    // Single tap (< 6px drag) rotates the block cleanly on both touch and mouse
    if (Math.hypot(clientX - st.startX, clientY - st.startY) < 6) {
      const rotated = rotateBlock(block);
      onRotate(block.id, rotated);
      return;
    }

    const tx = (clientX - st.startX) * st.gainX;
    const ty = (clientY - st.startY) * st.gainY - st.liftY;
    const coords = getOriginFromOffset(tx, ty);
    if (!coords || !st.gridRect) return;

    const { originRow, originCol, currentLeft, currentTop } = coords;
    const size = grid.length;
    const inBounds =
      originRow >= 0 &&
      originRow <= size - block.shape.length &&
      originCol >= 0 &&
      originCol <= size - block.shape[0].length;

    if (inBounds && canPlacePiece(grid, block, originRow, originCol)) {
      onDrop(originRow, originCol);
    } else if (inBounds) {
      setIsInvalidDrop(true);
      setInvalidAction('occupied');
      onError?.();
      setTimeout(() => setIsInvalidDrop(false), 380);
    } else {
      const span = st.exactCellWidth + st.gap;
      const relX = currentLeft - st.gridRect.left;
      const relY = currentTop - st.gridRect.top;
      if (
        relX > -span * 1.5 &&
        relX < (size + 1) * span &&
        relY > -span * 1.5 &&
        relY < (size + 1) * span
      ) {
        setInvalidAction('out-of-bounds');
        onError?.();
      }
    }
  }, [block.shape, getOriginFromOffset, grid, onDrag, onDrop, onError, setInvalidAction]);

  useEffect(() => {
    const handleWindowMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      e.preventDefault();

      const tx = (e.clientX - st.startX) * st.gainX;
      const ty = (e.clientY - st.startY) * st.gainY - st.liftY;
      const node = blockNodeRef.current;
      if (node) {
        node.style.transform = `translate3d(${tx}px, ${ty}px, 0px) scale(1)`;
      }

      const coords = getOriginFromOffset(tx, ty);
      if (!coords) return;

      const { originRow, originCol } = coords;
      const size = grid.length;
      const inBounds =
        originRow >= 0 &&
        originRow <= size - block.shape.length &&
        originCol >= 0 &&
        originCol <= size - block.shape[0].length;

      if (inBounds) {
        const isValid = canPlacePiece(grid, block, originRow, originCol);
        const key = `${originRow}:${originCol}:${isValid ? 1 : 0}`;
        if (st.lastGhostKey !== key) {
          st.lastGhostKey = key;
          onDrag({
            row: originRow,
            col: originCol,
            shape: block.shape,
            color: block.color,
            isValid,
          });
        }
      } else if (st.lastGhostKey !== '') {
        st.lastGhostKey = '';
        onDrag(null);
      }
    };

    const handleWindowUp = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      finishDrag(e.clientX, e.clientY, false);
    };

    const handleWindowCancel = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      finishDrag(e.clientX, e.clientY, true);
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: false });
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowCancel);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);
    };
  }, [block.color, block.shape, finishDrag, getOriginFromOffset, grid, onDrag]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();

    const node = blockNodeRef.current;
    if (!node) return;

    const metrics = computeGridMetrics();
    const startBlockRect = node.getBoundingClientRect();
    const isTouch = e.pointerType === 'touch';
    const liftY = isTouch ? TOUCH_LIFT_PX : 14;
    const gainX = isTouch ? TOUCH_GAIN_X : 1;
    const gainY = isTouch ? TOUCH_GAIN_Y : 1;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      liftY,
      gainX,
      gainY,
      ...metrics,
      startBlockRect,
      lastGhostKey: '',
    };

    if (node) {
      node.style.transition = 'none';
      node.style.transform = `translate3d(0px, ${-liftY}px, 0px) scale(1)`;
    }
    setIsDragging(true);
    setIsInvalidDrop(false);
  };

  const activeCellPx = Math.max(24, Math.floor(dragStateRef.current.exactCellWidth || (cellSize > 0 ? cellSize - 4 : 36)));
  const cellBoxPx = cellSize > 0 ? Math.max(26, cellSize - 4) : 36;

  return (
    <div
      ref={wrapperRef}
      onPointerDown={handlePointerDown}
      className="relative flex items-center justify-center w-full h-full select-none cursor-grab active:cursor-grabbing"
      style={{ touchAction: 'none' }}
    >
      <div
        ref={blockNodeRef}
        className="flex items-center justify-center relative will-change-transform pointer-events-none"
        style={{
          touchAction: 'none',
          transform: 'translate3d(0px, 0px, 0px) scale(0.62)',
          transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: isDragging ? 120 : 20,
        }}
      >
        <div
          className={isInvalidDrop ? 'animate-bounce' : undefined}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${block.shape[0].length}, ${isDragging ? activeCellPx : cellBoxPx}px)`,
            gap: '4px',
          }}
        >
          {block.shape.map((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                style={{
                  width: `${isDragging ? activeCellPx : cellBoxPx}px`,
                  height: `${isDragging ? activeCellPx : cellBoxPx}px`,
                  visibility: cell === 1 ? 'visible' : 'hidden',
                }}
              >
                {cell === 1 && <Cell color={block.color} isStatic />}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
});

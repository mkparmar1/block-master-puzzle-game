/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { BlockTemplate, rotateBlock } from '../game/blockShapes';
import { Grid as GridType } from '../game/gridLogic';
import { canPlacePiece } from '../game/surges';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { useDragGhostStore, GhostBlockState } from '../store/useDragGhostStore';
import { Cell } from './Cell';

interface DraggableBlockProps {
  block: BlockTemplate;
  gridRef: React.RefObject<HTMLDivElement | null>;
  gridOverride?: GridType;
  cellSize: number;
  onDrop: (row: number, col: number) => void;
  onDrag?: (ghost: GhostBlockState | null) => void;
  onRotate: (blockId: string, rotated: BlockTemplate) => void;
  onPickup?: () => void;
  onError?: () => void;
}

const TOUCH_LIFT_PX = 140; // Immediately pops block into the board on touch, well above your thumb
const TOUCH_GAIN_X = 1.3; // Comfortable short thumb sweep reaches both edges
const TOUCH_GAIN_Y = 1.75; // Short upward thumb slide reaches the very top row effortlessly

export const DraggableBlock: React.FC<DraggableBlockProps> = React.memo(({
  block,
  gridRef,
  gridOverride,
  cellSize,
  onDrop,
  onDrag,
  onRotate,
  onPickup,
  onError,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isInvalidDrop, setIsInvalidDrop] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const blockNodeRef = useRef<HTMLDivElement>(null);
  const storeGrid = useGameStore((s) => s.grid);
  const blockSkin = usePlayerStore((s) => s.blockSkin);
  const grid = gridOverride ?? storeGrid;
  const setInvalidAction = useGameStore((s) => s.setInvalidAction);
  const emitDrag = useCallback(
    (ghost: GhostBlockState | null) => {
      if (onDrag) onDrag(ghost);
      else useDragGhostStore.getState().setGhostBlock(ghost);
    },
    [onDrag]
  );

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
    const gridEl = (gridRef.current?.querySelector('.gs-grid') as HTMLElement | null) ?? gridRef.current;
    const gridRect = gridEl?.getBoundingClientRect() ?? null;
    const cs = gridEl ? getComputedStyle(gridEl) : null;
    const computedPadL = cs ? parseFloat(cs.paddingLeft) : NaN;
    const computedPadR = cs ? parseFloat(cs.paddingRight) : NaN;
    const borderL = cs ? parseFloat(cs.borderLeftWidth) || 0 : 0;
    const borderR = cs ? parseFloat(cs.borderRightWidth) || 0 : 0;
    const gridPadding = Number.isFinite(computedPadL) && computedPadL > 0 ? computedPadL : 8;
    const padR = Number.isFinite(computedPadR) && computedPadR > 0 ? computedPadR : gridPadding;
    const gap = 2;
    const innerWidth = gridRect ? gridRect.width - borderL - borderR - gridPadding - padR : 0;
    const exactCellWidth = innerWidth > 0
      ? (innerWidth - (size - 1) * gap) / size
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
    const snapBack = () => {
      if (node) {
        node.style.transition = 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)';
        node.style.transform = 'translate3d(0px, 0px, 0px) scale(0.62)';
      }
    };

    setIsDragging(false);
    st.lastGhostKey = '';
    emitDrag(null);

    if (cancelled) {
      snapBack();
      return;
    }

    // Single tap (< 6px drag) rotates the block cleanly on both touch and mouse
    if (Math.hypot(clientX - st.startX, clientY - st.startY) < 6) {
      snapBack();
      const rotated = rotateBlock(block);
      onRotate(block.id, rotated);
      return;
    }

    const tx = (clientX - st.startX) * st.gainX;
    const ty = (clientY - st.startY) * st.gainY - st.liftY;
    const coords = getOriginFromOffset(tx, ty);
    if (!coords || !st.gridRect) {
      snapBack();
      return;
    }

    const { originRow, originCol, currentLeft, currentTop } = coords;
    const size = grid.length;
    const inBounds =
      originRow >= 0 &&
      originRow <= size - block.shape.length &&
      originCol >= 0 &&
      originCol <= size - block.shape[0].length;

    if (inBounds && canPlacePiece(grid, block, originRow, originCol)) {
      // Valid drop: skip snap-back transition so placement feels instant
      if (node) {
        node.style.transition = 'none';
        node.style.transform = 'translate3d(0px, 0px, 0px) scale(0.62)';
      }
      onDrop(originRow, originCol);
    } else if (inBounds) {
      snapBack();
      setIsInvalidDrop(true);
      setInvalidAction('occupied');
      onError?.();
      setTimeout(() => setIsInvalidDrop(false), 380);
    } else {
      snapBack();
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
  }, [block, emitDrag, getOriginFromOffset, grid, onDrop, onError, onRotate, setInvalidAction]);

  const rafRef = useRef<number | null>(null);
  const pendingPointerRef = useRef<{ x: number; y: number } | null>(null);

  // Keep latest callbacks/props in refs so window drag listeners mount once and never tear down mid-drag
  const latestRef = useRef({ block, grid, emitDrag, getOriginFromOffset, finishDrag });
  latestRef.current = { block, grid, emitDrag, getOriginFromOffset, finishDrag };

  useEffect(() => {
    const processMove = () => {
      rafRef.current = null;
      const pt = pendingPointerRef.current;
      const st = dragStateRef.current;
      if (!pt || !st.active) return;

      const { block: curBlock, grid: curGrid, emitDrag: curEmit, getOriginFromOffset: curOrigin } = latestRef.current;
      const tx = (pt.x - st.startX) * st.gainX;
      const ty = (pt.y - st.startY) * st.gainY - st.liftY;
      const node = blockNodeRef.current;
      if (node) {
        node.style.transform = `translate3d(${tx}px, ${ty}px, 0px) scale(1)`;
      }

      const coords = curOrigin(tx, ty);
      if (!coords) return;

      const { originRow, originCol } = coords;
      const size = curGrid.length;
      const inBounds =
        originRow >= 0 &&
        originRow <= size - curBlock.shape.length &&
        originCol >= 0 &&
        originCol <= size - curBlock.shape[0].length;

      if (inBounds) {
        const isValid = canPlacePiece(curGrid, curBlock, originRow, originCol);
        const key = `${originRow}:${originCol}:${isValid ? 1 : 0}`;
        if (st.lastGhostKey !== key) {
          st.lastGhostKey = key;
          curEmit({
            row: originRow,
            col: originCol,
            shape: curBlock.shape,
            color: curBlock.color,
            isValid,
          });
        }
      } else if (st.lastGhostKey !== '') {
        st.lastGhostKey = '';
        curEmit(null);
      }
    };

    const handleWindowMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      e.preventDefault();
      pendingPointerRef.current = { x: e.clientX, y: e.clientY };
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(processMove);
      }
    };

    const handleWindowUp = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      latestRef.current.finishDrag(e.clientX, e.clientY, false);
    };

    const handleWindowCancel = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      latestRef.current.finishDrag(e.clientX, e.clientY, true);
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: false });
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowCancel);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);
    };
  }, []);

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
    onPickup?.();
  };

  // Keep cell dimensions fixed at 1:1 board size (scaled purely on GPU via transform) so pickup causes zero layout reflow
  const cellBoxPx = cellSize > 0 ? Math.max(26, cellSize - 2) : 36;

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
          transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: isDragging ? 120 : 20,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${block.shape[0].length}, ${cellBoxPx}px)`,
            gap: '2px',
            transform: isInvalidDrop ? 'translate3d(-6px, 0, 0)' : 'translate3d(0, 0, 0)',
            transition: 'transform 90ms ease-in-out',
          }}
        >
          {block.shape.map((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                style={{
                  width: `${cellBoxPx}px`,
                  height: `${cellBoxPx}px`,
                  visibility: cell === 1 ? 'visible' : 'hidden',
                }}
              >
                {cell === 1 && <Cell color={block.color} skin={blockSkin} isStatic />}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
});

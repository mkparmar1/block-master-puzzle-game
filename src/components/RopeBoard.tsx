/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { isRopePinned, Rope, RopeMove } from '../ropes/game';
import {
  BoardMetrics,
  computeBoardMetrics,
  DragState,
  holeCenter,
  renderRopeScene,
  RopeSpringState,
  stepRopeSprings,
} from '../ropes/ropeRenderer';

interface RopeBoardProps {
  rows: number;
  cols: number;
  ropes: Rope[];
  hint: RopeMove | null;
  disabled: boolean;
  onMove: (move: RopeMove) => void;
  onPinnedTap?: (ropeId: number) => void;
  onPickUp?: () => void;
}

type EndRef = { rope: number; end: 0 | 1 };

export const RopeBoard: React.FC<RopeBoardProps> = ({
  rows,
  cols,
  ropes,
  hint,
  disabled,
  onMove,
  onPinnedTap,
  onPickUp,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Mutable refs for 60 FPS interaction with zero React re-renders during drag
  const propsRef = useRef({ rows, cols, ropes, hint, disabled, onMove, onPinnedTap, onPickUp });
  propsRef.current = { rows, cols, ropes, hint, disabled, onMove, onPinnedTap, onPickUp };

  const sizeRef = useRef({ width: 320, height: 360 });
  const springsRef = useRef<Map<number, RopeSpringState>>(new Map());
  const heldRef = useRef<EndRef | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const downHoleRef = useRef<number | null>(null);
  const shakeRef = useRef<{ ropeId: number; until: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const getMetrics = (): BoardMetrics =>
    computeBoardMetrics(sizeRef.current.width, sizeRef.current.height, propsRef.current.rows, propsRef.current.cols);

  const scheduleFrame = () => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();
    const tick = (now: number) => {
      rafRef.current = null;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;

      const { rows: r, cols: c, ropes: curRopes, hint: curHint } = propsRef.current;
      const { width, height } = sizeRef.current;
      const m = computeBoardMetrics(width, height, r, c);

      const moving = stepRopeSprings(curRopes, c, m, springsRef.current, dragRef.current, dt);
      renderRopeScene({
        ctx,
        width,
        height,
        rows: r,
        cols: c,
        ropes: curRopes,
        springs: springsRef.current,
        drag: dragRef.current,
        held: heldRef.current,
        hint: curHint,
        shake: shakeRef.current,
        now,
      });

      const shaking = shakeRef.current !== null && now < shakeRef.current.until;
      if (moving || dragRef.current !== null || curHint !== null || shaking) {
        scheduleFrame();
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  // Observe container size and update high-DPI canvas backing store
  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const resize = () => {
      const rect = el.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = Math.max(200, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      sizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Reset spring positions cleanly on resize
      springsRef.current.clear();
      scheduleFrame();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Redraw when game props update
  useEffect(() => {
    scheduleFrame();
  }, [rows, cols, ropes, hint, disabled]);

  const toCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  /** Strict nearest-hole hit-test within touch radius so nearby ropes aren't grabbed accidentally */
  const findNearestHole = (x: number, y: number, m: BoardMetrics): number | null => {
    const { rows: r, cols: c } = propsRef.current;
    const maxDist = m.cell * 0.45;
    let best: number | null = null;
    let bestDist = maxDist;
    for (let hole = 0; hole < r * c; hole++) {
      const center = holeCenter(hole, c, m);
      const d = Math.hypot(x - center.x, y - center.y);
      if (d <= bestDist) {
        bestDist = d;
        best = hole;
      }
    }
    return best;
  };

  const endAt = (hole: number): EndRef | null => {
    for (const rope of propsRef.current.ropes) {
      const end = rope.ends.indexOf(hole);
      if (end >= 0) return { rope: rope.id, end: end as 0 | 1 };
    }
    return null;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (propsRef.current.disabled) return;
    const p = toCanvasPoint(e);
    if (!p) return;
    const m = getMetrics();
    const hole = findNearestHole(p.x, p.y, m);
    if (hole === null) {
      heldRef.current = null;
      dragRef.current = null;
      scheduleFrame();
      return;
    }

    const endpoint = endAt(hole);
    if (endpoint) {
      if (isRopePinned(propsRef.current.ropes, endpoint.rope, propsRef.current.cols)) {
        shakeRef.current = { ropeId: endpoint.rope, until: performance.now() + 280 };
        propsRef.current.onPinnedTap?.(endpoint.rope);
        scheduleFrame();
        return;
      }
      heldRef.current = endpoint;
      downHoleRef.current = hole;
      dragRef.current = { ropeId: endpoint.rope, end: endpoint.end, pos: p, hoveredHole: hole };
      propsRef.current.onPickUp?.();
      canvasRef.current?.setPointerCapture(e.pointerId);
      scheduleFrame();
    } else if (heldRef.current) {
      // Tap-then-tap into empty hole
      propsRef.current.onMove({ ...heldRef.current, to: hole });
      heldRef.current = null;
      dragRef.current = null;
      downHoleRef.current = null;
      scheduleFrame();
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current || !heldRef.current) return;
    const p = toCanvasPoint(e);
    if (!p) return;
    const m = getMetrics();
    const hole = findNearestHole(p.x, p.y, m);
    dragRef.current.pos = p;
    dragRef.current.hoveredHole = hole;
    scheduleFrame();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current || !heldRef.current) return;
    const p = toCanvasPoint(e);
    const m = getMetrics();
    const hole = p ? findNearestHole(p.x, p.y, m) : null;
    const held = heldRef.current;
    const startHole = downHoleRef.current;

    dragRef.current = null;
    downHoleRef.current = null;

    if (hole === null) {
      heldRef.current = null;
      scheduleFrame();
      return;
    }

    // Released back on the same starting hole -> keep selected for tap-then-tap
    if (hole === startHole) {
      scheduleFrame();
      return;
    }

    // Released on another rope's occupied hole -> snap elastically back
    if (endAt(hole)) {
      heldRef.current = null;
      scheduleFrame();
      return;
    }

    heldRef.current = null;
    propsRef.current.onMove({ ...held, to: hole });
    scheduleFrame();
  };

  const onPointerCancel = () => {
    dragRef.current = null;
    heldRef.current = null;
    downHoleRef.current = null;
    scheduleFrame();
  };

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      />
    </div>
  );
};

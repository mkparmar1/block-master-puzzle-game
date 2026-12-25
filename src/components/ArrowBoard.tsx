/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows board, drawn in SVG: gold arrows with a soft glow on the stone board frame.
 * Leaving arrows slide out like a snake (a gold window moving along the arrow's own path and
 * then out over the edge). Game state is never waited on: arrows that are leaving are already
 * gone from the state, so taps keep working during the animation.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import boardFrame from '../assets/art/board_arrows.jpg';
import { Arrow } from '../arrow/types';
import { bodyLength, bodyPoints, chevron, leaveTrack, toPath } from '../arrow/geometry';

export interface LeavingArrow { arrow: Arrow; start: number }
export interface BlockedFlash { arrowId: number; blockerId: number; start: number }

interface ArrowBoardProps {
  size: number;
  arrows: Arrow[];
  leaving: LeavingArrow[];
  flash: BlockedFlash | null;
  hintId: number | null;
  /** Tap position in cell units (0..size) */
  onTap: (x: number, y: number) => void;
  /** An arrow finished its exit animation */
  onLeft: (arrowId: number) => void;
}

const GOLD = '#F5C443';
const GOLD_LIGHT = '#FEF3C7';
const HINT = '#5EEAD4';
const RED = '#EF4444';
/** Cells per second while sliding out */
const LEAVE_SPEED = 20;
const FLASH_MS = 450;

export const leaveDuration = (arrow: Arrow, size: number) => Math.max(260, (leaveTrack(arrow, size).travel / LEAVE_SPEED) * 1000);

/** One gold arrow: glow, body line, highlight line and chevron head */
const ArrowShape: React.FC<{ d: string; head: string; color: string; glow: string; dash?: string; dashOffset?: number; stroke: number }> = ({
  d, head, color, glow, dash, dashOffset, stroke,
}) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={d} stroke={glow} strokeWidth={stroke * 2.1} strokeDasharray={dash} strokeDashoffset={dashOffset} />
    <path d={d} stroke={color} strokeWidth={stroke} strokeDasharray={dash} strokeDashoffset={dashOffset} />
    <path d={d} stroke={GOLD_LIGHT} strokeOpacity={0.55} strokeWidth={stroke * 0.32} strokeDasharray={dash} strokeDashoffset={dashOffset} />
    <path d={head} stroke={glow} strokeWidth={stroke * 2.1} />
    <path d={head} stroke={color} strokeWidth={stroke * 0.95} />
  </g>
);

export const ArrowBoard: React.FC<ArrowBoardProps> = ({ size, arrows, leaving, flash, hintId, onTap, onLeft }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [now, setNow] = useState(() => performance.now());
  const stroke = size >= 18 ? 0.26 : size >= 11 ? 0.3 : size >= 9 ? 0.27 : 0.24;

  // Animate at display rate only while something is moving or flashing
  const animating = leaving.length > 0 || (flash !== null && now - flash.start < FLASH_MS + 40);
  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    const tick = () => { setNow(performance.now()); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animating]);
  // A new exit or flash starts the loop again even if the clock is stale
  useEffect(() => { if (leaving.length > 0 || flash) setNow(performance.now()); }, [leaving.length, flash]);

  // Report finished exits
  useEffect(() => {
    for (const l of leaving) if (now - l.start >= leaveDuration(l.arrow, size)) onLeft(l.arrow.id);
  }, [now, leaving, size, onLeft]);

  const dots = useMemo(() => {
    const out: React.ReactNode[] = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      out.push(<circle key={`${r}-${c}`} cx={c + 0.5} cy={r + 0.5} r={0.055} fill="rgba(254,243,199,0.3)" />);
    }
    return out;
  }, [size]);

  const flashing = flash && now - flash.start < FLASH_MS ? flash : null;
  const shake = flashing ? Math.sin(((now - flashing.start) / FLASH_MS) * Math.PI * 6) * 0.12 * (1 - (now - flashing.start) / FLASH_MS) : 0;

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    onTap(((e.clientX - rect.left) / rect.width) * size, ((e.clientY - rect.top) / rect.height) * size);
  };

  return (
    <div
      className="relative w-full aspect-square select-none"
      style={{ backgroundImage: `url(${boardFrame})`, backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: '6%' }}
    >
      {/* dark stone inside the frame so the gold reads clearly */}
      <div className="absolute rounded-[3%]" style={{ inset: '6.2%', background: 'radial-gradient(ellipse at 50% 35%, rgba(36,18,64,0.86) 0%, rgba(10,4,22,0.94) 100%)' }} />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute touch-none"
        style={{ inset: '7.5%', width: '85%', height: '85%' }}
        onPointerDown={handlePointer}
        role="img"
        aria-label={`Temple Arrows board, ${arrows.length} arrows left`}
      >
        <defs>
          <clipPath id="ta-board"><rect x={-0.02} y={-0.02} width={size + 0.04} height={size + 0.04} /></clipPath>
        </defs>
        {dots}
        <g clipPath="url(#ta-board)">
          {arrows.map((a) => {
            const isFlash = flashing?.arrowId === a.id;
            const isBlocker = flashing?.blockerId === a.id;
            const isHint = hintId === a.id;
            const color = isFlash ? RED : isHint ? HINT : GOLD;
            const glow = isFlash ? 'rgba(239,68,68,0.45)' : isBlocker ? 'rgba(254,243,199,0.55)' : isHint ? 'rgba(94,234,212,0.5)' : 'rgba(245,196,67,0.22)';
            return (
              <g key={a.id} transform={isFlash ? `translate(${shake} 0)` : undefined} className={isHint ? 'ta-hint' : undefined}>
                <ArrowShape d={toPath(bodyPoints(a))} head={chevron(a)} color={color} glow={glow} stroke={stroke} />
              </g>
            );
          })}
          {leaving.map((l) => {
            const t = Math.max(0, Math.min(1, (now - l.start) / leaveDuration(l.arrow, size)));
            const eased = t * t * (1.6 - 0.6 * t); // quick start, glide out
            const track = leaveTrack(l.arrow, size);
            const travelled = eased * track.travel;
            const len = bodyLength(l.arrow);
            return (
              <ArrowShape
                key={`leave-${l.arrow.id}`}
                d={toPath(track.points)}
                head={chevron(l.arrow, travelled)}
                color={GOLD}
                glow="rgba(254,243,199,0.4)"
                dash={`${len} ${track.length + 4}`}
                dashOffset={-travelled}
                stroke={stroke}
              />
            );
          })}
        </g>
        <style>{`.ta-hint { animation: ta-pulse 0.9s ease-in-out infinite; } @keyframes ta-pulse { 50% { opacity: 0.45; } }`}</style>
      </svg>
    </div>
  );
};

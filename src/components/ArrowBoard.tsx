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

interface JewelPalette { base: string; light: string; deep: string; glow: string; bezel: string }

const JEWEL_PALETTES: JewelPalette[] = [
  { base: '#38B6F6', light: '#B3EEFF', deep: '#094B7C', glow: 'rgba(56,182,246,0.34)', bezel: '#E8C068' }, // Cyan
  { base: '#F02E2E', light: '#FF9898', deep: '#7A0808', glow: 'rgba(240,46,46,0.34)',  bezel: '#E8C068' }, // Ruby Red
  { base: '#55D43C', light: '#B7FF8C', deep: '#135C0B', glow: 'rgba(85,212,60,0.34)',  bezel: '#E8C068' }, // Emerald Green
  { base: '#F7C61F', light: '#FFF59E', deep: '#7D5302', glow: 'rgba(247,198,31,0.34)', bezel: '#F5DA82' }, // Golden Yellow
  { base: '#C042F5', light: '#F0A8FF', deep: '#4E0A78', glow: 'rgba(192,66,245,0.34)', bezel: '#E8C068' }, // Amethyst Purple
  { base: '#F9961E', light: '#FFE18A', deep: '#8A3D02', glow: 'rgba(249,150,30,0.34)', bezel: '#E8C068' }, // Amber Orange
  { base: '#4B67F5', light: '#A5BCFF', deep: '#122078', glow: 'rgba(75,103,245,0.34)', bezel: '#E8C068' }, // Sapphire Blue
];
const HINT_PALETTE: JewelPalette = { base: '#2DD4BF', light: '#CCFBF1', deep: '#115E59', glow: 'rgba(94,234,212,0.58)', bezel: '#FEF3C7' };
const FLASH_PALETTE: JewelPalette = { base: '#EF4444', light: '#FECACA', deep: '#7F1D1D', glow: 'rgba(239,68,68,0.62)', bezel: '#FCA5A5' };
const jewelFor = (id: number): JewelPalette => JEWEL_PALETTES[Math.abs(id) % JEWEL_PALETTES.length];
/** Cells per second while sliding out */
const LEAVE_SPEED = 20;
const FLASH_MS = 450;

export const leaveDuration = (arrow: Arrow, size: number) => Math.max(260, (leaveTrack(arrow, size).travel / LEAVE_SPEED) * 1000);

/** One crystal jewel arrow: glow, champagne-gold bezel, deep edge, jewel core, facet ridge and white gloss highlight */
const ArrowShape: React.FC<{ d: string; head: string; palette: JewelPalette; glowOverride?: string; dash?: string; dashOffset?: number; stroke: number }> = ({
  d, head, palette, glowOverride, dash, dashOffset, stroke,
}) => {
  const glow = glowOverride ?? palette.glow;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {/* Ambient jewel glow */}
      <path d={d} stroke={glow} strokeWidth={stroke * 2.15} strokeDasharray={dash} strokeDashoffset={dashOffset} />
      <path d={head} stroke={glow} strokeWidth={stroke * 2.15} />
      {/* Champagne-gold outer metallic bezel */}
      <path d={d} stroke={palette.bezel} strokeWidth={stroke * 1.48} strokeDasharray={dash} strokeDashoffset={dashOffset} />
      <path d={head} stroke={palette.bezel} strokeWidth={stroke * 1.48} />
      {/* Deep crystal inner border */}
      <path d={d} stroke={palette.deep} strokeWidth={stroke * 1.12} strokeDasharray={dash} strokeDashoffset={dashOffset} />
      <path d={head} stroke={palette.deep} strokeWidth={stroke * 1.12} />
      {/* Vibrant jewel core fill */}
      <path d={d} stroke={palette.base} strokeWidth={stroke * 0.88} strokeDasharray={dash} strokeDashoffset={dashOffset} />
      <path d={head} stroke={palette.base} strokeWidth={stroke * 0.88} />
      {/* Bright luminous crystal ridge */}
      <path d={d} stroke={palette.light} strokeOpacity={0.78} strokeWidth={stroke * 0.42} strokeDasharray={dash} strokeDashoffset={dashOffset} />
      <path d={head} stroke={palette.light} strokeOpacity={0.82} strokeWidth={stroke * 0.40} />
      {/* Crisp white specular gloss filament */}
      <path d={d} stroke="#FFFFFF" strokeOpacity={0.72} strokeWidth={stroke * 0.16} strokeDasharray={dash} strokeDashoffset={dashOffset} />
      <path d={head} stroke="#FFFFFF" strokeOpacity={0.78} strokeWidth={stroke * 0.16} />
    </g>
  );
};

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
            const palette = isFlash ? FLASH_PALETTE : isHint ? HINT_PALETTE : jewelFor(a.id);
            const glowOverride = isBlocker ? 'rgba(254,243,199,0.68)' : undefined;
            return (
              <g key={a.id} transform={isFlash ? `translate(${shake} 0)` : undefined} className={isHint ? 'ta-hint' : undefined}>
                <ArrowShape d={toPath(bodyPoints(a))} head={chevron(a)} palette={palette} glowOverride={glowOverride} stroke={stroke} />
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
                palette={jewelFor(l.arrow.id)}
                glowOverride="rgba(254,243,199,0.5)"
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

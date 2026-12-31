/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { RingLevel, sideTowards } from '../rings/game';

const CELL = 100;
const RADIUS = 33;
const GAP_DEG = 80;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = (GAP_DEG / 360) * LENGTH;
const RING_PALETTES = [
  { main: '#EF4444', light: '#FCA5A5', dark: '#7F1D1D' }, // Ruby
  { main: '#3B82F6', light: '#93C5FD', dark: '#1E3A8A' }, // Sapphire
  { main: '#22C55E', light: '#86EFAC', dark: '#14532D' }, // Emerald
  { main: '#F97316', light: '#FDBA74', dark: '#7C2D12' }, // Amber
  { main: '#A855F7', light: '#D8B4FE', dark: '#4C1D95' }, // Amethyst
  { main: '#22D3EE', light: '#A5F3FC', dark: '#155E75' }, // Aquamarine
  { main: '#EC4899', light: '#F9A8D4', dark: '#831843' }, // Rose Quartz
  { main: '#FACC15', light: '#FEF08A', dark: '#854D0E' }, // Topaz Gold
];
/** Unit step towards each side: up, right, down, left */
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

/** Neighbouring rings never share a colour */
const paletteOf = (row: number, col: number) => RING_PALETTES[(row * 3 + col) % RING_PALETTES.length];

interface RingBoardProps extends RingLevel {
  hintId: number | null;
  /** A locked ring that was just tapped */
  shake: { id: number; nonce: number } | null;
  onTapRing: (id: number) => void;
}

export const RingBoard: React.FC<RingBoardProps> = ({ rows, cols, rings, clasps, hintId, shake, onTapRing }) => {
  // Keeps each ring's total angle growing, so a turn never spins backwards from 270° to 0°
  const angles = useRef(new Map<number, number>());
  const angleOf = (id: number, gap: number) => {
    const before = angles.current.get(id);
    const next = before === undefined ? gap * 90 : before + ((((gap * 90 - before) % 360) + 360) % 360);
    angles.current.set(id, next);
    return next;
  };
  const center = (col: number, row: number) => [col * CELL + CELL / 2, row * CELL + CELL / 2] as const;

  return (
    <svg
      viewBox={`0 0 ${cols * CELL} ${rows * CELL}`}
      className="w-full h-full overflow-visible select-none"
      style={{ maxHeight: '100%' }}
    >
      <defs>
        {RING_PALETTES.map((p, idx) => (
          <linearGradient key={idx} id={`ring-gem-${idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.light} />
            <stop offset="42%" stopColor={p.main} />
            <stop offset="100%" stopColor={p.dark} />
          </linearGradient>
        ))}
      </defs>
      <style>{'@keyframes ring-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}'}</style>
      {rings.map((ring) => {
        const [x, y] = center(ring.col, ring.row);
        const palIdx = (ring.row * 3 + ring.col) % RING_PALETTES.length;
        const p = paletteOf(ring.row, ring.col);
        const locked = clasps.some((c) => !c.released && c.owner === ring.id);
        return (
          <g key={ring.id} style={{ transform: `translate(${x}px, ${y}px)` }}>
            <g
              id={`ring-${ring.id}`}
              role="button"
              aria-label={`Ring row ${ring.row + 1}, column ${ring.col + 1}${locked ? ', locked' : ''}`}
              onClick={() => onTapRing(ring.id)}
              style={{
                opacity: ring.removed ? 0 : 1,
                transform: ring.removed ? 'scale(1.6)' : 'scale(1)',
                transition: 'opacity .35s, transform .35s',
                pointerEvents: ring.removed ? 'none' : 'auto',
                cursor: 'pointer',
              }}
            >
              <circle r={46} fill="transparent" />
              <g key={shake?.id === ring.id ? shake.nonce : 0} style={shake?.id === ring.id ? { animation: 'ring-shake .25s 2' } : undefined}>
                {hintId === ring.id && <circle r={RADIUS} fill="none" stroke="#5EEAD4" strokeWidth={24} opacity={0.65} className="animate-pulse" />}
                <g style={{ transform: `rotate(${angleOf(ring.id, ring.gap)}deg)`, transition: 'transform .2s cubic-bezier(0.22,1,0.36,1)' }}>
                  {/* 3D diamond-cut jewel ring: deep shadow rim, golden bevel, faceted gem gradient, inner facet highlight & specular sheen */}
                  {[
                    { stroke: '#0F051D', width: 20, opacity: 0.9, dash: `${LENGTH - GAP} ${GAP}` },
                    { stroke: '#F59E0B', width: 16.5, opacity: 0.55, dash: `${LENGTH - GAP} ${GAP}` },
                    { stroke: `url(#ring-gem-${palIdx})`, width: 13.5, opacity: 1, dash: `${LENGTH - GAP} ${GAP}` },
                    { stroke: p.light, width: 6, opacity: 0.45, dash: `6 5` },
                    { stroke: '#FFFFFF', width: 2.6, opacity: 0.68, dash: `${LENGTH - GAP} ${GAP}` },
                  ].map((layer, i) => (
                    <circle
                      key={i}
                      r={RADIUS}
                      fill="none"
                      stroke={layer.stroke}
                      strokeWidth={layer.width}
                      strokeOpacity={layer.opacity}
                      strokeLinecap="round"
                      strokeDasharray={layer.dash}
                      transform={`rotate(${-90 + GAP_DEG / 2})`}
                    />
                  ))}
                </g>
              </g>
            </g>
          </g>
        );
      })}

      {/* Clasps sit above the rings: an arm from the owner and a 3D jewel collar gripping the neighbour */}
      {clasps.map((clasp) => {
        const owner = rings[clasp.owner];
        const target = rings[clasp.target];
        const [x, y] = center(owner.col, owner.row);
        const side = sideTowards(owner, target);
        const [dx, dy] = STEP[side];
        const at = (d: number) => [x + dx * d, y + dy * d];
        const [x1, y1] = at(RADIUS + 4);
        const [x2, y2] = at(CELL - RADIUS);
        const refused = shake?.id === clasp.owner;
        const p = paletteOf(owner.row, owner.col);
        const palIdx = (owner.row * 3 + owner.col) % RING_PALETTES.length;
        return (
          <g key={`${clasp.owner}-${clasp.target}`} style={{ opacity: clasp.released ? 0 : 1, transition: 'opacity .25s', pointerEvents: 'none' }}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0F051D" strokeWidth={15} strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={refused ? '#FFFFFF' : `url(#ring-gem-${palIdx})`} strokeWidth={9.5} strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={p.light} strokeWidth={2.5} strokeOpacity={0.65} strokeLinecap="round" />
            <rect
              x={-7}
              y={-13}
              width={14}
              height={26}
              rx={5}
              fill={refused ? '#FFFFFF' : `url(#ring-gem-${palIdx})`}
              stroke="#FDE68A"
              strokeWidth={3}
              transform={`translate(${x2} ${y2}) rotate(${side % 2 === 1 ? 0 : 90})`}
            />
          </g>
        );
      })}
    </svg>
  );
};

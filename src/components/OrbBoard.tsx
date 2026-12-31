/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { canMove, isTubeDone, Move, Tube, TUBE_CAPACITY } from '../orbs/game';

/** One faceted diamond-gem palette and symbol per colour index */
const ORB_STYLES = [
  { main: '#EF4444', light: '#FCA5A5', dark: '#7F1D1D', mark: '◆' }, // Ruby
  { main: '#3B82F6', light: '#93C5FD', dark: '#1E3A8A', mark: '●' }, // Sapphire
  { main: '#FACC15', light: '#FEF08A', dark: '#854D0E', mark: '★' }, // Topaz Gold
  { main: '#22C55E', light: '#86EFAC', dark: '#14532D', mark: '▲' }, // Emerald
  { main: '#A855F7', light: '#D8B4FE', dark: '#4C1D95', mark: '■' }, // Amethyst
  { main: '#F97316', light: '#FDBA74', dark: '#7C2D12', mark: '✚' }, // Amber
  { main: '#22D3EE', light: '#A5F3FC', dark: '#155E75', mark: '✦' }, // Aquamarine
  { main: '#EC4899', light: '#F9A8D4', dark: '#831843', mark: '♥' }, // Rose Quartz
  { main: '#CBD5E1', light: '#F8FAFC', dark: '#475569', mark: '☾' }, // Moonstone
];

interface OrbBoardProps {
  tubes: Tube[];
  selected: number | null;
  hint: Move | null;
  /** The last move, so the arriving orb drops in */
  landed: { tube: number; nonce: number } | null;
  /** Tube that was tapped with an illegal drop, to trigger a short shake */
  invalidTube?: { tube: number; nonce: number } | null;
  onTapTube: (index: number) => void;
}

export const OrbBoard: React.FC<OrbBoardProps> = ({ tubes, selected, hint, landed, invalidTube, onTapTube }) => {
  const rows = tubes.length > 5 ? 2 : 1;
  const perRow = Math.ceil(tubes.length / rows);
  const size = `min(44px, 6dvh, calc((min(100vw, 28rem) - 24px) / ${perRow} - 16px))`;

  const tubeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const topOrbRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const flightRef = useRef<{ toTube: number; nonce: number; dx: number; dy: number } | null>(null);
  const pendingFlightRef = useRef<{ toTube: number; dx: number; dy: number } | null>(null);

  const handleTapTube = (index: number) => {
    if (selected !== null && selected !== index && canMove(tubes, selected, index)) {
      const fromEl = topOrbRefs.current[selected];
      const toTubeEl = tubeRefs.current[index];
      if (fromEl && toTubeEl) {
        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toTubeEl.getBoundingClientRect();
        const orbSize = fromRect.width || 40;
        const targetCount = tubes[index].length;
        const fromCx = fromRect.left + fromRect.width / 2;
        const fromCy = fromRect.top + fromRect.height / 2;
        const toCx = toRect.left + toRect.width / 2;
        // flex-col-reverse with pb-1.5 (6px) and gap-0.5 (2px)
        const toCy = toRect.bottom - 6 - orbSize / 2 - targetCount * (orbSize + 2);
        pendingFlightRef.current = {
          toTube: index,
          dx: fromCx - toCx,
          dy: fromCy - toCy,
        };
      } else {
        pendingFlightRef.current = null;
      }
    } else {
      pendingFlightRef.current = null;
    }
    onTapTube(index);
  };

  if (landed && pendingFlightRef.current && pendingFlightRef.current.toTube === landed.tube) {
    flightRef.current = {
      toTube: landed.tube,
      nonce: landed.nonce,
      dx: pendingFlightRef.current.dx,
      dy: pendingFlightRef.current.dy,
    };
    pendingFlightRef.current = null;
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex justify-center gap-2 w-full">
          {tubes.slice(row * perRow, (row + 1) * perRow).map((tube, i) => {
            const index = row * perRow + i;
            const isSelected = selected === index;
            const isValidTarget = selected !== null && selected !== index && canMove(tubes, selected, index);
            const isInvalid = invalidTube?.tube === index;
            const hinted = hint !== null && (hint[0] === index || hint[1] === index);
            const done = isTubeDone(tube);
            const borderColor = hinted
              ? '#5EEAD4'
              : done
              ? '#FDE047'
              : isSelected
              ? '#FBBF24'
              : isValidTarget
              ? 'rgba(94,234,212,0.85)'
              : 'rgba(245,196,67,0.55)';
            const tubeGlow = hinted
              ? '0 0 18px rgba(94,234,212,0.85)'
              : done
              ? '0 0 18px rgba(253,224,71,0.8), inset 0 0 12px rgba(253,224,71,0.28)'
              : isSelected
              ? '0 0 14px rgba(251,191,36,0.65)'
              : isValidTarget
              ? '0 0 12px rgba(94,234,212,0.4)'
              : '0 4px 10px rgba(0,0,0,0.45)';
            return (
              <motion.button
                key={isInvalid ? `${index}-err-${invalidTube!.nonce}` : index}
                type="button"
                id={`orb-tube-${index}`}
                onClick={() => handleTapTube(index)}
                aria-label={`Tube ${index + 1}, ${tube.length} of ${TUBE_CAPACITY} orbs`}
                className={`relative flex flex-col justify-end items-center ${hinted ? 'animate-pulse' : ''}`}
                style={{
                  paddingTop: `calc(${size} * 0.95)`,
                  zIndex: isSelected || landed?.tube === index ? 30 : 1,
                }}
                initial={isInvalid ? { x: 0 } : false}
                animate={
                  isInvalid
                    ? { x: [-5, 5, -4, 4, 0] }
                    : done
                    ? { scale: [1, 1.06, 1] }
                    : { x: 0, scale: 1 }
                }
                transition={{ duration: 0.28 }}
              >
                {done && (
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 text-amber-300 text-xs font-black drop-shadow-[0_0_8px_rgba(253,224,71,0.95)]"
                    initial={{ opacity: 0, y: 6, scale: 0.6 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                  >
                    ✦
                  </motion.span>
                )}
                <div
                  ref={(el) => {
                    tubeRefs.current[index] = el;
                  }}
                  className="relative flex flex-col-reverse items-center gap-0.5 px-1 pb-1.5 pt-1 transition-[border-color,box-shadow] duration-150"
                  style={{
                    width: `calc(${size} + 12px)`,
                    height: `calc(${size} * ${TUBE_CAPACITY} + 20px)`,
                    borderRadius: '10px 10px 999px 999px',
                    background: done
                      ? 'linear-gradient(90deg, rgba(253,224,71,0.22) 0%, rgba(36,16,58,0.78) 35%, rgba(36,16,58,0.78) 75%, rgba(253,224,71,0.16) 100%)'
                      : 'linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(20,8,38,0.72) 35%, rgba(20,8,38,0.72) 75%, rgba(255,255,255,0.1) 100%)',
                    border: `2px solid ${borderColor}`,
                    boxShadow: tubeGlow,
                  }}
                >
                  {tube.map((color, pos) => {
                    const s = ORB_STYLES[color];
                    const top = pos === tube.length - 1;
                    const dropping = top && landed?.tube === index;
                    const lifted = top && isSelected;
                    const flight =
                      dropping && flightRef.current?.toTube === index && flightRef.current?.nonce === landed?.nonce
                        ? flightRef.current
                        : null;
                    const startX = flight ? flight.dx : 0;
                    const startY = flight ? flight.dy : -68;
                    const apexY = Math.min(startY, 0) - 42;
                    return (
                      <motion.span
                        ref={
                          top
                            ? (el) => {
                                topOrbRefs.current[index] = el;
                              }
                            : undefined
                        }
                        key={dropping ? `${pos}-${landed!.nonce}` : pos}
                        className="relative rounded-full flex items-center justify-center flex-shrink-0 font-black leading-none text-white/85 overflow-hidden select-none"
                        style={{
                          width: size,
                          height: size,
                          fontSize: `calc(${size} * 0.32)`,
                          background: `radial-gradient(circle at 32% 26%, ${s.light} 0%, ${s.main} 36%, ${s.dark} 100%)`,
                          border: `1.5px solid ${lifted ? '#FEF08A' : 'rgba(255,255,255,0.45)'}`,
                          boxShadow: lifted
                            ? `inset 0 2px 4px rgba(255,255,255,0.65), 0 8px 14px rgba(0,0,0,0.65), 0 0 16px ${s.main}`
                            : `inset 0 2px 4px rgba(255,255,255,0.55), inset 0 -4px 6px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.55), 0 0 8px ${s.main}55`,
                          textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                          zIndex: dropping || lifted ? 40 : 1,
                        }}
                        initial={dropping ? { x: startX, y: startY, scale: 1.12 } : false}
                        animate={
                          lifted
                            ? { x: 0, y: `calc(-1 * ${size} * 0.58)`, scale: 1.12 }
                            : dropping
                            ? {
                                x: [startX, startX * 0.45, 0, 0],
                                y: [startY, apexY, 0, 0],
                                scale: [1.12, 1.14, 1, 1],
                                scaleX: [1, 1, 1.12, 1],
                                scaleY: [1, 1, 0.88, 1],
                              }
                            : { x: 0, y: 0, scale: 1 }
                        }
                        transition={
                          dropping
                            ? { duration: 0.34, times: [0, 0.42, 0.84, 1], ease: [0.22, 1, 0.36, 1] }
                            : { type: 'spring', stiffness: 520, damping: 28 }
                        }
                      >
                        {/* Diamond-cut crystal facets overlay */}
                        <svg viewBox="0 0 40 40" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
                          <polygon points="20,2 30,10 20,16 10,10" fill="rgba(255,255,255,0.34)" />
                          <polygon points="10,10 20,16 12,26 4,20" fill="rgba(255,255,255,0.14)" />
                          <polygon points="30,10 36,20 28,26 20,16" fill="rgba(0,0,0,0.16)" />
                          <polygon points="12,26 28,26 20,38" fill="rgba(0,0,0,0.28)" />
                          <polygon points="13,13 27,13 30,20 27,27 13,27 10,20" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="0.9" />
                          <circle cx="13" cy="11" r="2.6" fill="rgba(255,255,255,0.85)" />
                          <circle cx="17" cy="8.5" r="1.2" fill="rgba(255,255,255,0.75)" />
                        </svg>
                        <span className="relative z-10">{s.mark}</span>
                      </motion.span>
                    );
                  })}
                </div>
              </motion.button>
            );
          })}
        </div>
      ))}
    </div>
  );
};

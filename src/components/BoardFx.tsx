/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { motion } from 'motion/react';

/**
 * Board effects for Temple Surges, built from DOM elements only (no canvas), like the other
 * Android-safe effects. Positions are screen pixels.
 */

interface BlastFxProps {
  x: number;
  y: number;
  /** One board cell in pixels; the blast covers about 3×3 cells */
  cell: number;
}

const DEBRIS_COLORS = ['#F97316', '#FACC15', '#EF4444', '#FDE68A', '#9CA3AF'];

/** Explosion: white-hot flash, fireball, shockwave ring, flying debris, smoke and a BOOM word */
export const BlastFx: React.FC<BlastFxProps> = ({ x, y, cell }) => {
  const debris = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
        const dist = cell * (1.6 + Math.random() * 1.6);
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          size: cell * (0.14 + Math.random() * 0.18),
          color: DEBRIS_COLORS[i % DEBRIS_COLORS.length],
          spin: (Math.random() - 0.5) * 540,
          dur: 0.55 + Math.random() * 0.3,
        };
      }),
    [cell],
  );
  const smoke = useMemo(
    () => Array.from({ length: 5 }, () => ({ dx: (Math.random() - 0.5) * cell * 2.2, dy: -cell * (0.8 + Math.random() * 1.2) })),
    [cell],
  );
  const flash = cell * 3.6;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]" aria-hidden="true">
      {/* white-hot flash */}
      <motion.div
        initial={{ scale: 0.2, opacity: 1 }}
        animate={{ scale: 1.35, opacity: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        style={{
          position: 'absolute', left: x - flash / 2, top: y - flash / 2, width: flash, height: flash, borderRadius: '50%',
          background: 'radial-gradient(circle, #FFFFFF 0%, #FEF08A 22%, #FB923C 48%, rgba(239,68,68,0.55) 66%, transparent 74%)',
        }}
      />
      {/* fireball core */}
      <motion.div
        initial={{ scale: 0, opacity: 1 }}
        animate={{ scale: [0, 1.15, 0.9], opacity: [1, 1, 0] }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{
          position: 'absolute', left: x - cell, top: y - cell, width: cell * 2, height: cell * 2, borderRadius: '50%',
          background: 'radial-gradient(circle at 40% 40%, #FFFBEB 0%, #FDBA74 35%, #EA580C 70%, #7C2D12 100%)',
          boxShadow: `0 0 ${cell}px #F97316`,
        }}
      />
      {/* shockwave ring */}
      <motion.div
        initial={{ scale: 0.3, opacity: 0.95 }}
        animate={{ scale: 2.5, opacity: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        style={{
          position: 'absolute', left: x - cell, top: y - cell, width: cell * 2, height: cell * 2, borderRadius: '50%',
          border: `${Math.max(2, cell * 0.08)}px solid #FDE68A`, boxShadow: '0 0 12px #FDE68A',
        }}
      />
      {/* debris */}
      {debris.map((d, i) => (
        <motion.div
          key={i}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
          animate={{ x: d.dx, y: d.dy + cell * 0.6, rotate: d.spin, opacity: 0, scale: 0.4 }}
          transition={{ duration: d.dur, ease: 'easeOut' }}
          style={{
            position: 'absolute', left: x - d.size / 2, top: y - d.size / 2, width: d.size, height: d.size,
            borderRadius: i % 3 === 0 ? '50%' : '2px', background: d.color, boxShadow: `0 0 6px ${d.color}`,
          }}
        />
      ))}
      {/* smoke */}
      {smoke.map((s, i) => (
        <motion.div
          key={`s${i}`}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
          animate={{ x: s.dx, y: s.dy, scale: 1.4, opacity: [0, 0.55, 0] }}
          transition={{ duration: 0.95, delay: 0.12, ease: 'easeOut' }}
          style={{
            position: 'absolute', left: x - cell * 0.5, top: y - cell * 0.5, width: cell, height: cell, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(75,85,99,0.85) 0%, rgba(31,41,55,0) 70%)',
          }}
        />
      ))}
      {/* BOOM word */}
      <motion.div
        initial={{ scale: 0.4, opacity: 0, y: 0 }}
        animate={{ scale: [0.4, 1.25, 1], opacity: [0, 1, 0], y: -cell * 1.2 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        style={{
          position: 'absolute', left: x - cell * 2, top: y - cell * 0.6, width: cell * 4, textAlign: 'center',
          fontSize: Math.max(16, cell * 0.75), fontWeight: 900, fontStyle: 'italic', color: '#FFFBEB',
          WebkitTextStroke: '1.5px #7C2D12', textShadow: '0 2px 0 #7C2D12, 0 0 12px #F97316',
        }}
      >
        BOOM!
      </motion.div>
    </div>
  );
};

interface BeamFxProps {
  /** Grid box on screen */
  rect: { left: number; top: number; width: number; height: number };
  /** Centre of the target cell */
  x: number;
  y: number;
  cell: number;
}

const RAINBOW = 'linear-gradient(90deg, #F87171, #FBBF24, #34D399, #60A5FA, #A78BFA, #F472B6)';

/** Rainbow piece: light beams sweep along its row and column */
export const BeamFx: React.FC<BeamFxProps> = ({ rect, x, y, cell }) => (
  <div className="fixed inset-0 pointer-events-none z-[9999]" aria-hidden="true">
    <motion.div
      initial={{ scaleX: 0, opacity: 1 }}
      animate={{ scaleX: 1, opacity: [1, 1, 0] }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: rect.left, top: y - cell * 0.45, width: rect.width, height: cell * 0.9,
        borderRadius: cell * 0.45, background: RAINBOW, boxShadow: '0 0 18px #FFFFFF', transformOrigin: `${x - rect.left}px 50%`,
      }}
    />
    <motion.div
      initial={{ scaleY: 0, opacity: 1 }}
      animate={{ scaleY: 1, opacity: [1, 1, 0] }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: x - cell * 0.45, top: rect.top, width: cell * 0.9, height: rect.height,
        borderRadius: cell * 0.45, background: RAINBOW.replace('90deg', '180deg'), boxShadow: '0 0 18px #FFFFFF',
        transformOrigin: `50% ${y - rect.top}px`,
      }}
    />
    <motion.div
      initial={{ scale: 0, opacity: 1 }}
      animate={{ scale: 2.2, opacity: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: x - cell * 0.6, top: y - cell * 0.6, width: cell * 1.2, height: cell * 1.2, borderRadius: '50%',
        background: 'radial-gradient(circle, #FFFFFF 0%, rgba(255,255,255,0) 70%)',
      }}
    />
  </div>
);

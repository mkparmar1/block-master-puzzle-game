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

/** Tidal Wave: turquoise water crest sweeps across 3 rows */
export const WaveFx: React.FC<BeamFxProps> = ({ rect, y, cell }) => (
  <div className="fixed inset-0 pointer-events-none z-[9999]" aria-hidden="true">
    <motion.div
      initial={{ x: -rect.width, opacity: 0.95 }}
      animate={{ x: rect.width, opacity: [0.95, 1, 0] }}
      transition={{ duration: 0.68, ease: 'easeInOut' }}
      style={{
        position: 'absolute',
        left: rect.left,
        top: Math.max(rect.top, y - cell * 1.55),
        width: rect.width,
        height: cell * 3.1,
        borderRadius: cell * 0.5,
        background: 'linear-gradient(90deg, rgba(6,182,212,0) 0%, rgba(34,211,238,0.75) 45%, rgba(224,242,254,0.95) 75%, rgba(34,211,238,0) 100%)',
        boxShadow: '0 0 22px rgba(34,211,238,0.7)',
      }}
    />
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: [0.5, 1.15, 1], opacity: [0, 1, 0], y: -cell * 0.8 }}
      transition={{ duration: 0.75, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: rect.left, top: y - cell * 0.5, width: rect.width, textAlign: 'center',
        fontSize: Math.max(15, cell * 0.65), fontWeight: 900, fontStyle: 'italic', color: '#E0F2FE',
        textShadow: '0 2px 0 #0E7490, 0 0 14px #22D3EE',
      }}
    >
      TIDAL WAVE!
    </motion.div>
  </div>
);

/** Volcano Lava: molten magma diamond eruption + rising embers */
export const LavaFx: React.FC<BlastFxProps> = ({ x, y, cell }) => {
  const embers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        dx: (Math.random() - 0.5) * cell * 4.4,
        dy: -cell * (1.2 + Math.random() * 2.2),
        size: cell * (0.14 + Math.random() * 0.16),
        color: i % 2 === 0 ? '#FB7185' : '#FACC15',
      })),
    [cell]
  );
  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]" aria-hidden="true">
      <motion.div
        initial={{ scale: 0.25, rotate: 45, opacity: 1 }}
        animate={{ scale: 1.55, rotate: 45, opacity: 0 }}
        transition={{ duration: 0.62, ease: 'easeOut' }}
        style={{
          position: 'absolute', left: x - cell * 1.8, top: y - cell * 1.8, width: cell * 3.6, height: cell * 3.6,
          borderRadius: cell * 0.35,
          background: 'radial-gradient(circle, #FEF08A 0%, #F97316 45%, #E11D48 80%, transparent 100%)',
          boxShadow: '0 0 28px #F97316',
        }}
      />
      {embers.map((e, i) => (
        <motion.div
          key={i}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: e.dx, y: e.dy, opacity: 0, scale: 0.3 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          style={{
            position: 'absolute', left: x - e.size / 2, top: y - e.size / 2, width: e.size, height: e.size,
            borderRadius: '50%', background: e.color, boxShadow: `0 0 8px ${e.color}`,
          }}
        />
      ))}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: [0.5, 1.2, 1], opacity: [0, 1, 0], y: -cell }}
        transition={{ duration: 0.78, ease: 'easeOut' }}
        style={{
          position: 'absolute', left: x - cell * 2.5, top: y - cell * 0.5, width: cell * 5, textAlign: 'center',
          fontSize: Math.max(15, cell * 0.65), fontWeight: 900, fontStyle: 'italic', color: '#FEF08A',
          textShadow: '0 2px 0 #9F1239, 0 0 14px #F97316',
        }}
      >
        LAVA BLAST!
      </motion.div>
    </div>
  );
};

/** Air Vortex: spinning wind rings + shape-shift banner */
export const VortexFx: React.FC<BeamFxProps> = ({ rect, x, y, cell }) => (
  <div className="fixed inset-0 pointer-events-none z-[9999]" aria-hidden="true">
    <motion.div
      initial={{ scale: 0.2, rotate: 0, opacity: 1 }}
      animate={{ scale: 2.6, rotate: 360, opacity: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: x - cell * 1.4, top: y - cell * 1.4, width: cell * 2.8, height: cell * 2.8,
        borderRadius: '50%', border: `${Math.max(3, cell * 0.1)}px dashed #34D399`,
        boxShadow: '0 0 20px #34D399, inset 0 0 16px #22D3EE',
      }}
    />
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: [0.5, 1.15, 1], opacity: [0, 1, 0], y: -cell }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: rect.left, top: y - cell * 0.5, width: rect.width, textAlign: 'center',
        fontSize: Math.max(14, cell * 0.6), fontWeight: 900, fontStyle: 'italic', color: '#A7F3D0',
        textShadow: '0 2px 0 #065F46, 0 0 14px #34D399',
      }}
    >
      WIND VORTEX • SHAPES SHIFTED!
    </motion.div>
  </div>
);

/** Sun Supernova: full-board golden flash */
export const NovaFx: React.FC<BeamFxProps> = ({ rect, y, cell }) => (
  <div className="fixed inset-0 pointer-events-none z-[9999]" aria-hidden="true">
    <motion.div
      initial={{ scale: 0.2, opacity: 0.95 }}
      animate={{ scale: 1.15, opacity: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: rect.left, top: rect.top, width: rect.width, height: rect.height,
        borderRadius: '1.5rem',
        background: 'radial-gradient(circle, #FFFFFF 0%, #FDE047 38%, rgba(245,158,11,0.5) 75%, transparent 100%)',
        boxShadow: '0 0 36px #FACC15',
      }}
    />
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: [0.5, 1.25, 1], opacity: [0, 1, 0], y: -cell }}
      transition={{ duration: 0.85, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: rect.left, top: y - cell * 0.5, width: rect.width, textAlign: 'center',
        fontSize: Math.max(16, cell * 0.7), fontWeight: 900, fontStyle: 'italic', color: '#FFFBEB',
        textShadow: '0 2px 0 #92400E, 0 0 18px #FACC15',
      }}
    >
      SUN SUPERNOVA!
    </motion.div>
  </div>
);

/** Energy Sweep + Completion Flash: bright central core + soft fading trail across cleared board */
export const EnergySweepFx: React.FC<BeamFxProps> = ({ rect, y, cell }) => (
  <div className="fixed inset-0 pointer-events-none z-[9997]" aria-hidden="true">
    {/* Soft local completion flash inside the board (never full-screen white) */}
    <motion.div
      initial={{ opacity: 0.45 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      style={{
        position: 'absolute',
        left: rect.left,
        top: Math.max(rect.top, y - cell * 0.65),
        width: rect.width,
        height: cell * 1.3,
        borderRadius: cell * 0.35,
        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.65) 50%, transparent 100%)',
      }}
    />
    {/* Directional Energy Sweep beam */}
    <motion.div
      initial={{ x: -rect.width * 0.65, opacity: 0.95 }}
      animate={{ x: rect.width * 0.95, opacity: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      style={{
        position: 'absolute',
        left: rect.left,
        top: Math.max(rect.top, y - cell * 0.45),
        width: rect.width * 0.65,
        height: cell * 0.9,
        borderRadius: cell * 0.45,
        background: 'linear-gradient(90deg, transparent 0%, rgba(250,204,21,0.55) 45%, rgba(255,255,255,0.95) 80%, transparent 100%)',
      }}
    />
  </div>
);

/** Per-row and per-column directional anticipation glow + energy sweep */
export const RowColSweepFx: React.FC<{
  rect: { left: number; top: number; width: number; height: number };
  size: number;
  rows: number[];
  cols: number[];
}> = ({ rect, size, rows, cols }) => {
  const cellH = rect.height / size;
  const cellW = rect.width / size;
  return (
    <div className="fixed inset-0 pointer-events-none z-[9997] overflow-hidden" aria-hidden="true">
      {rows.map((r, idx) => (
        <React.Fragment key={`r-${r}`}>
          {/* Row anticipation flash */}
          <motion.div
            initial={{ opacity: 0.55 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.14, delay: idx * 0.03, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              left: rect.left,
              top: rect.top + r * cellH,
              width: rect.width,
              height: cellH,
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.5)',
            }}
          />
          {/* Row energy sweep */}
          <motion.div
            initial={{ x: -rect.width * 0.7, opacity: 0.95 }}
            animate={{ x: rect.width, opacity: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.03, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              left: rect.left,
              top: rect.top + r * cellH + cellH * 0.08,
              width: rect.width * 0.7,
              height: cellH * 0.84,
              borderRadius: cellH * 0.42,
              background: 'linear-gradient(90deg, transparent 0%, rgba(250,204,21,0.55) 45%, rgba(255,255,255,0.95) 85%, transparent 100%)',
            }}
          />
        </React.Fragment>
      ))}
      {cols.map((c, idx) => (
        <React.Fragment key={`c-${c}`}>
          {/* Column anticipation flash */}
          <motion.div
            initial={{ opacity: 0.55 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.14, delay: idx * 0.03, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              left: rect.left + c * cellW,
              top: rect.top,
              width: cellW,
              height: rect.height,
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.5)',
            }}
          />
          {/* Column energy sweep */}
          <motion.div
            initial={{ y: -rect.height * 0.7, opacity: 0.95 }}
            animate={{ y: rect.height, opacity: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.03, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              left: rect.left + c * cellW + cellW * 0.08,
              top: rect.top,
              width: cellW * 0.84,
              height: rect.height * 0.7,
              borderRadius: cellW * 0.42,
              background: 'linear-gradient(180deg, transparent 0%, rgba(56,189,248,0.55) 45%, rgba(255,255,255,0.95) 85%, transparent 100%)',
            }}
          />
        </React.Fragment>
      ))}
    </div>
  );
};

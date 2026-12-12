/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Leaf, Heart, Sun, Wind, Moon, Flame, Zap } from 'lucide-react';
import { usePlayerStore, BlockSkin } from '../store/usePlayerStore';
import { bombMovesLeft } from '../game/surges';

/** Temple Surge cells and power pieces (colour strings starting with "sp:") */
const SpecialCell: React.FC<{ kind: string }> = ({ kind }) => {
  const bombLeft = bombMovesLeft(kind);
  const base = 'w-full h-full rounded-[6px] flex items-center justify-center relative overflow-hidden font-black select-none';
  if (bombLeft !== null) {
    const urgent = bombLeft <= 3;
    return (
      <div
        className={cn(base, urgent && 'animate-pulse')}
        style={{
          background: 'radial-gradient(circle at 35% 30%, #4B5563 0%, #111827 70%)',
          border: `2px solid ${urgent ? '#EF4444' : '#F59E0B'}`,
          boxShadow: `0 0 12px ${urgent ? '#EF4444aa' : '#F59E0B88'}, inset 0 2px 3px rgba(255,255,255,0.25)`,
        }}
      >
        <span className="absolute text-[clamp(7px,2.4vw,12px)] top-[6%] left-[8%] leading-none">💣</span>
        <span className="text-white text-[clamp(11px,4.4vw,22px)] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{bombLeft}</span>
      </div>
    );
  }
  const looks: Record<string, { bg: string; border: string; icon: string }> = {
    'sp:gold': { bg: 'linear-gradient(150deg, #FEF9C3 0%, #FACC15 40%, #B45309 110%)', border: '#FEF08A', icon: '🪙' },
    'sp:chest': { bg: 'linear-gradient(150deg, #FDE68A 0%, #D97706 45%, #78350F 110%)', border: '#FCD34D', icon: '🎁' },
    'sp:stone': { bg: 'linear-gradient(150deg, #9CA3AF 0%, #4B5563 55%, #1F2937 110%)', border: '#6B7280', icon: '' },
    'sp:bombpiece': { bg: 'radial-gradient(circle at 35% 30%, #FDBA74 0%, #EA580C 55%, #7C2D12 110%)', border: '#FED7AA', icon: '💣' },
    'sp:rainbow': { bg: 'conic-gradient(from 0deg, #F87171, #FBBF24, #34D399, #60A5FA, #A78BFA, #F472B6, #F87171)', border: '#FFFFFF', icon: '🌈' },
  };
  const look = looks[kind] ?? looks['sp:stone'];
  return (
    <div
      className={base}
      style={{
        background: look.bg,
        border: `1.5px solid ${look.border}`,
        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -3px 5px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.5)',
      }}
    >
      {kind === 'sp:stone' ? (
        <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-40" preserveAspectRatio="none">
          <path d="M8 6 L18 18 L14 28 M18 18 L30 14 M24 30 L30 22" stroke="#111827" strokeWidth="2" fill="none" />
        </svg>
      ) : (
        <span className="text-[clamp(11px,4.4vw,22px)] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{look.icon}</span>
      )}
    </div>
  );
};

// Local utility for tailwind class merging
function cn(...classes: any[]) {
  return classes.filter(Boolean).filter(c => typeof c === 'string').join(' ');
}


interface CellProps {
  color: string | null;
  isGhost?: boolean;
  isInvalid?: boolean;
  clearPreviewColor?: string;
  skinOverride?: BlockSkin; // allow tutorial to use classic always
  isStatic?: boolean;
}

const getIconForColor = (color: string | null) => {
  if (!color) return null;
  const c = color.toUpperCase();
  if (c.includes('FF5252')) return <Heart className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  if (c.includes('69F0AE')) return <Leaf className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  if (c.includes('FFD740')) return <Sun className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  if (c.includes('E040FB')) return <Wind className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  if (c.includes('448AFF')) return <Moon className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  if (c.includes('FFAB40')) return <Flame className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  if (c.includes('40C4FF')) return <Zap className="w-1/2 h-1/2 text-white/80" strokeWidth={3} />;
  return null;
};

/** Aztec Bevel Standard — multi-facet 3D gem/bevel tile with gold trim */
const AztecBevelCell: React.FC<{ color: string; isGoldPlated?: boolean }> = ({ color, isGoldPlated = false }) => (
  <div
    className="w-full h-full rounded-[6px] flex items-center justify-center relative overflow-hidden"
    style={{
      background: isGoldPlated
        ? `linear-gradient(150deg, #FEF9C3 0%, #FACC15 35%, ${color} 72%, #92400E 115%)`
        : `linear-gradient(155deg, ${color}FF 0%, ${color}DD 52%, #19082E 130%)`,
      border: isGoldPlated ? '2px solid #FEF08A' : '1.5px solid rgba(245, 196, 67, 0.85)',
      boxShadow: [
        'inset 0 2px 3px rgba(255,255,255,0.65)',
        'inset 0 -4px 6px rgba(0,0,0,0.55)',
        `0 2px 8px ${color}66`,
      ].join(', '),
    }}
  >
    {/* Top specular facet & beveled 3D polygon highlight */}
    <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
      <polygon points="2,2 38,2 32,9 8,9" fill="rgba(255,255,255,0.45)" />
      <polygon points="2,2 8,9 8,31 2,38" fill="rgba(255,255,255,0.18)" />
      <polygon points="38,2 38,38 32,31 32,9" fill="rgba(0,0,0,0.20)" />
      <polygon points="2,38 8,31 32,31 38,38" fill="rgba(0,0,0,0.36)" />
      <rect x="8" y="9" width="24" height="22" rx="3" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
    </svg>
    <div className="relative z-10 w-[44%] h-[44%] flex items-center justify-center opacity-45">
      {getIconForColor(color)}
    </div>
  </div>
);

/** Classic skin — premium 3D look optimised for dark backgrounds */
const ClassicCell: React.FC<{ color: string }> = ({ color }) => (
  <motion.div
    initial={{ scale: 0.75, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ duration: 0.12, ease: [0.34, 1.56, 0.64, 1] }}
    className="w-full h-full rounded-[6px] flex items-center justify-center relative overflow-hidden"
    style={{
      backgroundColor: color,
      boxShadow: [
        `inset 3px 3px 6px rgba(255,255,255,0.45)`,
        `inset -3px -3px 6px rgba(0,0,0,0.55)`,
        `0 0 10px ${color}88`,
        `0 0 22px ${color}44`,
        `0 4px 14px rgba(0,0,0,0.55)`,
      ].join(', '),
      border: `1px solid ${color}cc`,
    }}
  >
    {/* top-left highlight bevel */}
    <div className="absolute inset-0 rounded-[6px] pointer-events-none"
      style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, transparent 50%)' }} />
    {/* inner icon */}
    <div className="relative z-10 w-[55%] h-[55%] flex items-center justify-center opacity-60 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
      {getIconForColor(color)}
    </div>
    {/* Shine spot */}
    <div className="absolute top-[10%] left-[10%] w-[28%] h-[28%] bg-white/40 rounded-full blur-[3px]" />
  </motion.div>
);

/** Neon skin — dark fill with glowing neon border */
const NeonCell: React.FC<{ color: string }> = ({ color }) => (
  <motion.div
    initial={{ scale: 0.85, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ duration: 0.1, ease: 'easeOut' }}
    className="w-full h-full rounded-md sm:rounded-lg flex items-center justify-center relative overflow-hidden"
    style={{
      backgroundColor: `${color}22`,
      border: `2px solid ${color}`,
      boxShadow: `0 0 8px ${color}99, 0 0 20px ${color}44, inset 0 0 8px ${color}33`,
    }}
  >
    {/* Neon scan line */}
    <div
      className="absolute inset-0 opacity-20"
      style={{
        background: `linear-gradient(transparent 45%, ${color}88 50%, transparent 55%)`,
        animation: 'shimmer 3s linear infinite',
      }}
    />
    <div className="opacity-60 absolute inset-0 flex items-center justify-center">{getIconForColor(color)}</div>
  </motion.div>
);

/** Crystal skin — frosted glass with high-end refraction refraction */
const CrystalCell: React.FC<{ color: string }> = ({ color }) => (
  <motion.div
    initial={{ scale: 0.85, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ duration: 0.1, ease: 'easeOut' }}
    className="w-full h-full rounded-md sm:rounded-lg relative overflow-hidden ring-1 ring-white/30"
    style={{
      background: `linear-gradient(135deg, ${color}66 0%, ${color}33 50%, ${color}77 100%)`,
      backdropFilter: 'blur(8px)',
      boxShadow: `inset 0 1px 2px rgba(255,255,255,0.6), 0 4px 15px ${color}55`,
    }}
  >
    <div className="absolute inset-0 opacity-40 animate-shine-sweep bg-gradient-to-r from-transparent via-white to-transparent w-full h-full -skew-x-12" />
    <div className="absolute inset-0 flex items-center justify-center opacity-40 mix-blend-overlay scale-110">
      {getIconForColor(color)}
    </div>
    <div className="absolute inset-2 border border-white/20 rounded-sm sm:rounded-md pointer-events-none" />
  </motion.div>
);

/** Matrix skin — digital rain glitch effect */
const MatrixCell: React.FC<{ color: string }> = ({ color }) => (
  <motion.div
    initial={{ scale: 0.85, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ duration: 0.1, ease: 'easeOut' }}
    className="w-full h-full rounded-md sm:rounded-lg flex items-center justify-center relative bg-black overflow-hidden border-2"
    style={{ borderColor: `${color}88` }}
  >
    <div 
      className="absolute inset-0 opacity-40 animate-matrix"
      style={{ 
        backgroundImage: `linear-gradient(0deg, transparent 0%, ${color} 50%, transparent 100%)`,
        backgroundSize: '100% 400%',
        fontFamily: 'monospace',
        fontSize: '8px',
        color: color,
        display: 'flex',
        flexWrap: 'wrap',
        lineHeight: '6px',
        justifyContent: 'center',
        padding: '2px'
      }}
    >
      01101110 1010110 01101110 1010110
    </div>
    <div className="relative z-10 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] filter brightness-125">
      {getIconForColor(color)}
    </div>
    <div className="absolute inset-0 shadow-[inset_0_0_15px_rgba(0,0,0,0.8)]" />
  </motion.div>
);

/** Liquid Gold / Chrome — flowing metallic finish */
const GoldCell: React.FC<{ color: string }> = ({ color }) => (
  <motion.div
    initial={{ scale: 0.85, opacity: 0 }}
    animate={{ scale: 1, rotate: 0 }}
    transition={{ duration: 0.1, ease: 'easeOut' }}
    className="w-full h-full rounded-md sm:rounded-lg flex items-center justify-center relative overflow-hidden"
    style={{
      background: `linear-gradient(135deg, #1e293b 0%, ${color} 40%, #ffffff 50%, ${color} 60%, #0f172a 100%)`,
      backgroundSize: '300% 300%',
      border: '1.5px solid rgba(255,255,255,0.4)',
      boxShadow: `0 6px 20px ${color}66, inset 0 2px 5px rgba(255,255,255,0.8)`
    }}
  >
    <div className="absolute inset-0 animate-glow-flow opacity-60 bg-gradient-to-tr from-transparent via-white/50 to-transparent" />
    <div className="relative z-10 drop-shadow-lg scale-90 filter brightness-90 contrast-125">
      {getIconForColor(color)}
    </div>
    <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
  </motion.div>
);

export const Cell: React.FC<CellProps> = React.memo(({ color, isGhost, isInvalid, clearPreviewColor, skinOverride }) => {
  const blockSkin = usePlayerStore((s) => s.blockSkin);
  const skin = skinOverride ?? blockSkin;

  return (
    <div
      className={cn(
        'w-full h-full relative overflow-hidden',
      )}
      style={{
        borderRadius: '7px',
        ...((!color && !isGhost) ? {
          background: 'linear-gradient(180deg, rgba(31, 15, 56, 0.88) 0%, rgba(21, 9, 40, 0.94) 100%)',
          boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.72), inset 0 0 0 1px rgba(245,196,67,0.07)',
        } : {}),
        ...(isInvalid ? { background: 'rgba(239,68,68,0.18)' } : {}),
      }}
    >
      {/* Subtle recessed center dot on empty slots for effortless grid alignment */}
      {!color && !isGhost && (
        <div className="w-1.5 h-1.5 rounded-full bg-amber-300/10 pointer-events-none" />
      )}
      {/* Filled cell — render skin */}
      {color && !isGhost && color.startsWith('sp:') && <SpecialCell kind={color} />}
      {color && !isGhost && !color.startsWith('sp:') && (
        skin === 'aztec_bevel' ? <AztecBevelCell color={color} /> :
        skin === 'gold_aztec' ? <AztecBevelCell color={color} isGoldPlated /> :
        skin === 'neon' ? <NeonCell color={color} /> :
        skin === 'crystal' ? <CrystalCell color={color} /> :
        skin === 'matrix' ? <MatrixCell color={color} /> :
        skin === 'gold' ? <GoldCell color={color} /> :
        <ClassicCell color={color} />
      )}

      {/* Ghost placement preview */}
      {isGhost && (
        <div
          style={{
            position: 'absolute', inset: 0, borderRadius: '6px',
            border: `2px solid ${isInvalid ? 'rgba(239,68,68,0.8)' : (color || 'rgba(255,255,255,0.75)')}`,
            background: isInvalid ? 'rgba(239,68,68,0.18)' : `${color || '#ffffff'}55`,
            boxShadow: !isInvalid && color ? `inset 0 0 10px ${color}aa` : undefined,
          }}
        />
      )}

      {/* Pre-drop line-clear glow highlight (Block Blast style) */}
      {clearPreviewColor && (
        <div
          className="pointer-events-none"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '6px',
            border: `2px solid ${clearPreviewColor}`,
            background: `${clearPreviewColor}44`,
            boxShadow: `inset 0 0 14px ${clearPreviewColor}, 0 0 10px ${clearPreviewColor}aa`,
          }}
        />
      )}
    </div>
  );
});

import React from 'react';
import { motion } from 'motion/react';

/* ============================================================================
 * 1. COMBO WORD ART BANNERS (5 Styles: GOOD!, GREAT!, AMAZING!, UNBELIEVABLE!, COMBO xN)
 * ============================================================================ */
export const ComboWordArtBanner: React.FC<{ text: string }> = ({ text }) => {
  const upper = text.toUpperCase();
  const palette = upper.includes('UNBELIEVABLE')
    ? { grad: 'from-fuchsia-400 via-purple-500 to-indigo-700', border: '#FDE047', shadow: '#4C1D95' }
    : upper.includes('AMAZING')
    ? { grad: 'from-emerald-300 via-teal-500 to-cyan-700', border: '#FEF08A', shadow: '#064E3B' }
    : upper.includes('GREAT')
    ? { grad: 'from-amber-300 via-orange-500 to-red-600', border: '#FEF08A', shadow: '#7C2D12' }
    : upper.includes('COMBO')
    ? { grad: 'from-sky-300 via-blue-500 to-indigo-700', border: '#FDE047', shadow: '#1E3A8A' }
    : { grad: 'from-yellow-300 via-amber-400 to-orange-500', border: '#FFFFFF', shadow: '#78350F' };

  return (
    <div
      className={`relative inline-flex items-center justify-center px-7 py-3 rounded-2xl border-2 bg-gradient-to-b ${palette.grad} shadow-[0_0_32px_rgba(250,204,21,0.75)]`}
      style={{ borderColor: palette.border }}
    >
      <span
        className="font-black italic text-2xl sm:text-4xl tracking-tight text-white uppercase"
        style={{
          textShadow: `0 3px 0 ${palette.shadow}, 0 6px 16px rgba(0,0,0,0.65)`,
        }}
      >
        {text}
      </span>
    </div>
  );
};

/* ============================================================================
 * 2. MAGIC SUNBURST RAYS & SWEEP BEAM VFX
 * ============================================================================ */
export const MagicSunburstRays: React.FC<{ size?: number; color?: string }> = ({
  size = 240,
  color = 'rgba(250, 204, 21, 0.24)',
}) => (
  <motion.div
    animate={{ rotate: 360 }}
    transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
    className="pointer-events-none select-none flex items-center justify-center"
    style={{ width: size, height: size }}
  >
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {Array.from({ length: 12 }).map((_, i) => (
        <polygon
          key={i}
          points="100,100 90,4 110,4"
          fill={color}
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}
    </svg>
  </motion.div>
);

export const SpinWheelPointer: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <polygon points="18,32 7,8 29,8" fill="#EF4444" stroke="#FACC15" strokeWidth="2.5" strokeLinejoin="round" />
    <circle cx="18" cy="11" r="4" fill="#FEF08A" />
  </svg>
);

/* ============================================================================
 * 3. SEAMLESS TEMPLE / COSMIC & CARD PATTERN BACKGROUNDS (2)
 * ============================================================================ */
export const TemplePatternBg: React.FC = () => (
  <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.06]" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="templeGridPat" width="64" height="64" patternUnits="userSpaceOnUse">
        <rect x="6" y="6" width="22" height="22" rx="4" fill="none" stroke="#FACC15" strokeWidth="1.5" />
        <rect x="36" y="36" width="22" height="22" rx="4" fill="none" stroke="#FACC15" strokeWidth="1.5" />
        <polygon points="47,10 55,18 47,26 39,18" fill="none" stroke="#C084FC" strokeWidth="1.4" />
        <circle cx="17" cy="47" r="6" fill="none" stroke="#C084FC" strokeWidth="1.4" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#templeGridPat)" />
  </svg>
);

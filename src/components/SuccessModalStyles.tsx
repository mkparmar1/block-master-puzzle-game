import React from 'react';
import { motion } from 'motion/react';
import { MagicSunburstRays } from '../assets/GameVfxPack';

export type SuccessModalVariant = 'victory' | 'rank' | 'newbest' | 'chest';

interface SuccessModalHeaderProps {
  variant: SuccessModalVariant;
  title: string;
  subtitle?: string;
}

const VARIANT_CONFIG: Record<
  SuccessModalVariant,
  {
    image: string;
    ribbonTop: string;
    ribbonBot: string;
    ribbonStroke: string;
    glow: string;
    rayColor: string;
    ringBorder: string;
  }
> = {
  victory: {
    image: '/assets/game/trophy.jpg',
    ribbonTop: '#FDE047',
    ribbonBot: '#EA580C',
    ribbonStroke: '#7C2D12',
    glow: 'rgba(245, 158, 11, 0.55)',
    rayColor: 'rgba(250, 204, 21, 0.28)',
    ringBorder: '#FACC15',
  },
  rank: {
    image: '/assets/game/crown.jpg',
    ribbonTop: '#C084FC',
    ribbonBot: '#6D28D9',
    ribbonStroke: '#3B0764',
    glow: 'rgba(168, 85, 247, 0.55)',
    rayColor: 'rgba(192, 132, 252, 0.28)',
    ringBorder: '#E879F9',
  },
  newbest: {
    image: '/assets/game/crown.jpg',
    ribbonTop: '#34D399',
    ribbonBot: '#059669',
    ribbonStroke: '#064E3B',
    glow: 'rgba(16, 185, 129, 0.55)',
    rayColor: 'rgba(52, 211, 153, 0.28)',
    ringBorder: '#6EE7B7',
  },
  chest: {
    image: '/assets/game/chest.jpg',
    ribbonTop: '#FB7185',
    ribbonBot: '#BE123C',
    ribbonStroke: '#4C0519',
    glow: 'rgba(244, 63, 94, 0.55)',
    rayColor: 'rgba(251, 113, 133, 0.26)',
    ringBorder: '#FDA4AF',
  },
};

/**
 * Multi-style Success Modal Hero Header:
 * Combines rotating MagicSunburstRays, 3D generated emblem image,
 * floating sparkle stars, and an ornate 3D Ribbon Banner with integrated title text.
 */
export const SuccessModalHeader: React.FC<SuccessModalHeaderProps> = ({
  variant,
  title,
  subtitle,
}) => {
  const cfg = VARIANT_CONFIG[variant];

  return (
    <div className="relative flex flex-col items-center pt-2 pb-3 select-none">
      {/* Rotating Sunburst Rays */}
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 pointer-events-none">
        <MagicSunburstRays size={250} color={cfg.rayColor} />
      </div>

      {/* 3D Emblem Circle with Floating Sparkles */}
      <motion.div
        animate={{ y: [0, -4, 0], scale: [1, 1.05, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 w-22 h-22 rounded-full p-1 mb-2"
        style={{
          border: `3px solid ${cfg.ringBorder}`,
          boxShadow: `0 0 28px ${cfg.glow}, inset 0 2px 6px rgba(255,255,255,0.4)`,
          background: 'rgba(15, 7, 30, 0.9)',
        }}
      >
        <img
          src={cfg.image}
          alt={title}
          className="w-full h-full rounded-full object-cover"
        />
      </motion.div>

      {/* Ornate 3D Curved Ribbon Banner with Integrated Title Text */}
      <div className="relative z-20 -mt-3 w-full max-w-[260px]">
        <svg viewBox="0 0 300 68" className="w-full h-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]">
          <defs>
            <linearGradient id={`rib-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cfg.ribbonTop} />
              <stop offset="100%" stopColor={cfg.ribbonBot} />
            </linearGradient>
          </defs>
          {/* Left & Right Ribbon Tails */}
          <polygon points="10,20 42,20 42,56 10,56 22,38" fill={cfg.ribbonStroke} />
          <polygon points="290,20 258,20 258,56 290,56 278,38" fill={cfg.ribbonStroke} />
          {/* Main Curved Ribbon Body */}
          <path
            d="M32 14 Q150 4 268 14 L262 50 Q150 42 38 50 Z"
            fill={`url(#rib-${variant})`}
            stroke={cfg.ringBorder}
            strokeWidth="2.5"
          />
          <text
            x="150"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="21"
            fontWeight="900"
            fontStyle="italic"
            style={{
              textShadow: `0 2px 0 ${cfg.ribbonStroke}`,
              letterSpacing: '0.04em',
            }}
          >
            {title}
          </text>
        </svg>
      </div>

      {subtitle && (
        <p className="relative z-10 text-[11px] font-black uppercase tracking-[0.2em] text-amber-200/90 mt-0.5">
          {subtitle}
        </p>
      )}
    </div>
  );
};

import React from 'react';
import { motion } from 'motion/react';

interface VectorProps {
  size?: number;
  className?: string;
}

/** 3D Gleaming Gold Trophy Vector */
export const TrophyVector: React.FC<VectorProps> = ({ size = 48, className }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className}>
    <defs>
      <linearGradient id="tvGold" x1="16" y1="8" x2="48" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="45%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <path d="M18 12H46V27C46 35 39.8 41 32 41C24.2 41 18 35 18 27V12Z" fill="url(#tvGold)" stroke="#78350F" strokeWidth="2.5" />
    <path d="M18 16H10C10 25 14 29 18 29" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M46 16H54C54 25 50 29 46 29" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
    <rect x="28" y="41" width="8" height="8" fill="#D97706" stroke="#78350F" strokeWidth="2" />
    <rect x="20" y="49" width="24" height="7" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
    <path d="M32 18L34.4 23L40 23.8L36 27.6L37 33L32 30.4L27 33L28 27.6L24 23.8L29.6 23L32 18Z" fill="#FFFBEB" opacity="0.9" />
  </svg>
);

/** 3D Royal Jewel Crown Vector */
export const CrownVector: React.FC<VectorProps> = ({ size = 48, className }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className}>
    <defs>
      <linearGradient id="cvGold" x1="10" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>
    </defs>
    <path d="M9 44L13 20L24.5 30L32 13L39.5 30L51 20L55 44H9Z" fill="url(#cvGold)" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x="11" y="44" width="42" height="8" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="2.2" />
    <circle cx="32" cy="13" r="3.5" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.5" />
    <circle cx="13" cy="20" r="3" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.5" />
    <circle cx="51" cy="20" r="3" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.5" />
    <circle cx="32" cy="34" r="3.5" fill="#10B981" stroke="#064E3B" strokeWidth="1.5" />
  </svg>
);

/** 3D Star Coin Vector */
export const StarCoinVector: React.FC<VectorProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="13.5" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
    <circle cx="16" cy="15" r="10.2" fill="#FDE047" />
    <path d="M16 9L17.8 13L22 13.5L18.9 16.4L19.7 20.6L16 18.5L12.3 20.6L13.1 16.4L10 13.5L14.2 13L16 9Z" fill="#FFFBEB" />
  </svg>
);

/** Tiered Rank Shield Vector (replaces OS emojis on Home & Settings) */
export const RankShieldVector: React.FC<VectorProps & { level?: number }> = ({
  size = 36,
  level = 1,
  className,
}) => {
  const palette =
    level >= 10
      ? { top: '#FDE047', bot: '#B45309', gem: '#EF4444' }
      : level >= 6
      ? { top: '#C084FC', bot: '#6D28D9', gem: '#FACC15' }
      : level >= 3
      ? { top: '#38BDF8', bot: '#1D4ED8', gem: '#6EE7B7' }
      : { top: '#34D399', bot: '#047857', gem: '#FEF08A' };
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className}>
      <path
        d="M20 3L34 8.5V19C34 27.5 27.8 33.8 20 37C12.2 33.8 6 27.5 6 19V8.5L20 3Z"
        fill={palette.bot}
        stroke="#FACC15"
        strokeWidth="2.2"
      />
      <path
        d="M20 6L31 10.5V19C31 25.5 26.2 30.5 20 33.2C13.8 30.5 9 25.5 9 19V10.5L20 6Z"
        fill={palette.top}
        opacity="0.35"
      />
      <path
        d="M20 11L22.6 16.4L28.5 17.2L24.2 21.3L25.2 27.2L20 24.4L14.8 27.2L15.8 21.3L11.5 17.2L17.4 16.4L20 11Z"
        fill={palette.gem}
        stroke="#78350F"
        strokeWidth="1.2"
      />
    </svg>
  );
};

/** 3D HUD Home, Gear, Calendar, Gift, Shop, Map, Lock Vectors */
export const HomeVector: React.FC<VectorProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M5 15L16 5L27 15V26C27 27.1 26.1 28 25 28H7C5.9 28 5 27.1 5 26V15Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
    <path d="M3 16L16 4L29 16" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="13" y="18" width="6" height="10" rx="1.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
  </svg>
);

export const GearVector: React.FC<VectorProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <circle cx="16" cy="16" r="9.5" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
    <path d="M16 3.5V7.5M16 24.5V28.5M3.5 16H7.5M24.5 16H28.5M7.2 7.2L10 10M22 22L24.8 24.8M24.8 7.2L22 10M10 22L7.2 24.8" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="16" cy="16" r="4.2" fill="#1E1B4B" stroke="#FFFFFF" strokeWidth="1.5" />
  </svg>
);

export const CalendarVector: React.FC<VectorProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="5" y="7" width="22" height="20" rx="4" fill="#FFFBEB" stroke="#92400E" strokeWidth="2" />
    <rect x="5" y="7" width="22" height="6" rx="3" fill="#EF4444" />
    <path d="M16 15L17.6 18.2L21 18.7L18.5 21.1L19.1 24.5L16 22.9L12.9 24.5L13.5 21.1L11 18.7L14.4 18.2L16 15Z" fill="#F59E0B" />
  </svg>
);

export const GiftVector: React.FC<VectorProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="6" y="13" width="20" height="14" rx="3" fill="#F43F5E" stroke="#881337" strokeWidth="2" />
    <rect x="4.5" y="10" width="23" height="5" rx="2" fill="#FB7185" stroke="#881337" strokeWidth="1.8" />
    <rect x="14" y="10" width="4" height="17" fill="#FACC15" />
    <circle cx="13" cy="7.5" r="2.5" stroke="#FACC15" strokeWidth="2" />
    <circle cx="19" cy="7.5" r="2.5" stroke="#FACC15" strokeWidth="2" />
  </svg>
);

export const ShopVector: React.FC<VectorProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="5" y="13" width="22" height="14" rx="2.5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.8" />
    <path d="M4 13L7 6H25L28 13H4Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="10" y="6" width="4" height="7" fill="#FFFFFF" />
    <rect x="18" y="6" width="4" height="7" fill="#FFFFFF" />
  </svg>
);

/** Bold Outlined Game Word Art Banner (GOOD! / GREAT! / AMAZING! / UNBELIEVABLE!) */
export const ComboWordArt: React.FC<{ text: string }> = ({ text }) => (
  <div className="relative inline-flex items-center justify-center px-6 py-2.5 rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-400 via-orange-500 to-red-600 shadow-[0_0_28px_rgba(245,158,11,0.75)]">
    <span
      className="font-black italic text-2xl sm:text-4xl tracking-tight text-white uppercase"
      style={{
        textShadow: '0 3px 0 #7C2D12, 0 6px 14px rgba(0,0,0,0.6)',
      }}
    >
      {text}
    </span>
  </div>
);

/** Rotating Magic Sunburst Rays behind Victory / Rank Up Modals */
export const MagicSunburstRays: React.FC<{ size?: number; color?: string }> = ({
  size = 240,
  color = 'rgba(250, 204, 21, 0.22)',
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

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/**
 * Vector art for Temple Surge cells and power pieces. Each tile fills its cell, so it scales
 * with the board, the tray and the drag preview. Gradient ids are prefixed per tile kind;
 * identical definitions repeated across cells render the same, so duplicates are harmless.
 */

const Frame: React.FC<{ children: React.ReactNode; bg: [string, string, string]; border: string; glow?: string }> = ({
  children, bg, border, glow,
}) => (
  <svg viewBox="0 0 40 40" className="w-full h-full block" preserveAspectRatio="none">
    <defs>
      <linearGradient id={`st-bg-${bg.join('').replace(/#/g, '')}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={bg[0]} />
        <stop offset="55%" stopColor={bg[1]} />
        <stop offset="100%" stopColor={bg[2]} />
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="38" height="38" rx="6" fill={`url(#st-bg-${bg.join('').replace(/#/g, '')})`} stroke={border} strokeWidth="2" />
    {/* bevel: light top-left, dark bottom-right */}
    <path d="M3 3 H37 L33 7 H7 V33 L3 37 Z" fill="rgba(255,255,255,0.22)" />
    <path d="M37 37 H3 L7 33 H33 V7 L37 3 Z" fill="rgba(0,0,0,0.28)" />
    {glow && <circle cx="20" cy="20" r="13" fill={glow} opacity="0.35" />}
    {children}
  </svg>
);

/** Round black bomb with a lit fuse */
const BombGlyph: React.FC<{ hot?: boolean }> = ({ hot }) => (
  <g>
    <defs>
      <radialGradient id="st-bomb-body" cx="0.35" cy="0.35" r="0.75">
        <stop offset="0%" stopColor={hot ? '#FB923C' : '#6B7280'} />
        <stop offset="45%" stopColor={hot ? '#C2410C' : '#1F2937'} />
        <stop offset="100%" stopColor="#030712" />
      </radialGradient>
    </defs>
    <circle cx="19" cy="23" r="10.5" fill="url(#st-bomb-body)" stroke="#000" strokeWidth="1.4" />
    <ellipse cx="15" cy="19" rx="3.4" ry="2.2" fill="rgba(255,255,255,0.55)" transform="rotate(-35 15 19)" />
    <rect x="22.5" y="9.5" width="6" height="5" rx="1.2" fill="#9CA3AF" stroke="#111827" strokeWidth="1.2" transform="rotate(35 25.5 12)" />
    <path d="M27.5 10 C30 6.5 32.5 6.5 33.5 4.5" stroke="#78350F" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <circle cx="33.8" cy="4.6" r="2.4" fill="#FDE047" />
    <circle cx="33.8" cy="4.6" r="1.2" fill="#FFFFFF" />
  </g>
);

export const TickingBombTile: React.FC<{ movesLeft: number }> = ({ movesLeft }) => {
  const urgent = movesLeft <= 3;
  return (
    <div className={`w-full h-full relative ${urgent ? 'animate-pulse' : ''}`}>
      <Frame bg={urgent ? ['#7F1D1D', '#450A0A', '#1C0606'] : ['#3F3F46', '#1F2937', '#0B0B12']} border={urgent ? '#EF4444' : '#F59E0B'}>
        <BombGlyph hot={urgent} />
      </Frame>
      <span
        className="absolute bottom-[4%] right-[8%] font-black leading-none text-white tabular-nums"
        style={{ fontSize: 'clamp(9px, 3.2vw, 16px)', textShadow: '0 1px 2px #000, 0 0 4px #000' }}
      >
        {movesLeft}
      </span>
    </div>
  );
};

export const BombPieceTile: React.FC = () => (
  <Frame bg={['#FDBA74', '#EA580C', '#7C2D12']} border="#FED7AA" glow="#FEF08A">
    <BombGlyph hot />
  </Frame>
);

/** Gold bar stamped with a star */
export const GoldTile: React.FC = () => (
  <Frame bg={['#FEF9C3', '#FACC15', '#B45309']} border="#FEF08A">
    <defs>
      <linearGradient id="st-gold-bar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="50%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <path d="M9 27 L13 15 H27 L31 27 Z" fill="url(#st-gold-bar)" stroke="#78350F" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M13 15 H27 L25.5 19 H14.5 Z" fill="rgba(255,255,255,0.6)" />
    <path d="M20 19.5 L21.3 22.2 L24.2 22.5 L22 24.4 L22.7 27 L20 25.6 L17.3 27 L18 24.4 L15.8 22.5 L18.7 22.2 Z" fill="#FFFBEB" stroke="#92400E" strokeWidth="0.6" />
    <circle cx="30" cy="11" r="1.4" fill="#FFFFFF" />
    <path d="M30 8 V14 M27 11 H33" stroke="#FFFFFF" strokeWidth="0.8" />
  </Frame>
);

/** Wooden chest with gold bands and lock */
export const ChestTile: React.FC = () => (
  <Frame bg={['#FDE68A', '#D97706', '#78350F']} border="#FCD34D">
    <path d="M8 19 Q8 11 20 11 Q32 11 32 19 Z" fill="#92400E" stroke="#451A03" strokeWidth="1.4" />
    <rect x="8" y="19" width="24" height="12" rx="1.5" fill="#B45309" stroke="#451A03" strokeWidth="1.4" />
    <path d="M8 19 H32" stroke="#FACC15" strokeWidth="2.4" />
    <path d="M13 12.5 V31 M27 12.5 V31" stroke="#FACC15" strokeWidth="2" />
    <rect x="17.5" y="17" width="5" height="6" rx="1" fill="#FDE047" stroke="#78350F" strokeWidth="1" />
    <circle cx="20" cy="19.6" r="0.9" fill="#451A03" />
    <path d="M10.5 14 Q14 12.5 18 12.6" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
  </Frame>
);

/** Purple faceted gem with a question mark */
export const MysteryTile: React.FC = () => (
  <Frame bg={['#E9D5FF', '#9333EA', '#3B0764']} border="#F0ABFC" glow="#F5D0FE">
    <path d="M20 7 L31 15 L27 31 H13 L9 15 Z" fill="#7E22CE" stroke="#3B0764" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M20 7 L31 15 L20 18 L9 15 Z" fill="#C084FC" />
    <path d="M20 18 V31" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
    <text x="20" y="28.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF" stroke="#3B0764" strokeWidth="0.8" fontFamily="system-ui, sans-serif">?</text>
  </Frame>
);

/** Cracked grey stone left by an explosion */
export const StoneTile: React.FC = () => (
  <Frame bg={['#9CA3AF', '#4B5563', '#1F2937']} border="#6B7280">
    <path d="M8 6 L16 17 L12 27 M16 17 L29 13 M23 31 L29 22 L34 24" stroke="#111827" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 7 L16 16" stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
    <circle cx="27" cy="29" r="1.4" fill="#374151" />
    <circle cx="11" cy="32" r="1" fill="#374151" />
  </Frame>
);

/** Prism orb with rainbow rings */
export const RainbowTile: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-full h-full block" preserveAspectRatio="none">
    <defs>
      <linearGradient id="st-rb-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F87171" />
        <stop offset="20%" stopColor="#FBBF24" />
        <stop offset="40%" stopColor="#34D399" />
        <stop offset="60%" stopColor="#60A5FA" />
        <stop offset="80%" stopColor="#A78BFA" />
        <stop offset="100%" stopColor="#F472B6" />
      </linearGradient>
      <radialGradient id="st-rb-orb" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#E0E7FF" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#A5B4FC" stopOpacity="0.6" />
      </radialGradient>
    </defs>
    <rect x="1" y="1" width="38" height="38" rx="6" fill="url(#st-rb-bg)" stroke="#FFFFFF" strokeWidth="2" />
    <path d="M3 3 H37 L33 7 H7 V33 L3 37 Z" fill="rgba(255,255,255,0.25)" />
    <circle cx="20" cy="20" r="9.5" fill="url(#st-rb-orb)" stroke="#FFFFFF" strokeWidth="1.4" />
    <path d="M20 10 V30 M10 20 H30" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
    <circle cx="17" cy="16.5" r="2" fill="#FFFFFF" />
  </svg>
);

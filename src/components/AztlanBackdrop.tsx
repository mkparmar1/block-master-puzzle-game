/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { useThemeStore } from '../store/useThemeStore';
import { TemplePatternBg } from '../assets/GameVfxPack';
import { ThemeAtmosphere } from './ThemeAtmosphere';

interface AztlanBackdropProps {
  children?: React.ReactNode;
  className?: string;
  hideLeaves?: boolean;
}

const LEAF_PALETTES: Record<string, { bg: string; glow1: string; glow2: string; leafDark: string; leafMid: string; leafVein: string }> = {
  emerald_jungle: {
    bg: 'linear-gradient(170deg, #071912 0%, #0D2D20 48%, #071A13 100%)',
    glow1: 'rgba(16, 185, 129, 0.22)',
    glow2: 'rgba(245, 196, 67, 0.14)',
    leafDark: '#0D4A26',
    leafMid: '#157A3D',
    leafVein: '#34D399',
  },
  volcano_caldera: {
    bg: 'linear-gradient(170deg, #16070A 0%, #2C0B10 48%, #150609 100%)',
    glow1: 'rgba(239, 68, 68, 0.22)',
    glow2: 'rgba(245, 158, 11, 0.16)',
    leafDark: '#1E3A1E',
    leafMid: '#2D5A27',
    leafVein: '#65A30D',
  },
  aztlan_classic: {
    bg: 'linear-gradient(170deg, #0C0518 0%, #17092E 48%, #0C0519 100%)',
    glow1: 'rgba(139, 92, 246, 0.20)',
    glow2: 'rgba(245, 196, 67, 0.12)',
    leafDark: '#0A3B1E',
    leafMid: '#135E2F',
    leafVein: '#2A8F4A',
  },
};

const CornerLeafSvg: React.FC<{
  positionClass: string;
  rotation: string;
  leafDark: string;
  leafMid: string;
  leafVein: string;
}> = ({ positionClass, rotation, leafDark, leafMid, leafVein }) => (
  <svg
    viewBox="0 0 180 180"
    className={`pointer-events-none select-none fixed z-[1] w-28 h-28 sm:w-36 sm:h-36 opacity-90 ${positionClass}`}
    style={{ transform: rotation }}
    aria-hidden="true"
  >
    <path
      d="M0,0 C62,8 122,42 152,102 C108,118 58,92 18,46 C8,76 28,128 74,164 C32,162 4,132 0,88 Z"
      fill={leafDark}
    />
    <path
      d="M0,0 C54,12 104,44 134,94 C94,102 52,80 16,38 Z"
      fill={leafMid}
    />
    <path
      d="M4,4 Q72,46 130,90"
      fill="none"
      stroke={leafVein}
      strokeWidth="2.5"
      strokeOpacity="0.45"
      strokeLinecap="round"
    />
    <path
      d="M14,22 Q28,96 66,154"
      fill="none"
      stroke={leafVein}
      strokeWidth="2"
      strokeOpacity="0.35"
      strokeLinecap="round"
    />
  </svg>
);

export type BackdropVariant = 'home' | 'play' | 'adventure';

const BG_IMAGE_MAP: Record<string, string> = {
  aztlan_classic: '/assets/bg/temple-play-bg.jpg',
  emerald_jungle: '/assets/bg/emerald-jungle.jpg',
  forest: '/assets/bg/emerald-jungle.jpg',
  volcano_caldera: '/assets/bg/volcano-lava.jpg',
  inferno: '/assets/bg/volcano-lava.jpg',
  arctic: '/assets/bg/arctic-ice.jpg',
  ocean: '/assets/bg/arctic-ice.jpg',
  liquid_glass: '/assets/bg/arctic-ice.jpg',
  sunset: '/assets/bg/golden-palace.jpg',
  galaxy: '/assets/bg/cyber-neon.jpg',
  cyber_matrix: '/assets/bg/cyber-neon.jpg',
  sakura_zen: '/assets/bg/sakura-zen.jpg',
  desert_gold: '/assets/bg/golden-palace.jpg',
  aurora_night: '/assets/bg/aurora-night.jpg',
  royal_amethyst: '/assets/bg/aztec-temple.jpg',
  storm_thunder: '/assets/bg/cyber-neon.jpg',
  atlantis_coral: '/assets/bg/atlantis-coral.jpg',
};

/** Returns the consistent background artwork URL for the active theme and screen kind */
export function useThemeBackdropSrc(variant: BackdropVariant = 'play'): string {
  const themeId = useThemeStore((s) => s.themeId);
  if (themeId === 'emerald_jungle' || themeId === 'aztlan_classic') {
    if (variant === 'home') return '/assets/bg/temple-home-bright.jpg';
    if (variant === 'adventure') return '/assets/bg/adventure-jungle-bg.jpg';
    return '/assets/bg/temple-play-bg.jpg';
  }
  return BG_IMAGE_MAP[themeId] ?? BG_IMAGE_MAP.emerald_jungle;
}

/** Shared theme-consistent backdrop for all 3D temple-redesigned screens */
export function ThemeBackdrop({
  variant = 'play',
  vignette = 'radial-gradient(circle at 50% 42%, rgba(22,10,38,0.28) 0%, rgba(14,6,26,0.68) 100%)',
  children,
}: {
  variant?: BackdropVariant;
  vignette?: string;
  children: React.ReactNode;
}) {
  const src = useThemeBackdropSrc(variant);
  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1A0E2E' }}>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 select-none"
      />
      <div className="pointer-events-none absolute inset-0 z-0" style={{ background: vignette }} />
      <ThemeAtmosphere />
      <div className="relative z-10 h-full w-full flex flex-col">{children}</div>
    </div>
  );
};

export const AztlanBackdrop: React.FC<AztlanBackdropProps> = ({
  children,
  className = '',
  hideLeaves = false,
}) => {
  const themeId = useThemeStore((s) => s.themeId);
  const palette = LEAF_PALETTES[themeId] ?? LEAF_PALETTES.aztlan_classic;
  const bgImage = useThemeBackdropSrc('play');

  return (
    <div
      className={`aztlan-root relative h-full w-full overflow-hidden text-white ${className}`}
      style={{ background: palette.bg, isolation: 'isolate' }}
    >
      {/* Rich 9:16 Game Environment Artwork + Gentle Contrast Vignette */}
      <img
        src={bgImage}
        alt=""
        aria-hidden="true"
        decoding="async"
        // Own GPU layer: the full-screen artwork is rasterised once instead of on every repaint
        style={{ willChange: 'transform' }}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-85 z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(12,5,24,0.18) 0%, rgba(12,5,24,0.45) 100%)' }}
      />
      <ThemeAtmosphere />

      {/* Subtle Temple Geometric Pattern BG */}
      <TemplePatternBg />

      {/* Cosmic & Gold ambient radial glows (pure gradient, no heavy blur filter) */}
      <div
        className="pointer-events-none fixed -top-24 -left-24 w-80 h-80 rounded-full z-0"
        style={{ background: `radial-gradient(circle, ${palette.glow1} 0%, transparent 70%)` }}
      />
      <div
        className="pointer-events-none fixed -bottom-24 -right-24 w-96 h-96 rounded-full z-0"
        style={{ background: `radial-gradient(circle, ${palette.glow2} 0%, transparent 70%)` }}
      />

      {/* Corner tropical leaves matching Play Store screenshots */}
      {!hideLeaves && (
        <>
          <CornerLeafSvg
            positionClass="-top-4 -left-4"
            rotation="rotate(0deg)"
            leafDark={palette.leafDark}
            leafMid={palette.leafMid}
            leafVein={palette.leafVein}
          />
          <CornerLeafSvg
            positionClass="-top-4 -right-4"
            rotation="scaleX(-1)"
            leafDark={palette.leafDark}
            leafMid={palette.leafMid}
            leafVein={palette.leafVein}
          />
          <CornerLeafSvg
            positionClass="-bottom-4 -left-4"
            rotation="scaleY(-1)"
            leafDark={palette.leafDark}
            leafMid={palette.leafMid}
            leafVein={palette.leafVein}
          />
          <CornerLeafSvg
            positionClass="-bottom-4 -right-4"
            rotation="scale(-1, -1)"
            leafDark={palette.leafDark}
            leafMid={palette.leafMid}
            leafVein={palette.leafVein}
          />
        </>
      )}

      {/* Content */}
      <div className="relative z-10 h-full w-full flex flex-col">
        {children}
      </div>
    </div>
  );
};

interface TempleIconBtnProps {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  variant?: 'gold' | 'red';
  ariaLabel?: string;
}

export const TempleIconBtn: React.FC<TempleIconBtnProps> = ({
  onClick,
  children,
  className = '',
  variant = 'gold',
  ariaLabel,
}) => (
  <motion.button
    whileHover={{ scale: 1.07 }}
    whileTap={{ scale: 0.93 }}
    onClick={onClick}
    aria-label={ariaLabel}
    className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all ${className}`}
    style={
      variant === 'red'
        ? {
            background: 'linear-gradient(180deg, #F05252 0%, #C81E1E 100%)',
            border: '1.5px solid #F5C443',
            boxShadow: '0 4px 14px rgba(220, 38, 38, 0.45), inset 0 1px 1px rgba(255,255,255,0.35)',
          }
        : {
            background: 'rgba(20, 10, 38, 0.9)',
            border: '1.5px solid #E5B842',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45), 0 0 10px rgba(245, 196, 67, 0.14)',
          }
    }
  >
    {children}
  </motion.button>
);

export const WoodBannerHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: React.ReactNode;
}> = ({ title, subtitle, onBack, right }) => (
  <div className="relative flex items-center justify-center mb-4 flex-shrink-0">
    <div className="absolute left-0">
      <TempleIconBtn onClick={onBack} ariaLabel="Back">
        <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] text-amber-300" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </TempleIconBtn>
    </div>
    <div
      className="px-6 py-1.5 rounded-2xl text-center"
      style={{
        background: 'linear-gradient(180deg, #8A5026 0%, #562E14 100%)',
        border: '2px solid #F5C443',
        boxShadow: '0 4px 0 #2D1506, 0 8px 18px rgba(0,0,0,0.5)',
      }}
    >
      <h1
        className="text-lg sm:text-xl font-black tracking-wide uppercase leading-tight"
        style={{ color: '#FDE68A', textShadow: '0 2px 0 #3B1A06' }}
      >
        {title}
      </h1>
      {subtitle && (
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-200/85">
          {subtitle}
        </p>
      )}
    </div>
    {right && <div className="absolute right-0">{right}</div>}
  </div>
);

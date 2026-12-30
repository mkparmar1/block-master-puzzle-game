/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useThemeStore } from '../store/useThemeStore';

type AtmosphereKind = 'jungle' | 'lava' | 'snow' | 'cyber' | 'sunset' | 'sakura' | 'atlantis';

function resolveAtmosphere(themeId: string): AtmosphereKind {
  switch (themeId) {
    case 'volcano_caldera':
    case 'inferno':
      return 'lava';
    case 'arctic':
    case 'ocean':
    case 'liquid_glass':
    case 'aurora_night':
      return 'snow';
    case 'cyber_matrix':
    case 'galaxy':
    case 'royal_amethyst':
    case 'storm_thunder':
      return 'cyber';
    case 'sunset':
    case 'desert_gold':
      return 'sunset';
    case 'sakura_zen':
      return 'sakura';
    case 'atlantis_coral':
      return 'atlantis';
    default:
      return 'jungle';
  }
}

interface ParticleSpec {
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  spin: number;
  depth: 'far' | 'mid' | 'near';
}

const PARTICLES: ParticleSpec[] = [
  { left: 5,  top: 15, size: 12, duration: 8.5,  delay: -1.2, drift: 26,  spin: 180,  depth: 'mid' },
  { left: 11, top: 65, size: 18, duration: 6.2,  delay: -3.5, drift: -32, spin: -240, depth: 'near' },
  { left: 18, top: 30, size: 7,  duration: 10.4, delay: -0.8, drift: 18,  spin: 120,  depth: 'far' },
  { left: 24, top: 80, size: 14, duration: 7.4,  delay: -5.1, drift: -24, spin: 210,  depth: 'mid' },
  { left: 31, top: 42, size: 20, duration: 5.8,  delay: -2.4, drift: 34,  spin: -190, depth: 'near' },
  { left: 37, top: 12, size: 8,  duration: 11.2, delay: -4.1, drift: -16, spin: 140,  depth: 'far' },
  { left: 44, top: 72, size: 13, duration: 8.0,  delay: -6.0, drift: 22,  spin: -220, depth: 'mid' },
  { left: 51, top: 26, size: 19, duration: 6.1,  delay: -1.9, drift: -30, spin: 260,  depth: 'near' },
  { left: 58, top: 86, size: 7,  duration: 10.6, delay: -3.2, drift: 16,  spin: -150, depth: 'far' },
  { left: 64, top: 48, size: 14, duration: 7.6,  delay: -4.8, drift: -26, spin: 200,  depth: 'mid' },
  { left: 71, top: 20, size: 21, duration: 5.6,  delay: -0.5, drift: 36,  spin: -270, depth: 'near' },
  { left: 78, top: 64, size: 8,  duration: 10.9, delay: -2.9, drift: -18, spin: 130,  depth: 'far' },
  { left: 84, top: 36, size: 13, duration: 7.9,  delay: -5.7, drift: 24,  spin: -180, depth: 'mid' },
  { left: 91, top: 74, size: 17, duration: 6.4,  delay: -1.4, drift: -28, spin: 230,  depth: 'near' },
  { left: 15, top: 52, size: 11, duration: 8.8,  delay: -6.4, drift: 20,  spin: 160,  depth: 'mid' },
  { left: 48, top: 58, size: 16, duration: 6.7,  delay: -2.1, drift: -26, spin: -210, depth: 'near' },
  { left: 68, top: 10, size: 10, duration: 9.2,  delay: -3.8, drift: 22,  spin: 190,  depth: 'mid' },
  { left: 88, top: 54, size: 6,  duration: 11.4, delay: -7.1, drift: -14, spin: -120, depth: 'far' },
];

const SnowflakeSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#E0F2FE" strokeWidth="1.8" strokeLinecap="round">
    <line x1="12" y1="2" x2="12" y2="22" />
    <line x1="3.34" y1="7" x2="20.66" y2="17" />
    <line x1="20.66" y1="7" x2="3.34" y2="17" />
    <path d="M9.5 4.5 L12 7 L14.5 4.5" />
    <path d="M9.5 19.5 L12 17 L14.5 19.5" />
  </svg>
);

const LeafSvg: React.FC<{ size: number; fill: string }> = ({ size, fill }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4 20 C6 10, 12 4, 21 3 C20 12, 14 18, 4 20 Z" fill={fill} />
    <path d="M5 19 L18 6" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

/**
 * Rich GPU-only 3D atmospheric effects per theme:
 * - volcano/inferno: rising magma embers, heat haze & fiery bottom glow
 * - arctic/ocean/glass: 3D parallax rotating snowflakes & frost aura
 * - classic/jungle/forest: sunlit canopy god-rays, fluttering leaves & golden fireflies
 * - cyber/galaxy: neon data streaks & twinkling starlight
 * - sunset: warm golden sunbeams & floating bokeh orbs
 */
export const ThemeAtmosphere: React.FC = React.memo(() => {
  const themeId = useThemeStore((s) => s.themeId);
  const kind = resolveAtmosphere(themeId);

  return (
    <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden select-none" aria-hidden="true">
      {/* 1. Theme-specific environmental light wash & 3D rays */}
      {kind === 'lava' && (
        <>
          <div
            className="absolute inset-x-0 bottom-0 h-[45%] animate-pulse"
            style={{
              background: 'radial-gradient(ellipse at 50% 100%, rgba(249,115,22,0.42) 0%, rgba(220,38,38,0.18) 45%, transparent 78%)',
              animationDuration: '3.2s',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(180deg, rgba(20,4,4,0.22) 0%, transparent 40%, rgba(185,28,28,0.16) 100%)',
            }}
          />
        </>
      )}

      {kind === 'snow' && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[35%]"
            style={{
              background: 'radial-gradient(ellipse at 50% 0%, rgba(125,211,252,0.26) 0%, rgba(56,189,248,0.08) 55%, transparent 80%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[25%]"
            style={{
              background: 'linear-gradient(0deg, rgba(224,242,254,0.18) 0%, transparent 100%)',
            }}
          />
        </>
      )}

      {kind === 'jungle' && (
        <div
          className="absolute -top-10 -left-10 w-[130%] h-[70%] opacity-45"
          style={{
            background:
              'linear-gradient(115deg, transparent 15%, rgba(253,224,71,0.16) 24%, transparent 34%, rgba(167,243,208,0.12) 48%, transparent 58%)',
            animation: 'atmos-sway 9s ease-in-out infinite alternate',
          }}
        />
      )}

      {kind === 'cyber' && (
        <div
          className="absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(34,211,238,0.24) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(192,132,252,0.24) 0%, transparent 48%)',
          }}
        />
      )}

      {kind === 'sunset' && (
        <div
          className="absolute inset-x-0 top-0 h-[55%]"
          style={{
            background: 'radial-gradient(ellipse at 50% 10%, rgba(251,146,60,0.3) 0%, rgba(244,63,94,0.12) 45%, transparent 78%)',
          }}
        />
      )}

      {/* 2. Depth-layered 3D particles */}
      {PARTICLES.map((p, idx) => {
        const blurPx = p.depth === 'near' ? 0.6 : p.depth === 'far' ? 0.4 : 0;
        const opacity = p.depth === 'far' ? 0.5 : p.depth === 'mid' ? 0.78 : 0.95;

        if (kind === 'snow') {
          const isCrystal = p.depth !== 'far' && idx % 2 === 0;
          return (
            <span
              key={`snow-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: '-6%',
                width: isCrystal ? p.size : p.size * 0.55,
                height: isCrystal ? p.size : p.size * 0.55,
                opacity,
                filter: blurPx > 0 ? `blur(${blurPx}px) drop-shadow(0 0 6px rgba(224,242,254,0.9))` : 'drop-shadow(0 0 4px rgba(224,242,254,0.8))',
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: `${p.drift}px`,
                ['--atmos-rot' as string]: `${p.spin}deg`,
                animation: `atmos-fall-spin ${p.duration}s linear ${p.delay}s infinite`,
                ...(isCrystal
                  ? {}
                  : {
                      borderRadius: '9999px',
                      background: 'radial-gradient(circle, #FFFFFF 0%, #BAE6FD 70%, transparent 100%)',
                    }),
              }}
            >
              {isCrystal && <SnowflakeSvg size={p.size} />}
            </span>
          );
        }

        if (kind === 'lava') {
          const w = p.depth === 'near' ? 7 : p.depth === 'mid' ? 5 : 3;
          const h = p.depth === 'near' ? 14 : p.depth === 'mid' ? 9 : 4;
          return (
            <span
              key={`lava-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: '104%',
                width: w,
                height: h,
                borderRadius: '9999px',
                background:
                  idx % 3 === 0
                    ? 'linear-gradient(180deg, #FEF08A 0%, #F97316 55%, #DC2626 100%)'
                    : 'linear-gradient(180deg, #FED7AA 0%, #EF4444 70%, #991B1B 100%)',
                boxShadow: '0 0 10px rgba(249,115,22,0.95), 0 0 4px rgba(254,240,138,0.85)',
                opacity,
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: `${p.drift}px`,
                ['--atmos-rot' as string]: `${p.spin * 0.35}deg`,
                animation: `atmos-rise-spin ${p.duration * 0.78}s linear ${p.delay}s infinite`,
              }}
            />
          );
        }

        if (kind === 'cyber') {
          const isStreak = idx % 2 === 0;
          return (
            <span
              key={`cyber-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: isStreak ? '-6%' : `${p.top}%`,
                width: isStreak ? 2.5 : p.size * 0.45,
                height: isStreak ? p.size * 1.4 : p.size * 0.45,
                borderRadius: '9999px',
                background:
                  idx % 3 === 0
                    ? 'linear-gradient(180deg, transparent, #22D3EE)'
                    : 'linear-gradient(180deg, transparent, #C084FC)',
                boxShadow: idx % 3 === 0 ? '0 0 8px #22D3EE' : '0 0 8px #C084FC',
                opacity,
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: '0px',
                ['--atmos-rot' as string]: '0deg',
                animation: isStreak
                  ? `atmos-fall-spin ${p.duration * 0.65}s linear ${p.delay}s infinite`
                  : `atmos-float ${p.duration}s ease-in-out ${p.delay}s infinite`,
              }}
            />
          );
        }

        if (kind === 'sunset') {
          const orb = p.size * 0.85;
          return (
            <span
              key={`sunset-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: orb,
                height: orb,
                borderRadius: '9999px',
                background: 'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(251,146,60,0.4) 60%, transparent 100%)',
                boxShadow: '0 0 10px rgba(251,191,36,0.55)',
                opacity: opacity * 0.85,
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: `${p.drift}px`,
                animation: `atmos-float ${p.duration}s ease-in-out ${p.delay}s infinite`,
              }}
            />
          );
        }

        if (kind === 'sakura') {
          return (
            <span
              key={`sakura-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: '-6%',
                width: p.size * 0.85,
                height: p.size * 0.55,
                borderRadius: '70% 30% 70% 30%',
                background: idx % 2 === 0
                  ? 'linear-gradient(135deg, #FBCFE8 0%, #F472B6 100%)'
                  : 'linear-gradient(135deg, #FCE7F3 0%, #FB7185 100%)',
                boxShadow: '0 0 6px rgba(244,114,182,0.75)',
                opacity,
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: `${p.drift * 1.4}px`,
                ['--atmos-rot' as string]: `${p.spin}deg`,
                animation: `atmos-fall-spin ${p.duration * 1.05}s linear ${p.delay}s infinite`,
              }}
            />
          );
        }

        if (kind === 'atlantis') {
          const bSize = Math.max(6, p.size * 0.72);
          return (
            <span
              key={`bubble-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: '104%',
                width: bSize,
                height: bSize,
                borderRadius: '9999px',
                border: '1.5px solid rgba(165,243,252,0.85)',
                background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65) 0%, rgba(45,212,191,0.18) 65%, transparent 100%)',
                boxShadow: '0 0 8px rgba(45,212,191,0.55)',
                opacity,
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: `${p.drift * 0.8}px`,
                ['--atmos-rot' as string]: '0deg',
                animation: `atmos-rise-spin ${p.duration * 0.9}s linear ${p.delay}s infinite`,
              }}
            />
          );
        }

        // Default: Jungle / Classic — fluttering tropical leaves + glowing golden fireflies
        const isLeaf = idx % 5 === 0;
        if (isLeaf) {
          return (
            <span
              key={`leaf-${idx}`}
              style={{
                position: 'absolute',
                left: `${p.left}%`,
                top: '-6%',
                width: p.size + 4,
                height: p.size + 4,
                opacity: 0.72,
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.35))',
                willChange: 'transform, opacity',
                ['--atmos-dx' as string]: `${p.drift * 1.4}px`,
                ['--atmos-rot' as string]: `${p.spin}deg`,
                animation: `atmos-fall-spin ${p.duration * 1.15}s linear ${p.delay}s infinite`,
              }}
            >
              <LeafSvg size={p.size + 4} fill={idx % 10 === 0 ? '#4ADE80' : '#22C55E'} />
            </span>
          );
        }

        const fireflySize = Math.max(4, p.size * 0.42);
        return (
          <span
            key={`firefly-${idx}`}
            style={{
              position: 'absolute',
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: fireflySize,
              height: fireflySize,
              borderRadius: '9999px',
              background:
                idx % 2 === 0
                  ? 'radial-gradient(circle, #FEF9C3 0%, #FACC15 65%, transparent 100%)'
                  : 'radial-gradient(circle, #D1FAE5 0%, #34D399 65%, transparent 100%)',
              boxShadow:
                idx % 2 === 0
                  ? '0 0 10px rgba(250,204,21,0.9)'
                  : '0 0 10px rgba(52,211,153,0.85)',
              opacity,
              willChange: 'transform, opacity',
              ['--atmos-dx' as string]: `${p.drift}px`,
              animation: `atmos-float ${p.duration}s ease-in-out ${p.delay}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
});

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Leaf, Heart, Sun, Wind, Moon, Flame, Zap } from 'lucide-react';
import { BlockSkin } from '../store/usePlayerStore';
import { bombMovesLeft } from '../game/surges';
import { ArtName, BLOCK_ART_BY_COLOR, CUBE3D_ART_BY_COLOR, GameArt, artUrl } from '../lib/gameArt';

const SPECIAL_ART: Record<string, ArtName> = {
  'sp:gold': 'tile_gold',
  'sp:chest': 'tile_chest',
  'sp:mystery': 'tile_mystery',
  'sp:stone': 'tile_stone',
  'sp:bombpiece': 'tile_bomb_piece',
  'sp:rainbow': 'tile_rainbow',
};
import { BombPieceTile, ChestTile, GoldTile, MysteryTile, RainbowTile, StoneTile, TickingBombTile } from './SpecialTiles';

/** Temple Surge cells and power pieces (colour strings starting with "sp:"), drawn as vector tiles */
const SpecialCell: React.FC<{ kind: string }> = ({ kind }) => {
  const bombLeft = bombMovesLeft(kind);
  const tile =
    bombLeft !== null ? (
      artUrl('tile_bomb') ? (
        <div className={`w-full h-full relative ${bombLeft <= 3 ? 'animate-pulse' : ''}`}>
          <GameArt name="tile_bomb" fallback={null} className="w-full h-full object-cover rounded-[6px]" />
          <span
            className="absolute bottom-[4%] right-[8%] font-black leading-none text-white tabular-nums"
            style={{ fontSize: 'clamp(9px, 3.2vw, 16px)', textShadow: '0 1px 2px #000, 0 0 4px #000' }}
          >
            {bombLeft}
          </span>
        </div>
      ) : <TickingBombTile movesLeft={bombLeft} />
    ) :
    SPECIAL_ART[kind] && artUrl(SPECIAL_ART[kind]) ? (
      <GameArt name={SPECIAL_ART[kind]} fallback={null} className="w-full h-full object-cover rounded-[6px]" />
    ) :
    kind === 'sp:wave' ? (
      <div className="w-full h-full relative rounded-[6px] overflow-hidden border-2 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.8)]">
        <GameArt
          name="surge_tide"
          fallback={<div className="w-full h-full bg-gradient-to-br from-cyan-300 via-sky-500 to-blue-700 flex items-center justify-center text-sm">🌊</div>}
          className="w-full h-full object-cover"
        />
      </div>
    ) :
    kind === 'sp:lava' ? (
      <div className="w-full h-full relative rounded-[6px] overflow-hidden border-2 border-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.85)]">
        <GameArt
          name="surge_boom"
          fallback={<div className="w-full h-full bg-gradient-to-br from-yellow-300 via-orange-500 to-rose-700 flex items-center justify-center text-sm">🌋</div>}
          className="w-full h-full object-cover"
        />
      </div>
    ) :
    kind === 'sp:vortex' ? (
      <div className="w-full h-full relative rounded-[6px] overflow-hidden border-2 border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.85)]">
        <GameArt
          name="surge_lucky"
          fallback={<div className="w-full h-full bg-gradient-to-br from-emerald-300 via-teal-500 to-cyan-700 flex items-center justify-center text-sm">🌀</div>}
          className="w-full h-full object-cover"
        />
      </div>
    ) :
    kind === 'sp:nova' ? (
      <div className="w-full h-full relative rounded-[6px] overflow-hidden border-2 border-yellow-300 shadow-[0_0_14px_rgba(250,204,21,0.9)]">
        <GameArt
          name="surge_perfect"
          fallback={<div className="w-full h-full bg-gradient-to-br from-white via-amber-300 to-orange-600 flex items-center justify-center text-sm">☀️</div>}
          className="w-full h-full object-cover"
        />
      </div>
    ) :
    kind === 'sp:gem' ? (
      <div className="w-full h-full relative rounded-[6px] overflow-hidden border-2 border-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.65)]">
        <GameArt
          name="block_cyan"
          fallback={<div className="w-full h-full bg-gradient-to-br from-cyan-300 via-sky-500 to-blue-700" />}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-2.5 h-2.5 rotate-45 bg-white/85 shadow-[0_0_8px_#fff]" />
        </div>
      </div>
    ) :
    kind === 'sp:ice2' ? (
      <div
        className="w-full h-full rounded-[6px] border-2 border-cyan-100 relative overflow-hidden flex items-center justify-center"
        style={{
          background: 'linear-gradient(135deg, #E0F2FE 0%, #67E8F9 45%, #0284C7 100%)',
          boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.85), inset 0 -3px 5px rgba(3,105,161,0.6)',
        }}
      >
        <div className="w-3/4 h-3/4 rounded border border-white/60 bg-white/15" />
      </div>
    ) :
    kind === 'sp:ice1' ? (
      <div
        className="w-full h-full rounded-[6px] border border-cyan-200/80 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(224,242,254,0.8) 0%, rgba(56,189,248,0.65) 100%)',
          boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.7)',
        }}
      >
        <svg viewBox="0 0 24 24" className="w-full h-full stroke-white/90" fill="none" strokeWidth="1.8">
          <path d="M4 5 L11 12 L8 19 M12 12 L19 9" />
        </svg>
      </div>
    ) :
    kind === 'sp:gold' ? <GoldTile /> :
    kind === 'sp:chest' ? <ChestTile /> :
    kind === 'sp:mystery' ? <MysteryTile /> :
    kind === 'sp:bombpiece' ? <BombPieceTile /> :
    kind === 'sp:rainbow' ? <RainbowTile /> :
    <StoneTile />;
  return (
    <div className="w-full h-full relative select-none" style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.5))' }}>
      {tile}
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
  skin?: BlockSkin;
  emptyCellStyle?: React.CSSProperties;
  emptyDotColor?: string;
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

/** Default 3D glossy cube skin (falls back to CSS bevel if a colour has no art) */
const AztecBevelCell: React.FC<{ color: string; isGoldPlated?: boolean }> = ({ color, isGoldPlated = false }) => {
  const cube3d = !isGoldPlated ? CUBE3D_ART_BY_COLOR[color.toUpperCase()] : undefined;
  if (cube3d && artUrl(cube3d)) {
    return (
      <div
        className="w-full h-full rounded-[6px] relative overflow-hidden"
        style={{
          boxShadow: `0 2px 6px rgba(0,0,0,0.45), 0 0 8px ${color}33`,
        }}
      >
        <GameArt name={cube3d} fallback={null} className="w-full h-full object-cover rounded-[6px]" />
      </div>
    );
  }
  return (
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
};

/** Classic skin — premium 3D look optimised for dark backgrounds */
const ClassicCell: React.FC<{ color: string }> = ({ color }) => (
  <div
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
  </div>
);

/** 3D Fire / Magma block — charred obsidian bevel with glowing lava core & cracks */
const Fire3DCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-[6px] relative overflow-hidden flex items-center justify-center"
    style={{
      background: `radial-gradient(circle at 38% 35%, #FEF08A 0%, ${color} 48%, #450A0A 100%)`,
      border: '1.5px solid rgba(251,146,60,0.85)',
      boxShadow: `inset 0 2px 3px rgba(254,240,138,0.65), inset 0 -4px 6px rgba(0,0,0,0.75), 0 0 12px ${color}88`,
    }}
  >
    <svg viewBox="0 0 40 40" className="w-full h-full pointer-events-none">
      <polygon points="2,2 38,2 32,8 8,8" fill="rgba(254,240,138,0.35)" />
      <polygon points="2,38 8,32 32,32 38,38" fill="rgba(0,0,0,0.5)" />
      <path d="M6 12 L15 18 L11 27 L20 22 L28 31 L34 15" stroke="rgba(254,240,138,0.72)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <circle cx="15" cy="18" r="2" fill="#FEF9C3" opacity="0.85" />
    </svg>
  </div>
);

/** 3D Frost / Ice block — crisp faceted translucent ice crystal with snow-white top rim */
const Ice3DCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-[6px] relative overflow-hidden flex items-center justify-center"
    style={{
      background: `linear-gradient(145deg, #F0F9FF 0%, ${color}CC 45%, #0C4A6E 100%)`,
      border: '1.5px solid rgba(224,242,254,0.9)',
      boxShadow: `inset 0 3px 4px rgba(255,255,255,0.85), inset 0 -3px 6px rgba(8,47,73,0.65), 0 3px 10px ${color}55`,
    }}
  >
    <svg viewBox="0 0 40 40" className="w-full h-full pointer-events-none">
      <polygon points="2,2 38,2 30,10 10,10" fill="rgba(255,255,255,0.65)" />
      <polygon points="2,2 10,10 10,30 2,38" fill="rgba(255,255,255,0.3)" />
      <polygon points="38,2 38,38 30,30 30,10" fill="rgba(12,74,110,0.3)" />
      <path d="M12 12 L28 28 M28 12 L12 28" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  </div>
);

/** 3D Nature / Leaf block — carved wood-moss bevel with sunlit jewel leaf face */
const Nature3DCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-[7px] relative overflow-hidden flex items-center justify-center"
    style={{
      background: `linear-gradient(155deg, ${color} 0%, #15803D 75%, #052E16 100%)`,
      border: '1.5px solid #A7F3D0',
      boxShadow: `inset 0 2px 4px rgba(255,255,255,0.55), inset 0 -4px 6px rgba(2,44,34,0.72), 0 3px 8px rgba(0,0,0,0.45)`,
    }}
  >
    <svg viewBox="0 0 40 40" className="w-full h-full pointer-events-none">
      <polygon points="2,2 38,2 32,8 8,8" fill="rgba(255,255,255,0.35)" />
      <path d="M10 30 C11 19, 18 11, 30 9 C28 21, 21 28, 10 30 Z" fill="rgba(255,255,255,0.22)" />
      <path d="M11 29 L27 12" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  </div>
);

/** 3D Galaxy / Nebula block — deep cosmic prism with twinkling starlight */
const Galaxy3DCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-[6px] relative overflow-hidden flex items-center justify-center"
    style={{
      background: `radial-gradient(circle at 30% 30%, ${color} 0%, #3B0764 58%, #090314 100%)`,
      border: `1.5px solid ${color}`,
      boxShadow: `inset 0 2px 4px rgba(255,255,255,0.5), inset 0 -4px 6px rgba(0,0,0,0.8), 0 0 12px ${color}66`,
    }}
  >
    <svg viewBox="0 0 40 40" className="w-full h-full pointer-events-none">
      <circle cx="13" cy="13" r="1.8" fill="#FFFFFF" />
      <circle cx="27" cy="16" r="1.2" fill="#E9D5FF" />
      <circle cx="21" cy="27" r="1.5" fill="#FDE047" />
      <path d="M20 7 L21.5 11.5 L26 13 L21.5 14.5 L20 19 L18.5 14.5 L14 13 L18.5 11.5 Z" fill="rgba(255,255,255,0.72)" />
    </svg>
  </div>
);

/** 3D Candy / Jelly block — ultra-glossy rounded dome cube */
const Candy3DCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-[9px] relative overflow-hidden flex items-center justify-center"
    style={{
      background: `radial-gradient(circle at 32% 24%, #FFFFFFAA 0%, ${color} 40%, ${color} 100%)`,
      border: '1.5px solid rgba(255,255,255,0.75)',
      boxShadow: `inset 0 4px 6px rgba(255,255,255,0.72), inset 0 -5px 8px rgba(0,0,0,0.35), 0 3px 8px rgba(0,0,0,0.4)`,
    }}
  >
    <div
      className="absolute top-[12%] left-[14%] w-[46%] h-[22%] rounded-full pointer-events-none"
      style={{ background: 'rgba(255,255,255,0.65)', transform: 'rotate(-16deg)' }}
    />
    <div className="absolute bottom-[14%] right-[16%] w-[14%] h-[14%] rounded-full bg-white/45 pointer-events-none" />
  </div>
);

/** 3D Cyber / Circuit block — beveled dark carbon with neon circuit trace */
const Cyber3DCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-[5px] relative overflow-hidden flex items-center justify-center"
    style={{
      background: `linear-gradient(155deg, #1E293B 0%, #0F172A 65%, #020617 100%)`,
      border: `1.5px solid ${color}`,
      boxShadow: `inset 0 0 10px ${color}55, 0 0 10px ${color}66`,
    }}
  >
    <svg viewBox="0 0 40 40" className="w-full h-full pointer-events-none">
      <rect x="6" y="6" width="28" height="28" rx="3" fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M8 20 H16 L20 14 L24 26 L28 20 H32" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="11" cy="11" r="1.5" fill={color} />
      <circle cx="29" cy="29" r="1.5" fill={color} />
    </svg>
  </div>
);

/** Neon skin — dark fill with glowing neon border */
const NeonCell: React.FC<{ color: string }> = ({ color }) => (
  <div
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
  </div>
);

/** Crystal skin — frosted glass look without expensive per-cell backdrop-filter */
const CrystalCell: React.FC<{ color: string }> = ({ color }) => (
  <div
    className="w-full h-full rounded-md sm:rounded-lg relative overflow-hidden ring-1 ring-white/30"
    style={{
      background: `linear-gradient(135deg, ${color}88 0%, ${color}44 50%, ${color}99 100%)`,
      boxShadow: `inset 0 1px 2px rgba(255,255,255,0.6), 0 3px 10px ${color}44`,
    }}
  >
    <div className="absolute inset-0 opacity-40 animate-shine-sweep bg-gradient-to-r from-transparent via-white to-transparent w-full h-full -skew-x-12" />
    <div className="absolute inset-0 flex items-center justify-center opacity-40 mix-blend-overlay scale-110">
      {getIconForColor(color)}
    </div>
    <div className="absolute inset-2 border border-white/20 rounded-sm sm:rounded-md pointer-events-none" />
  </div>
);

/** Matrix skin — digital rain glitch effect */
const MatrixCell: React.FC<{ color: string }> = ({ color }) => (
  <div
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
  </div>
);

/** Liquid Gold / Chrome — flowing metallic finish */
const GoldCell: React.FC<{ color: string }> = ({ color }) => (
  <div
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
  </div>
);

export const Cell: React.FC<CellProps> = React.memo(({
  color,
  isGhost,
  isInvalid,
  clearPreviewColor,
  skinOverride,
  skin: skinProp,
  emptyCellStyle,
  emptyDotColor,
}) => {
  const skin = skinOverride ?? skinProp ?? 'aztec_bevel';

  return (
    <div
      className={cn(
        'w-full h-full relative overflow-hidden',
      )}
      style={{
        borderRadius: '7px',
        ...((!color && !isGhost && emptyCellStyle) ? emptyCellStyle : {}),
        ...(isInvalid ? { background: 'rgba(239,68,68,0.18)' } : {}),
      }}
    >
      {/* Subtle recessed center dot on empty slots for effortless grid alignment */}
      {!color && !isGhost && emptyDotColor && (
        <div className="w-1.5 h-1.5 rounded-full pointer-events-none" style={{ background: emptyDotColor }} />
      )}
      {/* Filled cell — render skin */}
      {color && !isGhost && color.startsWith('sp:') && <SpecialCell kind={color} />}
      {color && !isGhost && !color.startsWith('sp:') && (
        skin === 'gem_art' && BLOCK_ART_BY_COLOR[color.toUpperCase()] && artUrl(BLOCK_ART_BY_COLOR[color.toUpperCase()]) ? (
          <GameArt name={BLOCK_ART_BY_COLOR[color.toUpperCase()]} fallback={null} className="w-full h-full object-cover rounded-[6px]" />
        ) :
        skin === 'aztec_bevel' ? <AztecBevelCell color={color} /> :
        skin === 'gold_aztec' ? <AztecBevelCell color={color} isGoldPlated /> :
        skin === 'fire_3d' ? <Fire3DCell color={color} /> :
        skin === 'ice_3d' ? <Ice3DCell color={color} /> :
        skin === 'nature_3d' ? <Nature3DCell color={color} /> :
        skin === 'galaxy_3d' ? <Galaxy3DCell color={color} /> :
        skin === 'candy_3d' ? <Candy3DCell color={color} /> :
        skin === 'cyber_3d' ? <Cyber3DCell color={color} /> :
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

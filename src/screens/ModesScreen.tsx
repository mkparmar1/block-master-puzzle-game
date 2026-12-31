/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  Bomb,
  Car,
  ChevronLeft,
  CircleDashed,
  Spline,
  Grid3x3,
  Leaf,
  MoveUpRight,
  Puzzle,
  SlidersHorizontal,
  TestTubes,
  Waves,
} from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { logProductEvent } from '../lib/appServices';
import { ArtName, GameArt } from '../lib/gameArt';
import { useBackHandler } from '../lib/backHandlers';
import { usePlayerStore } from '../store/usePlayerStore';

interface ModesScreenProps {
  onBack: () => void;
  onBlockSudoku: () => void;
  onZen: () => void;
  onBombRush: () => void;
  onTide: () => void;
  onPuzzles?: () => void;
  onArrows?: () => void;
  onTraffic?: () => void;
  onOrbs?: () => void;
  onRings?: () => void;
  onRopes?: () => void;
  onCustom: () => void;
  bannerPaddingPx?: number;
}

const ModeBox: React.FC<{
  id: string;
  index: number;
  title: string;
  text: string;
  icon: React.ElementType;
  art: ArtName;
  onClick: () => void;
  isNew?: boolean;
  isMostUsed?: boolean;
  playCount?: number;
}> = ({ id, index, title, text, icon: Icon, art, onClick, isNew, isMostUsed, playCount = 0 }) => (
  <motion.button
    type="button"
    id={id}
    initial={{ opacity: 0, y: 18, scale: 0.92 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ delay: index * 0.045, type: 'spring', stiffness: 360, damping: 24 }}
    whileHover={{ y: -2, scale: 1.02 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className="rounded-3xl flex flex-col items-stretch text-center relative overflow-hidden"
    style={{
      background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.98) 100%)',
      border: isMostUsed ? '2px solid #FDE047' : '1.5px solid rgba(245,196,67,0.62)',
      boxShadow: isMostUsed
        ? '0 4px 0 #110524, 0 0 18px rgba(253,224,71,0.45)'
        : '0 4px 0 #110524, 0 8px 18px rgba(0,0,0,0.45)',
    }}
  >
    {isMostUsed && (
      <motion.span
        animate={{ scale: [1, 1.07, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider text-[#451A03] shadow-md z-10"
        style={{ background: 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)' }}
      >
        MOST USED
      </motion.span>
    )}
    {isNew && (
      <motion.span
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider text-white shadow-md z-10"
        style={{ background: 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)' }}
      >
        NEW
      </motion.span>
    )}
    <div className="relative w-full aspect-[5/4] overflow-hidden flex items-center justify-center bg-[#180A2E]">
      <motion.div
        className="w-full h-full"
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 4.5 + (index % 3) * 0.7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <GameArt name={art} fallback={<Icon size={40} className="text-amber-300" />} className="w-full h-full object-cover" />
      </motion.div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)' }}
        animate={{ x: ['-150%', '350%'] }}
        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 3.5 + (index % 4) * 0.6, ease: 'easeInOut' }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
        style={{ background: 'linear-gradient(180deg, rgba(25,10,48,0) 0%, rgba(30,13,54,0.96) 100%)' }}
      />
    </div>
    <div className="px-2.5 pt-1 pb-3 flex flex-col items-center flex-1 justify-center">
      <p className="text-sm font-black text-white leading-tight">{title}</p>
      <p className="text-[10px] font-semibold text-slate-300/90 leading-snug mt-0.5 line-clamp-2">
        {text}
      </p>
      {playCount > 0 && (
        <span className="mt-1 text-[9px] font-bold text-amber-300/80">
          {playCount} {playCount === 1 ? 'play' : 'plays'}
        </span>
      )}
    </div>
  </motion.button>
);

export const ModesScreen: React.FC<ModesScreenProps> = ({
  onBack,
  onBlockSudoku,
  onZen,
  onBombRush,
  onTide,
  onPuzzles,
  onArrows,
  onTraffic,
  onOrbs,
  onRings,
  onRopes,
  onCustom,
  bannerPaddingPx = 0,
}) => {
  useBackHandler(true, onBack);
  const playBgSrc = useThemeBackdropSrc('play');
  const modePlayCounts = usePlayerStore((s) => s.modePlayCounts);
  const recordModePlay = usePlayerStore((s) => s.recordModePlay);

  const launchMode = (modeId: string, handler: () => void) => {
    recordModePlay(modeId);
    void logProductEvent('mode_selected', { mode_id: modeId });
    handler();
  };

  const modes: Array<{
    id: string;
    title: string;
    text: string;
    icon: React.ElementType;
    art: ArtName;
    onClick: () => void;
    isNew?: boolean;
  }> = [
    ...(onOrbs
      ? [{ id: 'modes-temple-orbs', title: 'Temple Orbs', text: 'Sort the gems by colour!', icon: TestTubes, art: 'mode_orbs' as ArtName, onClick: onOrbs, isNew: true }]
      : []),
    ...(onRings
      ? [{ id: 'modes-temple-rings', title: 'Temple Rings', text: 'Turn rings to set them free!', icon: CircleDashed, art: 'mode_rings' as ArtName, onClick: onRings, isNew: true }]
      : []),
    ...(onRopes
      ? [{ id: 'modes-temple-ropes', title: 'Temple Ropes', text: 'Untangle every rope!', icon: Spline, art: 'mode_ropes' as ArtName, onClick: onRopes, isNew: true }]
      : []),
    ...(onArrows
      ? [{ id: 'modes-temple-arrows', title: 'Temple Arrows', text: 'Tap clear arrows to escape!', icon: MoveUpRight, art: 'mode_arrows' as ArtName, onClick: onArrows, isNew: true }]
      : []),
    ...(onTraffic
      ? [{ id: 'modes-traffic-escape', title: 'Traffic Escape', text: 'Match cars to the waiting stop!', icon: Car, art: 'mode_traffic' as ArtName, onClick: onTraffic, isNew: true }]
      : []),
    { id: 'modes-rising-tide', title: 'Rising Tide', text: 'Rows push in from above & below!', icon: Waves, art: 'mode_tide', onClick: onTide, isNew: true },
    { id: 'modes-block-sudoku', title: 'Block Sudoku', text: 'Clear lines & 3×3 squares!', icon: Grid3x3, art: 'mode_sudoku', onClick: onBlockSudoku },
    { id: 'modes-bomb-rush', title: 'Bomb Rush', text: 'Defuse ticking bombs in time!', icon: Bomb, art: 'mode_bomb_rush', onClick: onBombRush },
    { id: 'modes-zen', title: 'Zen Mode', text: 'No timer, no game over — chill.', icon: Leaf, art: 'mode_zen', onClick: onZen },
    ...(onPuzzles
      ? [{ id: 'modes-puzzles', title: 'Puzzles', text: 'Clear board with exact pieces.', icon: Puzzle, art: 'mode_puzzles' as ArtName, onClick: onPuzzles }]
      : []),
    { id: 'modes-custom', title: 'Custom Game', text: 'Pick grid size & difficulty.', icon: SlidersHorizontal, art: 'mode_custom', onClick: onCustom },
  ];

  let mostUsedId: string | null = null;
  let maxPlays = 0;
  for (const m of modes) {
    const count = modePlayCounts[m.id] ?? 0;
    if (count > maxPlays) {
      maxPlays = count;
      mostUsedId = m.id;
    }
  }

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1A0E2E' }}>
      <img
        src={playBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'radial-gradient(circle at 50% 42%, rgba(22,10,38,0.35) 0%, rgba(14,6,26,0.72) 100%)' }}
      />
      <ThemeAtmosphere />

      <div
        className="relative z-10 h-full flex flex-col items-center px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{ paddingBottom: `${Math.max(24, 24 + bannerPaddingPx)}px` }}
      >
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md pt-3">
          {/* Header: back button + carved wooden MORE MODES plaque */}
          <div className="relative flex items-center justify-center mb-4">
            <div className="absolute left-0">
              <TempleIconBtn onClick={onBack} ariaLabel="Back">
                <ChevronLeft size={22} className="text-amber-300" />
              </TempleIconBtn>
            </div>
            <div
              className="px-7 py-2 rounded-2xl text-center"
              style={{
                background: 'linear-gradient(180deg, #8A5026 0%, #562E14 100%)',
                border: '2px solid #F5C443',
                boxShadow: '0 4px 0 #2D1506, 0 8px 18px rgba(0,0,0,0.5)',
              }}
            >
              <h1
                className="text-xl font-black tracking-wide uppercase"
                style={{ color: '#FDE68A', textShadow: '0 2px 0 #3B1A06' }}
              >
                MORE MODES
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pb-2">
            {modes.map((m, index) => (
              <ModeBox
                key={m.id}
                id={m.id}
                index={index}
                title={m.title}
                text={m.text}
                icon={m.icon}
                art={m.art}
                onClick={() => launchMode(m.id, m.onClick)}
                isNew={m.isNew}
                isMostUsed={m.id === mostUsedId}
                playCount={modePlayCounts[m.id] ?? 0}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

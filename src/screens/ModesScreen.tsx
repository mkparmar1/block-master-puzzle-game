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
  Grid3x3,
  Leaf,
  MoveUpRight,
  Play,
  Puzzle,
  SlidersHorizontal,
  Waves,
} from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { ArtName, GameArt } from '../lib/gameArt';
import { useBackHandler } from '../lib/backHandlers';

interface ModesScreenProps {
  onBack: () => void;
  onBlockSudoku: () => void;
  onZen: () => void;
  onBombRush: () => void;
  onTide: () => void;
  onPuzzles?: () => void;
  onArrows?: () => void;
  onTraffic?: () => void;
  onCustom: () => void;
  bannerPaddingPx?: number;
}

const ModeBox: React.FC<{
  id: string;
  title: string;
  text: string;
  icon: React.ElementType;
  art: ArtName;
  onClick: () => void;
  isNew?: boolean;
}> = ({ id, title, text, icon: Icon, art, onClick, isNew }) => (
  <motion.button
    type="button"
    id={id}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className="rounded-3xl p-3 flex flex-col items-center text-center relative overflow-hidden"
    style={{
      background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.97) 100%)',
      border: '1.5px solid rgba(245,196,67,0.58)',
      boxShadow: '0 4px 0 #110524, 0 8px 18px rgba(0,0,0,0.42)',
    }}
  >
    {isNew && (
      <span
        className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider text-white shadow z-10"
        style={{ background: 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)' }}
      >
        NEW
      </span>
    )}
    <div
      className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden mb-2"
      style={{
        background: 'rgba(245,196,67,0.14)',
        border: '2px solid rgba(253,224,71,0.78)',
        boxShadow: '0 0 14px rgba(245,196,67,0.3)',
      }}
    >
      <GameArt name={art} fallback={<Icon size={28} className="text-amber-300" />} className="w-full h-full object-cover" />
    </div>
    <p className="text-sm font-black text-white leading-tight">{title}</p>
    <p className="text-[10px] font-semibold text-slate-300/90 leading-snug mt-0.5 mb-2.5 line-clamp-2 flex-1">
      {text}
    </p>
    <span
      className="w-full py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider text-[#451A03] flex items-center justify-center gap-1"
      style={{
        background: 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)',
        boxShadow: '0 2px 0 #92400E',
      }}
    >
      <Play size={10} fill="#451A03" />
      PLAY
    </span>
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
  onCustom,
  bannerPaddingPx = 0,
}) => {
  useBackHandler(true, onBack);
  const playBgSrc = useThemeBackdropSrc('play');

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
            <ModeBox
              id="modes-rising-tide"
              title="Rising Tide"
              text="Rows push in from above & below!"
              icon={Waves}
              art="mode_tide"
              onClick={onTide}
              isNew
            />
            <ModeBox
              id="modes-block-sudoku"
              title="Block Sudoku"
              text="Clear lines & 3×3 squares!"
              icon={Grid3x3}
              art="mode_sudoku"
              onClick={onBlockSudoku}
            />
            <ModeBox
              id="modes-bomb-rush"
              title="Bomb Rush"
              text="Defuse ticking bombs in time!"
              icon={Bomb}
              art="mode_bomb_rush"
              onClick={onBombRush}
            />
            <ModeBox
              id="modes-zen"
              title="Zen Mode"
              text="No timer, no game over — chill."
              icon={Leaf}
              art="mode_zen"
              onClick={onZen}
            />
            {onArrows && (
              <ModeBox
                id="modes-temple-arrows"
                title="Temple Arrows"
                text="Tap clear arrows to escape!"
                icon={MoveUpRight}
                art="mode_arrows"
                onClick={onArrows}
                isNew
              />
            )}
            {onTraffic && (
              <ModeBox
                id="modes-traffic-escape"
                title="Traffic Escape"
                text="Match cars to the waiting stop!"
                icon={Car}
                art="mode_traffic"
                onClick={onTraffic}
                isNew
              />
            )}
            {onPuzzles && (
              <ModeBox
                id="modes-puzzles"
                title="Puzzles"
                text="Clear board with exact pieces."
                icon={Puzzle}
                art="mode_puzzles"
                onClick={onPuzzles}
              />
            )}
            <ModeBox
              id="modes-custom"
              title="Custom Game"
              text="Pick grid size & difficulty."
              icon={SlidersHorizontal}
              art="mode_custom"
              onClick={onCustom}
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
};

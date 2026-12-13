/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Grid3x3, SlidersHorizontal, Puzzle, Leaf, Bomb, Lock, Waves } from 'lucide-react';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';
import { ArtName, GameArt } from '../lib/gameArt';

interface ModesScreenProps {
  onBack: () => void;
  onBlockSudoku: () => void;
  onZen: () => void;
  onBombRush: () => void;
  onTide: () => void;
  onCustom: () => void;
  bannerPaddingPx?: number;
}

/** Upcoming modes shown as "coming soon", so players know more is on the way */
const COMING_SOON = [
  { id: 'puzzles', title: 'Puzzles', text: 'Clear the board with set pieces', icon: Puzzle },
];

/** One playable mode card */
const ModeCard: React.FC<{ id: string; title: string; text: string; icon: React.ElementType; art: ArtName; onClick: () => void; isNew?: boolean }> = ({
  id, title, text, icon: Icon, art, onClick, isNew,
}) => (
  <motion.button
    type="button"
    id={id}
    whileTap={{ scale: 0.97 }}
    onClick={onClick}
    className="aztlan-card-gold w-full rounded-3xl p-4 mb-3 flex items-center gap-4 text-left relative overflow-hidden"
  >
    {isNew && (
      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-400 text-[#06281E] text-[9px] font-black tracking-wider">
        NEW
      </span>
    )}
    <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center flex-shrink-0">
      <GameArt name={art} fallback={<Icon size={27} className="text-amber-300" />} className="w-full h-full object-cover rounded-2xl" />
    </div>
    <div className="min-w-0 pr-8">
      <p className="text-lg font-black text-white leading-tight">{title}</p>
      <p className="text-xs font-semibold text-slate-300 leading-snug mt-0.5">{text}</p>
    </div>
  </motion.button>
);

export const ModesScreen: React.FC<ModesScreenProps> = ({ onBack, onBlockSudoku, onZen, onBombRush, onTide, onCustom, bannerPaddingPx = 0 }) => (
  <AztlanBackdrop>
    <div
      className="flex-1 flex flex-col items-center justify-start px-5 pt-safe overflow-y-auto overflow-x-hidden"
      style={{ paddingBottom: `${Math.max(24, 24 + bannerPaddingPx)}px` }}
    >
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md pt-4">
        <div className="flex items-center gap-4 mb-6">
          <TempleIconBtn onClick={onBack} ariaLabel="Back">
            <ChevronLeft size={22} className="text-amber-300" />
          </TempleIconBtn>
          <h1 className="text-3xl font-black italic tracking-tight text-amber-300 uppercase">More Modes</h1>
        </div>

        <ModeCard id="modes-rising-tide" title="Rising Tide · Daily Pick" text="Rows keep pushing in from below and above. If they push your blocks off the board, the run ends." icon={Waves} art="mode_tide" onClick={onTide} isNew />

        {/* Block Sudoku */}
        <motion.button
          type="button"
          id="modes-block-sudoku"
          whileTap={{ scale: 0.97 }}
          onClick={onBlockSudoku}
          className="aztlan-card-gold w-full rounded-3xl p-4 mb-3 flex items-center gap-4 text-left relative overflow-hidden"
        >
          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-400 text-[#06281E] text-[9px] font-black tracking-wider">
            NEW
          </span>
          <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center flex-shrink-0">
            <GameArt name="mode_sudoku" fallback={<Grid3x3 size={28} className="text-amber-300" />} className="w-full h-full object-cover rounded-2xl" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-white leading-tight">Block Sudoku</p>
            <p className="text-xs font-semibold text-slate-300 leading-snug mt-0.5">
              9×9 board. Rows, columns and 3×3 squares all clear.
            </p>
          </div>
        </motion.button>

        <ModeCard id="modes-bomb-rush" title="Bomb Rush" text="Bombs keep coming. Clear their line before they blow, or the run ends." icon={Bomb} art="mode_bomb_rush" onClick={onBombRush} isNew />
        <ModeCard id="modes-zen" title="Zen" text="No game over and no timer. When you're stuck, two rows clear." icon={Leaf} art="mode_zen" onClick={onZen} isNew />

        {/* Custom grid & difficulty (moved here from Home) */}
        <motion.button
          type="button"
          id="modes-custom"
          whileTap={{ scale: 0.97 }}
          onClick={onCustom}
          className="aztlan-card-gold w-full rounded-3xl p-4 mb-6 flex items-center gap-4 text-left"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center flex-shrink-0">
            <GameArt name="mode_custom" fallback={<SlidersHorizontal size={26} className="text-amber-300" />} className="w-full h-full object-cover rounded-2xl" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-white leading-tight">Custom Game</p>
            <p className="text-xs font-semibold text-slate-300 leading-snug mt-0.5">
              Pick grid size (8×8 to 12×12) and difficulty.
            </p>
          </div>
        </motion.button>

        <p className="text-[10px] font-black italic uppercase tracking-[0.2em] text-amber-300/80 mb-3">Coming soon</p>
        <div className="grid grid-cols-1 gap-2.5">
          {COMING_SOON.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl p-3 border border-white/10 bg-white/[0.04] flex flex-col items-center text-center gap-1.5 opacity-70"
            >
              <div className="relative">
                <div className="w-9 h-9 flex items-center justify-center">
                  <GameArt name="mode_puzzles" fallback={<m.icon size={22} className="text-slate-300" />} className="w-full h-full object-cover rounded-lg" />
                </div>
                <Lock size={11} className="absolute -bottom-1 -right-2 text-amber-300" />
              </div>
              <p className="text-xs font-black text-white leading-tight">{m.title}</p>
              <p className="text-[10px] font-semibold text-slate-400 leading-tight">{m.text}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  </AztlanBackdrop>
);

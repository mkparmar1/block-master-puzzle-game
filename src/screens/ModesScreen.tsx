/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Grid3x3, SlidersHorizontal, Puzzle, Leaf, Bomb, Waves, MoveUpRight, Car } from 'lucide-react';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';
import { ArtName, GameArt } from '../lib/gameArt';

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

export const ModesScreen: React.FC<ModesScreenProps> = ({ onBack, onBlockSudoku, onZen, onBombRush, onTide, onPuzzles, onArrows, onTraffic, onCustom, bannerPaddingPx = 0 }) => (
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
        {onArrows && (
          <ModeCard id="modes-temple-arrows" title="Temple Arrows" text="Tap an arrow to send it out of the temple. If another arrow is in the way, you lose a life." icon={MoveUpRight} art="mode_arrows" onClick={onArrows} isNew />
        )}
        {onTraffic && (
          <ModeCard id="modes-traffic-escape" title="Traffic Escape" text="Tap clear vehicles to match the passenger queue and empty the lot." icon={Car} art="mode_traffic" onClick={onTraffic} isNew />
        )}
        {onPuzzles && (
          <ModeCard id="modes-puzzles" title="Puzzles" text="Clear the entire board using only the exact pieces given." icon={Puzzle} art="mode_puzzles" onClick={onPuzzles} isNew />
        )}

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
      </motion.div>
    </div>
  </AztlanBackdrop>
);

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, CheckCircle2, Puzzle } from 'lucide-react';
import { PUZZLE_LEVELS, PuzzleLevel } from '../lib/puzzles';
import { usePlayerStore } from '../store/usePlayerStore';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';

interface PuzzlesScreenProps {
  onBack: () => void;
  onSelectPuzzle: (puzzle: PuzzleLevel) => void;
  bannerPaddingPx?: number;
}

export const PuzzlesScreen: React.FC<PuzzlesScreenProps> = ({
  onBack,
  onSelectPuzzle,
  bannerPaddingPx = 0,
}) => {
  const solvedPuzzleIds = usePlayerStore((s) => s.solvedPuzzleIds ?? []);
  const solvedSet = new Set(solvedPuzzleIds);

  return (
    <AztlanBackdrop>
      <div
        className="flex-1 flex flex-col items-center justify-start px-5 pt-safe overflow-y-auto overflow-x-hidden"
        style={{ paddingBottom: `${Math.max(24, 24 + bannerPaddingPx)}px` }}
      >
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md pt-4">
          <div className="flex items-center justify-between gap-3 mb-4">
            <TempleIconBtn onClick={onBack} ariaLabel="Back">
              <ChevronLeft size={22} className="text-amber-300" />
            </TempleIconBtn>
            <div className="text-center">
              <h1 className="text-3xl font-black italic tracking-tight text-amber-300 uppercase">Puzzles</h1>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200/75">
                {solvedSet.size} / {PUZZLE_LEVELS.length} Solved
              </p>
            </div>
            <div className="w-11 h-11" />
          </div>

          <p className="text-xs font-semibold text-amber-100/80 text-center mb-5">
            Clear every block on the board using only the exact pieces given.
          </p>

          <div className="grid grid-cols-3 gap-3">
            {PUZZLE_LEVELS.map((puzzle) => {
              const solved = solvedSet.has(puzzle.id);
              return (
                <motion.button
                  key={puzzle.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onSelectPuzzle(puzzle)}
                  className={`relative rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 text-center border-2 ${
                    solved
                      ? 'bg-emerald-950/60 border-emerald-400/70'
                      : 'aztlan-card-gold'
                  }`}
                >
                  {solved && (
                    <CheckCircle2 size={14} className="absolute top-2 right-2 text-emerald-300" />
                  )}
                  <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center">
                    <Puzzle size={18} className="text-amber-300" />
                  </div>
                  <span className="text-sm font-black text-white leading-none">#{puzzle.id}</span>
                  <span className="text-[9px] font-bold text-amber-200/80 truncate w-full">{puzzle.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[9px] font-black text-amber-300">
                    +{puzzle.rewardStars}★
                  </span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </AztlanBackdrop>
  );
};

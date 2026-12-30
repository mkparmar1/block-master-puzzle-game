/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import { PUZZLE_LEVELS, PuzzleLevel } from '../lib/puzzles';
import { usePlayerStore } from '../store/usePlayerStore';
import { ThemeBackdrop, WoodBannerHeader } from '../components/AztlanBackdrop';
import { useBackHandler } from '../lib/backHandlers';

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
  const nextUnsolvedId = PUZZLE_LEVELS.find((p) => !solvedSet.has(p.id))?.id ?? PUZZLE_LEVELS[0]?.id;

  useBackHandler(true, onBack);

  return (
    <ThemeBackdrop variant="play">
      <div
        className="flex-1 flex flex-col items-center justify-start px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{ paddingBottom: `${Math.max(24, 24 + bannerPaddingPx)}px` }}
      >
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md pt-3">
          <WoodBannerHeader
            title="PUZZLES"
            subtitle={`${solvedSet.size} / ${PUZZLE_LEVELS.length} Solved`}
            onBack={onBack}
          />

          <p className="text-xs font-bold text-amber-100/90 text-center mb-4 drop-shadow">
            Clear every block on the board using the exact pieces given.
          </p>

          <div className="grid grid-cols-3 gap-2.5">
            {PUZZLE_LEVELS.map((puzzle) => {
              const solved = solvedSet.has(puzzle.id);
              const isCurrent = puzzle.id === nextUnsolvedId;
              return (
                <motion.button
                  key={puzzle.id}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onSelectPuzzle(puzzle)}
                  className="relative rounded-2xl py-3 px-2 flex flex-col items-center justify-center gap-0.5 text-center transition-all"
                  style={{
                    background: solved
                      ? 'linear-gradient(180deg, rgba(16,80,58,0.92) 0%, rgba(7,46,34,0.96) 100%)'
                      : isCurrent
                        ? 'linear-gradient(180deg, #8B4B19 0%, #4A2107 100%)'
                        : 'linear-gradient(180deg, rgba(49,23,82,0.94) 0%, rgba(25,10,48,0.96) 100%)',
                    border: solved
                      ? '2px solid #34D399'
                      : isCurrent
                        ? '2px solid #FDE047'
                        : '1.5px solid rgba(245,196,67,0.45)',
                    boxShadow: isCurrent
                      ? '0 4px 0 #2D1204, 0 0 18px rgba(250,204,21,0.55)'
                      : '0 4px 0 #110524, 0 6px 12px rgba(0,0,0,0.35)',
                  }}
                >
                  {solved && (
                    <CheckCircle2 size={14} className="absolute top-2 right-2 text-emerald-300" />
                  )}
                  <span className="text-2xl font-black text-white leading-none">{puzzle.id}</span>
                  <span className="text-[10px] font-bold text-amber-200/85 truncate w-full mt-0.5">
                    {puzzle.title}
                  </span>
                  <span className="mt-1 px-2 py-0.5 rounded-full bg-black/35 text-[9px] font-black text-amber-300">
                    +{puzzle.rewardStars} ★
                  </span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </ThemeBackdrop>
  );
};

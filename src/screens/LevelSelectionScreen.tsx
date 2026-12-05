/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useGameStore } from '../store/useGameStore';
import { Difficulty } from '../game/blockShapes';
import { Play, ChevronLeft, Grid3x3, SlidersHorizontal } from 'lucide-react';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';

interface LevelSelectionScreenProps {
  onBack: () => void;
  onStart: () => void;
  bannerPaddingPx?: number;
}

export const LevelSelectionScreen: React.FC<LevelSelectionScreenProps> = ({
  onBack,
  onStart,
  bannerPaddingPx = 0,
}) => {
  const startGame = useGameStore((s) => s.startGame);
  const [selectedSize, setSelectedSize] = useState(8);
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>('medium');

  const sizes = [
    { value: 8, label: '8x8', desc: 'CLASSIC' },
    { value: 10, label: '10x10', desc: 'STANDARD' },
    { value: 12, label: '12x12', desc: 'EXPERT' },
  ];

  const difficulties: Array<{
    value: Difficulty;
    label: string;
    desc: string;
    dotColor: string;
  }> = [
    {
      value: 'easy',
      label: 'Easy',
      desc: 'SIMPLE SHAPES',
      dotColor: '#10B981',
    },
    {
      value: 'medium',
      label: 'Medium',
      desc: 'BALANCED',
      dotColor: '#F59E0B',
    },
    {
      value: 'hard',
      label: 'Hard',
      desc: 'COMPLEX BLOCKS',
      dotColor: '#FB7185',
    },
  ];

  const handleStart = () => {
    startGame(selectedSize, selectedDiff);
    onStart();
  };

  return (
    <AztlanBackdrop>
      <div
        className="flex-1 flex flex-col items-center justify-start px-5 pt-safe overflow-y-auto overflow-x-hidden"
        style={{
          paddingBottom: `${Math.max(24, 24 + bannerPaddingPx)}px`,
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md pt-4"
        >
          {/* Header matching Play Store screenshot */}
          <div className="flex items-center gap-4 mb-8">
            <TempleIconBtn onClick={onBack} ariaLabel="Back">
              <ChevronLeft size={22} className="text-amber-300" />
            </TempleIconBtn>
            <h1 className="text-3xl font-black italic tracking-tight text-amber-300 uppercase">
              GAME SETUP
            </h1>
          </div>

          {/* Grid Size Section */}
          <section className="mb-8">
            <div className="flex items-center gap-2 text-[10px] font-black italic uppercase tracking-[0.2em] text-amber-300/90 mb-3">
              <Grid3x3 size={13} />
              SELECT GRID SIZE
            </div>

            <div className="grid grid-cols-3 gap-3">
              {sizes.map((sz) => {
                const active = selectedSize === sz.value;
                return (
                  <motion.button
                    key={sz.value}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedSize(sz.value)}
                    id={`ms-size-${sz.value}`}
                    className={`py-4 px-2 rounded-2xl flex flex-col items-center justify-center transition-all ${
                      active ? 'aztlan-card-gold scale-[1.03]' : 'aztlan-card opacity-75'
                    }`}
                  >
                    <span className={`text-lg font-black ${active ? 'text-amber-300' : 'text-slate-300'}`}>
                      {sz.label}
                    </span>
                    <span className="text-[9px] font-bold tracking-[0.16em] uppercase text-slate-400 mt-1">
                      {sz.desc}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Difficulty Section */}
          <section className="mb-9">
            <div className="flex items-center gap-2 text-[10px] font-black italic uppercase tracking-[0.2em] text-amber-300/90 mb-3">
              <SlidersHorizontal size={13} />
              SELECT DIFFICULTY
            </div>

            <div className="flex flex-col gap-3">
              {difficulties.map((diff) => {
                const active = selectedDiff === diff.value;
                return (
                  <motion.button
                    key={diff.value}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSelectedDiff(diff.value)}
                    id={`ms-diff-${diff.value}`}
                    className={`px-5 py-4 rounded-2xl flex items-center justify-between transition-all ${
                      active ? 'aztlan-card-gold' : 'aztlan-card opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor: diff.dotColor,
                          boxShadow: `0 0 10px ${diff.dotColor}`,
                        }}
                      />
                      <div className="text-left">
                        <p className="font-black text-lg text-white leading-tight">{diff.label}</p>
                        <p className="text-[9px] font-bold tracking-[0.16em] uppercase text-amber-300/75 mt-0.5">
                          {diff.desc}
                        </p>
                      </div>
                    </div>

                    {active && (
                      <div className="w-9 h-9 rounded-full bg-amber-400 flex items-center justify-center text-[#1A0B2E] shadow-lg">
                        <Play size={14} fill="#1A0B2E" className="ml-0.5" />
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Primary Emerald Start Match CTA */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleStart}
            id="ms-start-btn"
            className="aztlan-btn-emerald w-full py-4 rounded-full font-black text-lg tracking-wider uppercase flex items-center justify-center gap-2.5"
          >
            <Play size={18} fill="#06281E" />
            START MATCH
          </motion.button>
        </motion.div>
      </div>
    </AztlanBackdrop>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Diamond, Grid3x3, Play, Plus, Circle, SlidersHorizontal, Square, Star, Swords } from 'lucide-react';
import { ThemeBackdrop, WoodBannerHeader } from '../components/AztlanBackdrop';
import { Difficulty } from '../game/blockShapes';
import { BoardShape } from '../game/gridLogic';
import { useBackHandler } from '../lib/backHandlers';
import { useGameStore } from '../store/useGameStore';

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
  const [selectedShape, setSelectedShape] = useState<BoardShape>('square');
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>('medium');

  useBackHandler(true, onBack);

  const shapes: Array<{ value: BoardShape; label: string; icon: React.ElementType }> = [
    { value: 'square', label: 'Square', icon: Square },
    { value: 'star', label: 'Star', icon: Star },
    { value: 'curve', label: 'Curve', icon: Circle },
    { value: 'diamond', label: 'Diamond', icon: Diamond },
    { value: 'cross', label: 'Cross', icon: Plus },
  ];

  const sizes = [
    { value: 8, label: '8×8', desc: 'Classic' },
    { value: 10, label: '10×10', desc: 'Standard' },
    { value: 12, label: '12×12', desc: 'Expert' },
  ];

  const difficulties: Array<{
    value: Difficulty;
    label: string;
    desc: string;
    dotColor: string;
  }> = [
    { value: 'easy', label: 'Easy', desc: 'Simple shapes', dotColor: '#10B981' },
    { value: 'medium', label: 'Medium', desc: 'Best Choice', dotColor: '#F59E0B' },
    { value: 'hard', label: 'Hard', desc: 'Complex blocks', dotColor: '#FB7185' },
  ];

  const handleStart = () => {
    startGame(selectedSize, selectedDiff, false, 'classic', selectedShape);
    onStart();
  };

  return (
    <ThemeBackdrop variant="play">
      <div
        className="flex-1 flex flex-col items-center justify-start px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{ paddingBottom: `${Math.max(24, 24 + bannerPaddingPx)}px` }}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md pt-3"
        >
          <WoodBannerHeader title="GAME SETUP" onBack={onBack} />

          {/* Grid Size Section */}
          <section className="mb-6">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300 mb-2.5">
              <Grid3x3 size={13} />
              SELECT GRID SIZE
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {sizes.map((sz) => {
                const active = selectedSize === sz.value;
                return (
                  <motion.button
                    key={sz.value}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedSize(sz.value)}
                    id={`ms-size-${sz.value}`}
                    className="py-3.5 px-2 rounded-2xl flex flex-col items-center justify-center transition-all"
                    style={{
                      background: active
                        ? 'linear-gradient(180deg, #8B4B19 0%, #4A2107 100%)'
                        : 'linear-gradient(180deg, rgba(49,23,82,0.92) 0%, rgba(25,10,48,0.95) 100%)',
                      border: active ? '2px solid #FDE047' : '1.5px solid rgba(245,196,67,0.4)',
                      boxShadow: active
                        ? '0 4px 0 #2D1204, 0 0 16px rgba(250,204,21,0.45)'
                        : '0 4px 0 #110524',
                    }}
                  >
                    <span className={`text-lg font-black ${active ? 'text-amber-200' : 'text-white'}`}>
                      {sz.label}
                    </span>
                    <span className="text-[10px] font-bold text-slate-300 mt-0.5">{sz.desc}</span>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Board Shape Challenge Section (Square, Star, Curve, Diamond, Cross) */}
          <section className="mb-5">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300 mb-2">
              <Star size={12} />
              BOARD CHALLENGE SHAPE
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {shapes.map((sh) => {
                const active = selectedShape === sh.value;
                const Icon = sh.icon;
                return (
                  <motion.button
                    key={sh.value}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedShape(sh.value)}
                    className="py-2.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all"
                    style={{
                      background: active
                        ? 'linear-gradient(180deg, #8B4B19 0%, #4A2107 100%)'
                        : 'linear-gradient(180deg, rgba(49,23,82,0.92) 0%, rgba(25,10,48,0.95) 100%)',
                      border: active ? '2px solid #FDE047' : '1.5px solid rgba(245,196,67,0.4)',
                      boxShadow: active ? '0 3px 0 #2D1204, 0 0 12px rgba(250,204,21,0.4)' : '0 3px 0 #110524',
                    }}
                  >
                    <Icon size={16} className={active ? 'text-amber-300' : 'text-slate-200'} />
                    <span className={`text-[9px] font-black uppercase ${active ? 'text-amber-200' : 'text-slate-300'}`}>
                      {sh.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Difficulty Section */}
          <section className="mb-7">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300 mb-2.5">
              <SlidersHorizontal size={13} />
              SELECT DIFFICULTY
            </div>

            <div className="flex flex-col gap-2.5">
              {difficulties.map((diff) => {
                const active = selectedDiff === diff.value;
                return (
                  <motion.button
                    key={diff.value}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSelectedDiff(diff.value)}
                    id={`ms-diff-${diff.value}`}
                    className="px-4 py-3.5 rounded-2xl flex items-center justify-between transition-all"
                    style={{
                      background: active
                        ? 'linear-gradient(180deg, #5C2B7E 0%, #31124B 100%)'
                        : 'linear-gradient(180deg, rgba(49,23,82,0.92) 0%, rgba(25,10,48,0.95) 100%)',
                      border: active ? '2px solid #FDE047' : '1.5px solid rgba(245,196,67,0.4)',
                      boxShadow: active
                        ? '0 4px 0 #1D0930, 0 0 16px rgba(250,204,21,0.35)'
                        : '0 4px 0 #110524',
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className="w-4 h-4 rounded-full flex-shrink-0 border border-white/30"
                        style={{
                          backgroundColor: diff.dotColor,
                          boxShadow: `0 0 10px ${diff.dotColor}`,
                        }}
                      />
                      <div className="text-left">
                        <p className="font-black text-base text-white leading-tight">{diff.label}</p>
                        <p className="text-[11px] font-semibold text-amber-200/80 mt-0.5">{diff.desc}</p>
                      </div>
                    </div>

                    {active && (
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#451A03] shadow"
                        style={{ background: 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)' }}
                      >
                        <Check size={15} strokeWidth={3} />
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Primary Emerald Start Match CTA (Ref Tile 7) */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleStart}
            id="ms-start-btn"
            className="w-full py-3.5 rounded-full font-black text-base tracking-wider uppercase text-white flex items-center justify-center gap-2"
            style={{
              background: 'linear-gradient(180deg, #4ADE80 0%, #16A34A 60%, #15803D 100%)',
              border: '2px solid #BBF7D0',
              boxShadow: '0 5px 0 #14532D, 0 10px 22px rgba(22,163,74,0.45)',
              textShadow: '0 1px 2px rgba(0,0,0,0.45)',
            }}
          >
            <Swords size={18} />
            START MATCH
            <Play size={15} fill="currentColor" />
          </motion.button>
        </motion.div>
      </div>
    </ThemeBackdrop>
  );
};

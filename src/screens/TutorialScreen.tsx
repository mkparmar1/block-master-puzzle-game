/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Grid } from '../components/Grid';
import { DraggableBlock } from '../components/DraggableBlock';
import { canPlaceBlock, placeBlock as applyPlacement, checkLines, createEmptyGrid } from '../game/gridLogic';
import { getRandomBlocks, BlockTemplate } from '../game/blockShapes';
import { AztlanBackdrop } from '../components/AztlanBackdrop';
import { ComboWordArtBanner, MagicSunburstRays } from '../assets/GameVfxPack';
import { IconBolt3D, IconCheck3D, IconFlame3D, IconPlay3D } from '../assets/GameIconsPack';
import { ChevronRight } from 'lucide-react';

interface TutorialScreenProps {
  onComplete: () => void;
}

interface TutorialStep {
  id: number;
  title: string;
  description: string;
  hint: string;
  doneHint: string;
}

const STEPS: TutorialStep[] = [
  {
    id: 1,
    title: 'DRAG TO PLACE',
    description: 'Drop any block onto the glowing board.',
    hint: 'Drag the block up onto the grid',
    doneHint: 'Awesome! Tap Next to continue',
  },
  {
    id: 2,
    title: 'CLEAR A LINE',
    description: 'Fill a full row or column to blast it.',
    hint: 'Drop into the glowing bottom-right corner',
    doneHint: 'Line cleared! Tap Next to continue',
  },
  {
    id: 3,
    title: 'BUILD COMBOS',
    description: 'Clear lines back-to-back to multiply your score!',
    hint: 'Ready to master the grid!',
    doneHint: 'Ready to master the grid!',
  },
];

const TUTORIAL_GRID_SIZE = 5;

export const TutorialScreen: React.FC<TutorialScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [grid, setGrid] = useState(createEmptyGrid(TUTORIAL_GRID_SIZE));
  const [ghostBlock, setGhostBlock] = useState<{
    row: number; col: number; shape: number[][]; color: string; isValid: boolean;
  } | null>(null);
  const [localBlocks, setLocalBlocks] = useState<BlockTemplate[]>([]);
  const [cellSize, setCellSize] = useState(0);
  const [cleared, setCleared] = useState(false);
  const [stepDone, setStepDone] = useState(false);
  const [wrongDropMsg, setWrongDropMsg] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const setupStep = useCallback((s: number) => {
    setCleared(false);
    setStepDone(false);
    setWrongDropMsg(null);
    setGhostBlock(null);
    if (s === 0) {
      const g = createEmptyGrid(TUTORIAL_GRID_SIZE);
      const b = getRandomBlocks(1, 'easy');
      setGrid(g);
      setLocalBlocks(b);
    } else if (s === 1) {
      const g = createEmptyGrid(TUTORIAL_GRID_SIZE);
      for (let c = 0; c < 4; c++) g[4][c] = '#448AFF';
      const b = [{ id: 'tut-single', shape: [[1]], color: '#FF5252', rotationIndex: 0 }];
      setGrid(g);
      setLocalBlocks(b);
    } else {
      setGrid(createEmptyGrid(TUTORIAL_GRID_SIZE));
      setLocalBlocks([]);
      setStepDone(true);
    }
  }, []);

  useEffect(() => setupStep(step), [step, setupStep]);

  useEffect(() => {
    const update = () => {
      if (gridRef.current) setCellSize(gridRef.current.offsetWidth / TUTORIAL_GRID_SIZE);
    };
    update();
    const obs = new ResizeObserver(update);
    if (gridRef.current) obs.observe(gridRef.current);
    return () => obs.disconnect();
  }, [step]);

  const handleDrop = (blockId: string, row: number, col: number) => {
    const block = localBlocks.find((b) => b.id === blockId);
    if (!block || !canPlaceBlock(grid, block.shape, row, col)) return;

    if (step === 1 && (row !== 4 || col !== 4)) {
      setWrongDropMsg('Drop into the glowing corner!');
      return;
    }

    setWrongDropMsg(null);
    let newGrid = applyPlacement(grid, block.shape, block.color, row, col);
    const { newGrid: clearedGrid, clearedLines } = checkLines(newGrid);

    if (clearedLines > 0) {
      setCleared(true);
      newGrid = clearedGrid;
    }

    setGrid(newGrid);
    setLocalBlocks((prev) => prev.filter((b) => b.id !== blockId));

    if (step === 0 || (step === 1 && clearedLines > 0)) {
      setTimeout(() => setStepDone(true), 250);
    }
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete();
    }
  };

  const current = STEPS[step];

  return (
    <AztlanBackdrop>
      <div className="flex-1 h-full flex flex-col items-center justify-between px-5 py-5 safe-area-inset overflow-y-auto no-scrollbar">
        <div className="w-full max-w-sm mx-auto flex flex-col items-center flex-1 justify-between">
          {/* Top Step Pill Progress */}
          <div className="w-full flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <img
                src="/assets/game/emblem.jpg"
                alt="Block Master"
                className="w-8 h-8 rounded-xl border border-amber-400/70 object-cover"
              />
              <span className="text-[11px] font-black italic uppercase tracking-[0.18em] text-amber-300">
                HOW TO PLAY
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {STEPS.map((s, idx) => (
                <div
                  key={s.id}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === step
                      ? 'w-7 bg-amber-400 shadow-[0_0_10px_rgba(250,204,21,0.7)]'
                      : idx < step
                      ? 'w-2.5 bg-emerald-400'
                      : 'w-2.5 bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Visual Hero Header */}
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full text-center my-2"
          >
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl aztlan-card-gold mb-2.5 shadow-[0_0_24px_rgba(245,196,67,0.3)]">
              {step === 0 ? (
                <img src="/assets/game/emblem.jpg" alt="" className="w-10 h-10 rounded-xl object-cover" />
              ) : step === 1 ? (
                <IconFlame3D size={32} />
              ) : (
                <IconBolt3D size={32} />
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black italic text-amber-300 tracking-tight uppercase">
              {current.title}
            </h2>
            <p className="text-slate-200/85 text-xs sm:text-sm font-semibold mt-1">
              {current.description}
            </p>
          </motion.div>

          {/* Interactive Mini Grid (Steps 1 & 2) */}
          {step < 2 ? (
            <div className="w-full flex flex-col items-center relative my-auto">
              {/* Live Action Pill */}
              <div
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border mb-3 text-xs font-black uppercase tracking-wide"
                style={{
                  background: wrongDropMsg
                    ? 'rgba(239, 68, 68, 0.2)'
                    : stepDone
                    ? 'rgba(16, 185, 129, 0.2)'
                    : 'rgba(245, 196, 67, 0.14)',
                  borderColor: wrongDropMsg
                    ? 'rgba(248, 113, 113, 0.6)'
                    : stepDone
                    ? 'rgba(52, 211, 153, 0.6)'
                    : 'rgba(245, 196, 67, 0.45)',
                  color: wrongDropMsg ? '#FCA5A5' : stepDone ? '#6EE7B7' : '#FDE047',
                }}
              >
                {stepDone && <IconCheck3D size={15} />}
                <span>{wrongDropMsg ?? (stepDone ? current.doneHint : current.hint)}</span>
              </div>

              {/* Clear Banner */}
              <AnimatePresence>
                {cleared && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.75 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
                  >
                    <ComboWordArtBanner text="LINE CLEARED!" />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative w-full max-w-[232px] mx-auto">
                <div ref={gridRef} className="w-full">
                  <Grid
                    grid={grid}
                    ghostBlock={ghostBlock}
                    hintCell={step === 1 && !stepDone ? { row: 4, col: 4 } : null}
                  />
                </div>

                {/* Animated Finger Drag Pointer before drop */}
                {!stepDone && !ghostBlock && localBlocks.length > 0 && (
                  <motion.div
                    animate={{ y: [70, 5, 70], opacity: [0.95, 1, 0.95] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute bottom-2 right-7 z-30 pointer-events-none"
                  >
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                      <path
                        d="M15 6C15 4.3 16.3 3 18 3C19.7 3 21 4.3 21 6V16L27.5 18.2C29 18.7 30 20.1 30 21.7V26C30 29.9 26.9 33 23 33H14C11.2 33 8.8 31.3 7.8 28.7L5.2 21.8C4.6 20.2 5.4 18.4 7 17.8C8.4 17.3 9.9 17.9 10.6 19.1L15 24V6Z"
                        fill="#FFFFFF"
                        stroke="#1E1B4B"
                        strokeWidth="2.2"
                      />
                    </svg>
                  </motion.div>
                )}
              </div>

              {/* Recessed 3-Slot Style Tutorial Dock */}
              <div
                className="w-full max-w-[232px] mt-3 rounded-2xl h-20 flex items-center justify-center"
                style={{
                  background: 'rgba(18, 8, 35, 0.88)',
                  border: '1.5px solid rgba(229, 184, 66, 0.28)',
                  boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.55)',
                }}
              >
                {localBlocks.map((block) => (
                  <div key={block.id} className="w-24 h-20 flex items-center justify-center">
                    <DraggableBlock
                      block={block}
                      gridRef={gridRef}
                      gridOverride={grid}
                      cellSize={cellSize}
                      onDrop={(row, col) => handleDrop(block.id, row, col)}
                      onDrag={setGhostBlock}
                      onRotate={(id, rotated) =>
                        setLocalBlocks((prev) => prev.map((b) => (b.id === id ? rotated : b)))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Step 3: Rich Combo Celebration Card */
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full aztlan-card-gold rounded-[2rem] p-6 my-auto text-center relative overflow-hidden"
            >
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-80 pointer-events-none">
                <MagicSunburstRays size={240} />
              </div>
              <div className="relative z-10 flex justify-center mb-3">
                <img
                  src="/assets/game/crown.jpg"
                  alt="Combo Crown"
                  className="w-16 h-16 rounded-full object-cover border-2 border-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.6)]"
                />
              </div>
              <div className="relative z-10 mb-3">
                <ComboWordArtBanner text="3X COMBO!" />
              </div>
              <div className="relative z-10 grid grid-cols-3 gap-2 mt-4">
                {[100, 200, 300].map((pts, i) => (
                  <motion.div
                    key={pts}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.15, type: 'spring' }}
                    className="aztlan-card rounded-xl py-2 text-xs font-black text-amber-300"
                  >
                    +{pts}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Bottom Action CTA */}
          <div className="w-full flex flex-col items-center pt-3">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={handleNext}
              disabled={step < 2 && !stepDone}
              className={`w-full py-4 rounded-full font-black text-lg tracking-wider uppercase flex items-center justify-center gap-2.5 transition-opacity ${
                step === STEPS.length - 1 ? 'aztlan-btn-emerald' : 'aztlan-btn-gold'
              }`}
              style={{ opacity: !stepDone && step < 2 ? 0.45 : 1 }}
            >
              {step === STEPS.length - 1 ? (
                <>
                  <IconPlay3D size={20} />
                  <span>START PLAYING</span>
                </>
              ) : (
                <>
                  <span>NEXT</span>
                  <ChevronRight size={20} strokeWidth={3} />
                </>
              )}
            </motion.button>

            <button
              onClick={onComplete}
              className="mt-3 text-xs text-slate-300/75 hover:text-amber-300 font-bold underline underline-offset-4"
            >
              Skip tutorial
            </button>
          </div>
        </div>
      </div>
    </AztlanBackdrop>
  );
};

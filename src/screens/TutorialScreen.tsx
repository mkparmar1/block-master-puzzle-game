/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Grid } from '../components/Grid';
import { DraggableBlock } from '../components/DraggableBlock';
import { canPlaceBlock, placeBlock as applyPlacement, checkLines } from '../game/gridLogic';
import { getRandomBlocks, BlockTemplate } from '../game/blockShapes';
import { createEmptyGrid } from '../game/gridLogic';
import { Play, ChevronRight, Sparkles, Layers, Flame, Zap } from 'lucide-react';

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
    title: 'Drag to Place',
    description: 'Drag the block onto the board and watch the preview.',
    hint: 'Drop the block anywhere on the grid',
    doneHint: 'Nice! Tap Next to continue.',
  },
  {
    id: 2,
    title: 'Clear a Line',
    description: 'Fill a full row or column to clear it and score.',
    hint: 'Drop the block into the glowing corner',
    doneHint: 'Line cleared! Tap Next to continue.',
  },
  {
    id: 3,
    title: 'Build Combos',
    description: 'Clear lines on back-to-back turns to multiply points.',
    hint: 'You are ready to play!',
    doneHint: 'You are ready to play!',
  },
];

// A tiny playable board just for the tutorial
const TUTORIAL_GRID_SIZE = 5;

export const TutorialScreen: React.FC<TutorialScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [grid, setGrid] = useState(createEmptyGrid(TUTORIAL_GRID_SIZE));
  const [blocks, setBlocks] = useState<BlockTemplate[]>([]);
  const [ghostBlock, setGhostBlock] = useState<{
    row: number; col: number; shape: number[][]; color: string; isValid: boolean;
  } | null>(null);
  const [localBlocks, setLocalBlocks] = useState<BlockTemplate[]>([]);
  const [cellSize, setCellSize] = useState(0);
  const [cleared, setCleared] = useState(false);
  const [stepDone, setStepDone] = useState(false);
  const [wrongDropMsg, setWrongDropMsg] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Step 2: pre-fill 4/5 of a row so player can complete it
  const setupStep = useCallback((s: number) => {
    setCleared(false);
    setStepDone(false);
    setWrongDropMsg(null);
    setGhostBlock(null);
    if (s === 0) {
      const g = createEmptyGrid(TUTORIAL_GRID_SIZE);
      const b = getRandomBlocks(1, 'easy');
      setGrid(g);
      setBlocks(b);
      setLocalBlocks(b);
    } else if (s === 1) {
      // Pre-fill row 4 with 4 of 5 cells
      const g = createEmptyGrid(TUTORIAL_GRID_SIZE);
      for (let c = 0; c < 4; c++) g[4][c] = '#448AFF';
      const b = [{ id: 'tut-single', shape: [[1]], color: '#FF5252', rotationIndex: 0 }];
      setGrid(g);
      setBlocks(b);
      setLocalBlocks(b);
    } else {
      // Show a combo explanation board — not interactive
      setGrid(createEmptyGrid(TUTORIAL_GRID_SIZE));
      setBlocks([]);
      setLocalBlocks([]);
      setStepDone(true); // step 3 auto-advances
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
    const block = localBlocks.find(b => b.id === blockId);
    if (!block || !canPlaceBlock(grid, block.shape, row, col)) return;

    // Step 2 requires completing the bottom row at (4, 4) so the player never soft-locks
    if (step === 1 && (row !== 4 || col !== 4)) {
      setWrongDropMsg('Drop it into the glowing corner!');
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
    const remaining = localBlocks.filter(b => b.id !== blockId);
    setBlocks(remaining);
    setLocalBlocks(remaining);

    // Mark step done after first block placed (step 0) or on clear (step 1)
    if (step === 0 || (step === 1 && clearedLines > 0)) {
      setTimeout(() => setStepDone(true), 250);
    }
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(s => s + 1);
    } else {
      onComplete();
    }
  };

  const current = STEPS[step];
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div
      className="flex flex-col items-center min-h-screen p-6 safe-area-inset relative overflow-hidden"
      style={{ background: 'linear-gradient(170deg, #0C0518 0%, #17092E 48%, #0C0519 100%)' }}
    >
      {/* Background gradient */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(245, 196, 67, 0.14), transparent 60%)' }} />

      <div className="w-full max-w-sm mx-auto relative z-10 flex flex-col items-center">

        {/* Progress bar */}
        <div className="w-full mb-8 mt-2">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
            <span>Tutorial</span>
            <span>{step + 1} / {STEPS.length}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'var(--gradient-button)' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Step card */}
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full text-center mb-6"
        >
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shadow-[0_0_24px_rgba(245,196,67,0.2)]">
            {step === 0 ? <Layers size={28} /> : step === 1 ? <Flame size={28} /> : <Zap size={28} />}
          </div>
          <h2 className="text-2xl font-black text-amber-300 tracking-tight mb-1.5">
            {current.title}
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            {current.description}
          </p>
        </motion.div>

        {/* Interactive Mini Grid */}
        {step < 2 && (
          <div className="w-full mb-4">
            {/* Hint tooltip */}
            <div
              className="flex items-center justify-center gap-2 mb-3 text-xs font-bold text-center min-h-[20px]"
              style={{ color: wrongDropMsg ? '#FCA5A5' : stepDone ? '#6EE7B7' : '#FCD34D' }}
            >
              <Sparkles size={14} />
              {wrongDropMsg ?? (stepDone ? current.doneHint : current.hint)}
            </div>

            {/* Clear flash */}
            <AnimatePresence>
              {cleared && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
                >
                  <div className="text-3xl font-black text-white drop-shadow-xl px-6 py-3 rounded-2xl"
                    style={{ background: 'var(--gradient-button)' }}>
                    LINE CLEARED!
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={gridRef} className="w-full max-w-[220px] mx-auto">
              <Grid
                grid={grid}
                ghostBlock={ghostBlock}
                hintCell={step === 1 && !stepDone ? { row: 4, col: 4 } : null}
              />
            </div>

            {/* Block tray */}
            {localBlocks.length > 0 && (
              <div className="flex justify-center gap-4 mt-4 h-20">
                {localBlocks.map(block => (
                  <div key={block.id} className="w-24 h-20 flex items-center justify-center">
                    <DraggableBlock
                      block={block}
                      gridRef={gridRef}
                      gridOverride={grid}
                      cellSize={cellSize}
                      onDrop={(row, col) => handleDrop(block.id, row, col)}
                      onDrag={setGhostBlock}
                      onRotate={(id, rotated) =>
                        setLocalBlocks(prev => prev.map(b => b.id === id ? rotated : b))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Combo illustration */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full p-5 rounded-3xl border border-white dark:border-slate-800 mb-6 text-white text-center"
            style={{ background: 'var(--gradient-button)' }}
          >
            <div className="text-5xl font-black mb-2">3x COMBO!</div>
            <div className="flex justify-center gap-3 mt-3">
              {[100, 200, 300].map((pts, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.2, type: 'spring' }}
                  className="bg-white/20 rounded-xl px-3 py-2 text-sm font-black"
                >
                  +{pts}
                </motion.div>
              ))}
            </div>
            <p className="text-white/80 text-xs mt-3">Each clear in a row multiplies your score!</p>
          </motion.div>
        )}

        {/* Next / Start button */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={handleNext}
          disabled={step < 2 && !stepDone}
          className="w-full py-5 rounded-[2rem] font-black text-xl flex items-center justify-center gap-3 text-white border border-white/10 transition-opacity"
          style={{
            background: stepDone || step === 2 ? 'var(--gradient-button)' : 'rgba(148, 163, 184, 0.35)',
            opacity: !stepDone && step < 2 ? 0.6 : 1,
          }}
        >
          {step === STEPS.length - 1 ? (
            <><Play size={22} fill="currentColor" /> START PLAYING!</>
          ) : (
            <><ChevronRight size={22} /> NEXT</>
          )}
        </motion.button>

        {/* Skip link */}
        <button
          onClick={onComplete}
          className="mt-4 text-xs text-slate-400 font-semibold underline underline-offset-2"
        >
          Skip tutorial
        </button>
      </div>
    </div>
  );
};

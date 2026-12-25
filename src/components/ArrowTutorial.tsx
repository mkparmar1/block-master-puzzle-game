/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * 3-step Temple Arrows tutorial, shown the first time the mode opens.
 * 1. Tap an arrow with a clear path. 2. A blocked arrow flashes red: clear the one in the way
 * first (no lives are lost here). 3. Lives and hints. Can be skipped at any step.
 */

import React, { useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowBoard, BlockedFlash, LeavingArrow } from './ArrowBoard';
import { ArrowGameState, newGame, tapArrow } from '../arrow/game';
import { pickArrow } from '../arrow/pick';
import { TUTORIAL_BLOCKED, TUTORIAL_FREE } from '../arrow/tutorial';
import lifeIcon from '../assets/art/arrow_life.jpg';
import hintIcon from '../assets/art/arrow_hint.jpg';

interface ArrowTutorialProps {
  onDone: () => void;
}

const STEP_TEXT = [
  { title: 'Tap an arrow', text: 'If nothing is in its way, it slides out of the temple the way it points.' },
  { title: 'Watch for blocks', text: 'A blocked arrow flashes red and costs a life. Send the arrow in the way out first.' },
  { title: 'Clear the temple', text: 'You have 3 lives in every level. Stuck? Watch a short video and Hint lights up an arrow that can leave.' },
];

export const ArrowTutorial: React.FC<ArrowTutorialProps> = ({ onDone }) => {
  const [step, setStep] = useState(0);
  const [game, setGame] = useState<ArrowGameState>(() => newGame(TUTORIAL_FREE));
  const [leaving, setLeaving] = useState<LeavingArrow[]>([]);
  const [flash, setFlash] = useState<BlockedFlash | null>(null);

  const goTo = useCallback((next: number) => {
    setLeaving([]); setFlash(null);
    if (next === 1) setGame(newGame(TUTORIAL_BLOCKED));
    setStep(next);
  }, []);

  const handleTap = useCallback((x: number, y: number) => {
    if (step > 1 || game.status !== 'playing') return;
    const pick = pickArrow(game.arrows, x, y);
    if (pick.kind !== 'arrow') return;
    const { state, outcome } = tapArrow(game, pick.id);
    if (outcome.kind === 'ignored') return;
    if (outcome.kind === 'blocked') {
      // Practice only: show the flash but keep every life
      setFlash({ arrowId: outcome.arrow.id, blockerId: outcome.blockerId, start: performance.now() });
      setGame({ ...state, lives: game.lives, status: 'playing' });
      return;
    }
    setLeaving((l) => [...l, { arrow: outcome.arrow, start: performance.now() }]);
    setGame(state);
    if (state.status === 'complete') window.setTimeout(() => goTo(step + 1), 700);
  }, [game, step, goTo]);

  const handleLeft = useCallback((id: number) => setLeaving((l) => l.filter((a) => a.arrow.id !== id)), []);

  const { title, text } = STEP_TEXT[step];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[210] flex items-center justify-center p-5 bg-slate-950/85 backdrop-blur-md">
      <div className="aztlan-card-gold w-full max-w-xs rounded-[2rem] p-5 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300/80">Step {step + 1} of 3</p>
        <h2 className="text-2xl font-black text-white tracking-tight mt-1">{title}</h2>
        <p className="text-sm text-slate-200 mt-1 mb-4 leading-snug">{text}</p>

        {step < 2 ? (
          <div className="w-full max-w-[240px] mx-auto">
            <ArrowBoard size={game.size} arrows={game.arrows} leaving={leaving} flash={flash} hintId={null} onTap={handleTap} onLeft={handleLeft} />
          </div>
        ) : (
          <div className="flex items-center justify-center gap-6 my-2">
            <div className="flex flex-col items-center gap-1">
              <div className="flex gap-1">{[0, 1, 2].map((i) => <img key={i} src={lifeIcon} alt="" className="w-9 h-9 rounded-full" />)}</div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">3 lives</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <img src={hintIcon} alt="" className="w-12 h-12 rounded-full" />
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Hint</span>
            </div>
          </div>
        )}

        {step === 2 ? (
          <button onClick={onDone} className="aztlan-btn-gold w-full mt-4 py-3.5 rounded-full font-black text-base">PLAY</button>
        ) : (
          <button onClick={onDone} className="mt-4 text-xs font-bold text-slate-300 underline underline-offset-2">Skip tutorial</button>
        )}
      </div>
    </motion.div>
  );
};

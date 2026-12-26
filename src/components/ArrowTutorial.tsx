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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[210] flex items-center justify-center p-5 bg-black/55 backdrop-blur-[3px]"
    >
      <div
        className="w-full max-w-xs rounded-[2rem] p-5 text-center relative"
        style={{
          background: 'linear-gradient(180deg, rgba(66,30,98,0.97) 0%, rgba(30,12,50,0.98) 100%)',
          border: '2.5px solid #F5C443',
          boxShadow: '0 8px 0 #150526, 0 18px 40px rgba(0,0,0,0.65), inset 0 2px 4px rgba(255,255,255,0.25)',
        }}
      >
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-300">Step {step + 1} of 3</p>
        <h2 className="text-2xl font-black text-white tracking-tight mt-1">{title}</h2>
        <p className="text-sm text-purple-100/90 mt-1.5 mb-4 leading-snug">{text}</p>

        {step < 2 ? (
          <div className="w-full max-w-[240px] mx-auto rounded-2xl p-2 bg-black/35 border border-amber-300/35">
            <ArrowBoard size={game.size} arrows={game.arrows} leaving={leaving} flash={flash} hintId={null} onTap={handleTap} onLeft={handleLeft} />
          </div>
        ) : (
          <div className="flex items-center justify-center gap-6 my-3">
            <div className="flex flex-col items-center gap-1">
              <div className="flex gap-1">{[0, 1, 2].map((i) => <img key={i} src={lifeIcon} alt="" className="w-9 h-9 rounded-full border border-amber-300/60" />)}</div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">3 lives</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <img src={hintIcon} alt="" className="w-12 h-12 rounded-full border border-amber-300/60" />
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Hint</span>
            </div>
          </div>
        )}

        <button
          onClick={onDone}
          className="w-full mt-5 py-3 rounded-full font-black text-base uppercase tracking-wider active:scale-95 transition-transform"
          style={{
            background: 'linear-gradient(180deg, #FFF066 0%, #FFC91A 45%, #F59E0B 100%)',
            border: '2.5px solid #FEF08A',
            color: '#5C2300',
            boxShadow: '0 4px 0 #92400E, 0 8px 18px rgba(245,158,11,0.45), inset 0 2px 3px rgba(255,255,255,0.6)',
          }}
        >
          {step === 2 ? 'PLAY' : 'Skip Tutorial'}
        </button>
      </div>
    </motion.div>
  );
};

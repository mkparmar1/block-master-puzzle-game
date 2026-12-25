/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows game screen. The board in progress is saved after every tap (useArrowStore), so
 * closing the app never loses the level. Hint limits, ads, analytics and the tutorial: step 4.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, RotateCcw } from 'lucide-react';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';
import { ArrowBoard, BlockedFlash, LeavingArrow, leaveDuration } from '../components/ArrowBoard';
import { generateLevel } from '../arrow/generator';
import { ArrowGameState, START_LIVES, newGame, tapArrow, toSave } from '../arrow/game';
import { resumeOrStart } from '../arrow/session';
import { useArrowStore } from '../store/useArrowStore';
import { ArrowLevel } from '../arrow/types';
import { freeArrows } from '../arrow/rules';
import { pickArrow } from '../arrow/pick';
import { useBackHandler } from '../lib/backHandlers';
import { useGameStore } from '../store/useGameStore';
import { getAppInfo } from '../lib/appServices';
import { playEffectAudio, triggerEffectHaptic } from '../lib/effectsRegistry';
import lifeIcon from '../assets/art/arrow_life.jpg';
import hintIcon from '../assets/art/arrow_hint.jpg';
import victoryArt from '../assets/art/arrow_victory.jpg';

// Levels already built, so moving on never waits for the generator
const levelCache = new Map<number, ArrowLevel>();
function getLevel(level: number): ArrowLevel {
  let l = levelCache.get(level);
  if (!l) { l = generateLevel(level); levelCache.set(level, l); }
  return l;
}
/** Build the next level when the phone is idle */
function prepareLevel(level: number) {
  if (levelCache.has(level)) return;
  const run = () => getLevel(level);
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  if (idle) idle(run); else setTimeout(run, 200);
}

interface ArrowScreenProps {
  onBack: () => void;
}

export const ArrowScreen: React.FC<ArrowScreenProps> = ({ onBack }) => {
  const { soundEnabled, soundVolume, hapticEnabled } = useGameStore();
  const storeLevel = useArrowStore((s) => s.level);
  const [game, setGame] = useState<ArrowGameState | null>(null);
  const level = game?.level ?? storeLevel;
  const [leaving, setLeaving] = useState<LeavingArrow[]>([]);
  const [flash, setFlash] = useState<BlockedFlash | null>(null);
  const [hintId, setHintId] = useState<number | null>(null);
  const [popup, setPopup] = useState<'complete' | 'over' | null>(null);
  const [isDebug, setIsDebug] = useState(false);
  const popupTimer = useRef<number | undefined>(undefined);

  useEffect(() => { void getAppInfo().then((i) => setIsDebug(Boolean(i?.isDebug))); }, []);

  /** Start the store's current level fresh (restart, retry, next level) */
  const startLevel = useCallback((fresh: boolean) => {
    window.clearTimeout(popupTimer.current);
    setPopup(null); setLeaving([]); setFlash(null); setHintId(null);
    setGame(null);
    // Build after the loading frame has painted, then prepare the following level
    window.setTimeout(() => {
      const { level: lv, save } = useArrowStore.getState();
      const { state } = fresh ? { state: newGame(getLevel(lv)) } : resumeOrStart(save, lv, getLevel);
      setGame(state);
      prepareLevel(lv + 1);
    }, 30);
  }, []);

  // Opening the mode resumes the saved board if there is one
  useEffect(() => { startLevel(false); }, [startLevel]);

  // Save the board after every change (written at once, so it is safe before any ad opens)
  useEffect(() => {
    if (game) useArrowStore.getState().saveBoard(game.status === 'complete' ? null : toSave(game));
  }, [game]);

  const jumpToLevel = (lv: number) => { useArrowStore.getState().setLevel(lv); startLevel(true); };

  // Android Back: close a popup first, otherwise leave the mode
  useBackHandler(true, () => { if (popup) setPopup(null); else onBack(); });

  const handleTap = useCallback((x: number, y: number) => {
    if (!game || game.status !== 'playing') return;
    const pick = pickArrow(game.arrows, x, y);
    if (pick.kind !== 'arrow') return; // nothing there, or two arrows too close to tell apart
    const { state, outcome } = tapArrow(game, pick.id);
    if (outcome.kind === 'ignored') return;
    setGame(state);
    setHintId((h) => (h === pick.id ? null : h));
    if (outcome.kind === 'cleared') {
      setLeaving((l) => [...l, { arrow: outcome.arrow, start: performance.now() }]);
      playEffectAudio('place', soundEnabled, soundVolume);
      triggerEffectHaptic(12, hapticEnabled);
      if (state.status === 'complete') {
        // Move on straight away: if the app closes now, the next launch starts the next level
        useArrowStore.getState().completeLevel();
        popupTimer.current = window.setTimeout(() => {
          setPopup('complete');
          playEffectAudio('new_record', soundEnabled, soundVolume);
        }, leaveDuration(outcome.arrow, state.size) + 150);
      }
    } else {
      setFlash({ arrowId: outcome.arrow.id, blockerId: outcome.blockerId, start: performance.now() });
      playEffectAudio('invalid', soundEnabled, soundVolume);
      triggerEffectHaptic([40, 30, 60], hapticEnabled);
      if (state.status === 'over') {
        popupTimer.current = window.setTimeout(() => {
          setPopup('over');
          playEffectAudio('game_over', soundEnabled, soundVolume);
        }, 550);
      }
    }
  }, [game, soundEnabled, soundVolume, hapticEnabled]);

  const handleLeft = useCallback((id: number) => setLeaving((l) => l.filter((x) => x.arrow.id !== id)), []);

  const showHint = () => {
    if (!game || game.status !== 'playing') return;
    const free = freeArrows(game.arrows, game.size);
    if (free.length) setHintId(free[0].id);
  };

  return (
    <AztlanBackdrop>
      <div className="flex flex-col items-center h-full px-3 pt-safe pb-3 overflow-hidden">
        {/* Top bar: back, level, lives */}
        <div className="w-full max-w-md flex items-center justify-between gap-2 pt-2">
          <TempleIconBtn onClick={onBack} ariaLabel="Back">
            <ChevronLeft size={22} className="text-amber-300" />
          </TempleIconBtn>
          <div className="aztlan-card-gold rounded-2xl px-4 py-1.5 text-center">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/80">Temple Arrows</p>
            <p className="text-lg font-black text-white leading-tight">Level {level}</p>
          </div>
          <div className="flex items-center gap-1" aria-label={`${game?.lives ?? START_LIVES} lives left`}>
            {Array.from({ length: START_LIVES }, (_, i) => (
              <img key={i} src={lifeIcon} alt="" className="w-8 h-8 rounded-full transition-all"
                style={{ opacity: game && i < game.lives ? 1 : 0.22, filter: game && i < game.lives ? 'none' : 'grayscale(1)' }} />
            ))}
          </div>
        </div>

        {/* Arrows left */}
        <p className="mt-2 text-[11px] font-black uppercase tracking-[0.16em] text-amber-200">
          {game ? `${game.arrows.length} ${game.arrows.length === 1 ? 'arrow' : 'arrows'} left` : 'Preparing the temple…'}
        </p>

        {/* Debug builds only: jump to the start of each band to check board sizes */}
        {isDebug && (
          <div className="flex gap-1 mt-1">
            {[1, 6, 21, 51, 101, 201].map((lv) => (
              <button key={lv} onClick={() => jumpToLevel(lv)} className="px-2 py-0.5 rounded-full border border-white/20 text-[10px] font-bold text-slate-300">
                L{lv}
              </button>
            ))}
          </div>
        )}

        {/* Board */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          <div className="w-full max-w-[min(94vw,62dvh)]">
            {game ? (
              <ArrowBoard size={game.size} arrows={game.arrows} leaving={leaving} flash={flash} hintId={hintId} onTap={handleTap} onLeft={handleLeft} />
            ) : (
              <div className="w-full aspect-square rounded-[6%] aztlan-card animate-pulse" />
            )}
          </div>
        </div>

        {/* Bottom bar: hint, restart */}
        <div className="w-full max-w-md flex items-center justify-center gap-6 pb-1">
          <button onClick={showHint} className="flex flex-col items-center gap-1" aria-label="Hint">
            <img src={hintIcon} alt="" className="w-14 h-14 rounded-full shadow-[0_0_16px_rgba(94,234,212,0.35)]" />
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Hint</span>
          </button>
          <button onClick={() => startLevel(true)} className="flex flex-col items-center gap-1" aria-label="Restart level">
            <span className="w-14 h-14 rounded-full aztlan-card-gold flex items-center justify-center"><RotateCcw size={24} className="text-amber-300" /></span>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Restart</span>
          </button>
        </div>
      </div>

      {/* Level complete / game over */}
      <AnimatePresence>
        {popup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md">
            <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }}
              className="aztlan-card-gold w-full max-w-xs rounded-[2rem] p-6 text-center">
              {popup === 'complete' ? (
                <>
                  <img src={victoryArt} alt="" className="w-32 h-32 mx-auto -mt-2 mb-2 rounded-full" />
                  <h2 className="text-3xl font-black text-amber-300 tracking-tight">Temple Cleared!</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level} complete</p>
                  <button onClick={() => startLevel(true)} className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base">NEXT LEVEL</button>
                </>
              ) : (
                <>
                  <img src={lifeIcon} alt="" className="w-24 h-24 mx-auto mb-2 rounded-full grayscale" />
                  <h2 className="text-3xl font-black text-white tracking-tight">Out of Lives</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level}</p>
                  <button onClick={() => startLevel(true)} className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base">TRY AGAIN</button>
                </>
              )}
              <button onClick={onBack} className="mt-3 text-xs font-bold text-slate-300 underline underline-offset-2">Back</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AztlanBackdrop>
  );
};

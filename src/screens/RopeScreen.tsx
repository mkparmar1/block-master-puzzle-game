/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, Lightbulb, Play, RotateCcw, Star } from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { RopeBoard } from '../components/RopeBoard';
import { preloadInterstitial, showArrowInterstitial, showRewardedAd } from '../lib/appServices';
import { useBackHandler } from '../lib/backHandlers';
import { playEffectAudio, triggerEffectHaptic } from '../lib/effectsRegistry';
import { safeConfetti } from '../lib/safeConfetti';
import { analyzeBoard, grantMoves, isRopeClear, moveEnd, newGame, RopeGameState, RopeMove } from '../ropes/game';
import { generateLevel, GENERATOR_VERSION } from '../ropes/generator';
import { solve } from '../ropes/solver';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { useRopeStore } from '../store/useRopeStore';
import hintIcon from '../assets/art/arrow_hint.jpg';
import victoryArt from '../assets/art/ropes_victory.jpg';

interface RopeScreenProps {
  onBack: () => void;
}

interface ClearStats {
  stars: number;
  bonus: number;
}

function loadLevelState(level: number, fresh: boolean): RopeGameState {
  const store = useRopeStore.getState();
  if (!fresh && store.saved && store.saved.level === level && store.saved.generatorVersion === GENERATOR_VERSION) {
    return store.saved;
  }
  const made = generateLevel(level);
  const state = newGame(level, made.board, made.par, made.spare, GENERATOR_VERSION);
  store.setSaved(state);
  return state;
}

export const RopeScreen: React.FC<RopeScreenProps> = ({ onBack }) => {
  const [game, setGame] = useState<RopeGameState>(() => loadLevelState(useRopeStore.getState().level, false));
  const [hint, setHint] = useState<RopeMove | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [clearStats, setClearStats] = useState<ClearStats | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  /** New key per attempt, so a picked-up end is dropped */
  const [attempt, setAttempt] = useState(0);
  const noticeTimer = useRef<number | null>(null);
  const playBgSrc = useThemeBackdropSrc('play');
  const { soundEnabled, soundVolume, hapticEnabled } = useGameStore();
  const level = game.level;

  useBackHandler(true, onBack);

  useEffect(() => {
    void preloadInterstitial();
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    };
  }, []);

  // The popup follows the game status (also after reopening), after the last rope has come loose
  useEffect(() => {
    if (game.status === 'playing') {
      setShowPopup(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowPopup(true);
      if (game.status === 'complete') void safeConfetti({ particleCount: 95, spread: 80, origin: { y: 0.45 } });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [game.status]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2200);
  };

  const commit = (next: RopeGameState) => {
    setGame(next);
    if (next.status !== 'complete') useRopeStore.getState().setSaved(next);
  };

  const handleMove = (move: RopeMove) => {
    if (adBusy) return;
    const next = moveEnd(game, move);
    if (next === game) return;
    commit(next);
    setHint(null);
    if (next.status === 'complete') {
      const stars = next.movesUsed <= next.par ? 3 : next.movesUsed <= next.par + 2 ? 2 : 1;
      const bonus = stars * 10;
      setClearStats({ stars, bonus });
      usePlayerStore.getState().addStars(bonus);
      useRopeStore.getState().advanceLevel(next.level);
      playEffectAudio('new_record', soundEnabled, soundVolume);
      triggerEffectHaptic([18, 30, 28], hapticEnabled);
    } else if (next.status === 'over') {
      playEffectAudio('game_over', soundEnabled, soundVolume);
      triggerEffectHaptic([40, 30, 60], hapticEnabled);
    } else {
      const beforeClear = game.ropes.filter((r) => isRopeClear(game.ropes, r.id, game.cols)).length;
      const afterClear = next.ropes.filter((r) => isRopeClear(next.ropes, r.id, next.cols)).length;
      const freed = afterClear > beforeClear;
      playEffectAudio(freed ? 'combo' : 'place', soundEnabled, soundVolume);
      triggerEffectHaptic(freed ? [14, 24, 18] : 12, hapticEnabled);
      if (freed) void safeConfetti({ particleCount: 28, spread: 50, origin: { y: 0.55 } });
    }
  };

  const showHint = async () => {
    if (adBusy || game.status !== 'playing') return;
    // Solve before offering the video, so no one watches an ad for a board the hint cannot help with
    const plan = solve(game);
    if (!plan || plan.length === 0) {
      showNotice('No hint for this board. Try Restart.');
      return;
    }
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_hint');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    setHint(plan[0]);
    showNotice('Drag the glowing end to the glowing hole!');
  };

  const watchForMoves = async () => {
    if (adBusy || game.status !== 'over') return;
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_life');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    commit(grantMoves(game));
  };

  const startLevel = (target: number) => {
    setGame(loadLevelState(target, true));
    setAttempt((a) => a + 1);
    setHint(null);
    setClearStats(null);
    setShowPopup(false);
  };

  const restart = async () => {
    if (adBusy) return;
    setAdBusy(true);
    await showArrowInterstitial();
    setAdBusy(false);
    startLevel(level);
  };

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1A0E2E' }}>
      <img
        src={playBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(16,8,28,0.34) 0%, rgba(12,6,22,0.72) 100%)' }}
      />

      <div className="relative z-10 flex flex-col items-center h-full px-3 pt-safe pb-3 overflow-hidden">
        <div className="w-full max-w-md flex items-center justify-between gap-2 pt-2">
          <TempleIconBtn onClick={onBack} ariaLabel="Back">
            <ChevronLeft size={22} className="text-amber-300" />
          </TempleIconBtn>
          <div
            className="rounded-2xl px-5 py-1.5 text-center"
            style={{
              background: 'linear-gradient(180deg, #4E2278 0%, #240B40 100%)',
              border: '2px solid #F5C443',
              boxShadow: '0 3px 0 #140526, 0 6px 14px rgba(0,0,0,0.45)',
            }}
          >
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/90">Temple Ropes</p>
            <p className="text-lg font-black text-white leading-tight">Level {level}</p>
          </div>
          <button type="button" id="ropes-hint" onClick={() => void showHint()} disabled={adBusy} aria-label="Hint, watch a video" className="relative">
            <img src={hintIcon} alt="" className="w-11 h-11 rounded-full shadow-[0_0_16px_rgba(94,234,212,0.35)]" />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center border-2 border-slate-900">
              <Lightbulb size={10} />
            </span>
          </button>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <span className="px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-sm font-black text-amber-200 tabular-nums">
            Moves {game.movesLeft}
          </span>
          <span className="px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-sm font-black text-emerald-200 tabular-nums">
            Untangled {analyzeBoard(game.ropes, game.cols).untangledCount}/{game.ropes.length}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] font-bold text-amber-100/90 text-center">
          Drag a pin to an empty hole. Untangle all ropes!
        </p>

        <div className="flex-1 min-h-0 w-full max-w-md flex items-center justify-center p-2">
          <RopeBoard
            key={attempt}
            rows={game.rows}
            cols={game.cols}
            ropes={game.ropes}
            hint={hint}
            disabled={adBusy || game.status !== 'playing'}
            onMove={handleMove}
            onPickUp={() => triggerEffectHaptic(8, hapticEnabled)}
            onPinnedTap={() => {
              showNotice('Pinned! Move the rope on top first.');
              playEffectAudio('invalid', soundEnabled, soundVolume);
              triggerEffectHaptic([30, 25, 40], hapticEnabled);
            }}
          />
        </div>

        <p className="h-4 mb-1 text-[11px] font-bold text-amber-100/90 text-center" role="status">
          {notice ?? ''}
        </p>

        <button id="ropes-restart" type="button" onClick={() => void restart()} disabled={adBusy} className="flex flex-col items-center gap-1 pb-1">
          <span className="w-14 h-14 rounded-full aztlan-card-gold flex items-center justify-center">
            <RotateCcw size={24} className="text-amber-300" />
          </span>
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Restart</span>
        </button>
      </div>

      <AnimatePresence>
        {showPopup && game.status !== 'playing' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} className="aztlan-card-gold w-full max-w-xs rounded-[2rem] p-6 text-center">
              {game.status === 'complete' ? (
                <>
                  <img src={victoryArt} alt="" className="w-28 h-28 mx-auto -mt-10 rounded-full border-2 border-amber-300 shadow-[0_0_28px_rgba(245,196,67,0.55)]" />
                  <div className="flex items-center justify-center gap-2 mt-3 mb-1">
                    {[1, 2, 3].map((i) => (
                      <Star key={i} size={i === 2 ? 36 : 28} className={(clearStats?.stars ?? 3) >= i ? 'text-amber-300' : 'text-slate-600'} fill={(clearStats?.stars ?? 3) >= i ? '#FCD34D' : 'none'} />
                    ))}
                  </div>
                  <h2 className="text-3xl font-black text-amber-300 tracking-tight">UNTANGLED!</h2>
                  <p className="text-xs font-semibold text-teal-100/90 mt-1 mb-4">
                    Level {level} cleared · +{clearStats?.bonus ?? 30} ★
                  </p>
                  <button id="ropes-next" onClick={() => startLevel(level + 1)} className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base">
                    NEXT LEVEL →
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-black text-white tracking-tight">Out of Moves</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level}</p>
                  <button
                    onClick={() => void watchForMoves()}
                    disabled={adBusy}
                    className="aztlan-btn-gold w-full py-3.5 mb-2 rounded-full font-black text-base flex items-center justify-center gap-2"
                  >
                    <Play size={16} fill="currentColor" /> +5 MOVES
                  </button>
                  <button onClick={() => void restart()} disabled={adBusy} className="w-full py-3 rounded-full bg-white/10 border border-white/20 text-white font-black text-sm">
                    TRY AGAIN
                  </button>
                  <p className="h-4 mt-2 text-[11px] font-bold text-amber-100/90">{notice ?? ''}</p>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

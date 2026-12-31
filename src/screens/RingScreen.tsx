/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, Heart, Lightbulb, Play, RotateCcw, Star } from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { RingBoard } from '../components/RingBoard';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { preloadInterstitial, showArrowInterstitial, showRewardedAd } from '../lib/appServices';
import { useBackHandler } from '../lib/backHandlers';
import { playEffectAudio, triggerEffectHaptic } from '../lib/effectsRegistry';
import { safeConfetti } from '../lib/safeConfetti';
import { grantHeart, hintRing, MAX_HEARTS, newGame, RingGameState, tapRing } from '../rings/game';
import { generateLevel, GENERATOR_VERSION } from '../rings/generator';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { useRingStore } from '../store/useRingStore';
import hintIcon from '../assets/art/arrow_hint.jpg';
import victoryArt from '../assets/art/rings_victory.jpg';

interface RingScreenProps {
  onBack: () => void;
}

interface ClearStats {
  stars: number;
  bonus: number;
}

function loadLevelState(level: number, fresh: boolean): RingGameState {
  const store = useRingStore.getState();
  if (!fresh && store.saved && store.saved.level === level && store.saved.generatorVersion === GENERATOR_VERSION) {
    return store.saved;
  }
  const state = newGame(level, generateLevel(level), GENERATOR_VERSION);
  store.setSaved(state);
  return state;
}

export const RingScreen: React.FC<RingScreenProps> = ({ onBack }) => {
  const [game, setGame] = useState<RingGameState>(() => loadLevelState(useRingStore.getState().level, false));
  const [hintId, setHintId] = useState<number | null>(null);
  const [shake, setShake] = useState<{ id: number; nonce: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [clearStats, setClearStats] = useState<ClearStats | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  /** New key per attempt, so the board's turn angles start fresh */
  const [attempt, setAttempt] = useState(0);
  const noticeTimer = useRef<number | null>(null);
  const shakeTimer = useRef<number | null>(null);
  const playBgSrc = useThemeBackdropSrc('play');
  const { soundEnabled, soundVolume, hapticEnabled } = useGameStore();
  const level = game.level;

  useBackHandler(true, onBack);

  useEffect(() => {
    void preloadInterstitial();
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
      if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    };
  }, []);

  // The popup follows the game status (also after reopening), after the last ring has flown off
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

  const commit = (next: RingGameState) => {
    setGame(next);
    if (next.status !== 'complete') useRingStore.getState().setSaved(next);
  };

  const handleTap = (id: number) => {
    if (adBusy) return;
    const { state: next, tap } = tapRing(game, id);
    if (tap.kind === 'ignored') return;
    commit(next);
    if (tap.kind === 'locked') {
      setShake({ id, nonce: Date.now() });
      if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
      shakeTimer.current = window.setTimeout(() => setShake(null), 600);
      showNotice('Locked! This ring is still holding another.');
      playEffectAudio('invalid', soundEnabled, soundVolume);
      triggerEffectHaptic([30, 25, 40], hapticEnabled);
      return;
    }
    setHintId(null);
    if (next.status === 'complete') {
      const stars = next.mistakes === 0 ? 3 : next.mistakes === 1 ? 2 : 1;
      const bonus = stars * 10;
      setClearStats({ stars, bonus });
      usePlayerStore.getState().addStars(bonus);
      useRingStore.getState().advanceLevel(next.level);
      playEffectAudio('new_record', soundEnabled, soundVolume);
      triggerEffectHaptic([18, 30, 28], hapticEnabled);
    } else {
      playEffectAudio(tap.removed.length > 0 ? 'combo' : 'place', soundEnabled, soundVolume);
      triggerEffectHaptic(tap.released > 0 ? [14, 24, 18] : 12, hapticEnabled);
    }
  };

  const showHint = async () => {
    if (adBusy || game.status !== 'playing') return;
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_hint');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    setHintId(hintRing(game));
    showNotice('Turn the glowing ring!');
  };

  const watchForHeart = async () => {
    if (adBusy || game.status !== 'over') return;
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_life');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    commit(grantHeart(game));
  };

  const startLevel = (target: number) => {
    setGame(loadLevelState(target, true));
    setAttempt((a) => a + 1);
    setHintId(null);
    setShake(null);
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
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(20,10,8,0.2) 0%, rgba(16,8,28,0.55) 100%)' }}
      />
      <ThemeAtmosphere />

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
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/90">Temple Rings</p>
            <p className="text-lg font-black text-white leading-tight">Level {level}</p>
          </div>
          <button type="button" id="rings-hint" onClick={() => void showHint()} disabled={adBusy} aria-label="Hint, watch a video" className="relative">
            <img src={hintIcon} alt="" className="w-11 h-11 rounded-full shadow-[0_0_16px_rgba(94,234,212,0.35)]" />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center border-2 border-slate-900">
              <Lightbulb size={10} />
            </span>
          </button>
        </div>

        <div className="mt-2 flex gap-1.5" aria-label={`${game.hearts} hearts left`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <Heart key={i} size={20} className={i < game.hearts ? 'text-rose-400' : 'text-slate-600'} fill={i < game.hearts ? '#FB7185' : 'none'} />
          ))}
        </div>
        <p className="mt-2 text-[11px] font-bold text-amber-100/90 text-center">
          A ring with an arm is stuck. Turn a free ring so its opening lets arms go.
        </p>

        <div className="flex-1 min-h-0 w-full max-w-md flex items-center justify-center p-3">
          <RingBoard
            key={attempt}
            rows={game.rows}
            cols={game.cols}
            rings={game.rings}
            clasps={game.clasps}
            hintId={hintId}
            shake={shake}
            onTapRing={handleTap}
          />
        </div>

        <p className="h-4 mb-1 text-[11px] font-bold text-amber-100/90 text-center" role="status">
          {notice ?? ''}
        </p>

        <button id="rings-restart" type="button" onClick={() => void restart()} disabled={adBusy} className="flex flex-col items-center gap-1 pb-1">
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
                  <h2 className="text-3xl font-black text-amber-300 tracking-tight">UNLOCKED!</h2>
                  <p className="text-xs font-semibold text-teal-100/90 mt-1 mb-4">
                    Level {level} cleared · +{clearStats?.bonus ?? 30} ★
                  </p>
                  <button id="rings-next" onClick={() => startLevel(level + 1)} className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base">
                    NEXT LEVEL →
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-black text-white tracking-tight">Out of Hearts</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level}</p>
                  <button
                    onClick={() => void watchForHeart()}
                    disabled={adBusy}
                    className="aztlan-btn-gold w-full py-3.5 mb-2 rounded-full font-black text-base flex items-center justify-center gap-2"
                  >
                    <Play size={16} fill="currentColor" /> +1 HEART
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

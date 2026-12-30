/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows game screen. The board in progress is saved after every tap (useArrowStore), so
 * closing the app never loses the level, and it is saved again right before any ad opens.
 * Hint and +1 LIFE: a rewarded ad first, then the action. Restart and TRY AGAIN: an interstitial first
 * (app caps apply), then a fresh board. Out of lives: one rewarded extra life per
 * level. Interstitial only between levels, every arrow_interstitial_every levels (Remote Config).
 * Rewards are granted only when the ad reports a reward; if an ad fails, play simply continues.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Play, RotateCcw, Star } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { safeConfetti } from '../lib/safeConfetti';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { ArrowBoard, BlockedFlash, LeavingArrow, leaveDuration } from '../components/ArrowBoard';
import { generateLevel } from '../arrow/generator';
import { EXTREME_FROM_SIZE } from '../arrow/config';
import { ArrowGameState, START_LIVES, grantExtraLife, newGame, tapArrow, toSave } from '../arrow/game';
import { resumeOrStart } from '../arrow/session';
import { useArrowStore } from '../store/useArrowStore';
import { ArrowLevel } from '../arrow/types';
import { freeArrows } from '../arrow/rules';
import { pickArrow } from '../arrow/pick';
import { useBackHandler } from '../lib/backHandlers';
import { useGameStore } from '../store/useGameStore';
import { ProductEventName, getRemoteSwitches, logProductEvent, notifyLevelCompleted, preloadInterstitial, showArrowInterstitial, showRewardedAd } from '../lib/appServices';
import { ArrowTutorial } from '../components/ArrowTutorial';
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

/** Analytics: every Temple Arrows event carries the level and the lives left */
const logArrow = (name: ProductEventName, s: ArrowGameState, extra?: Record<string, string | number>) =>
  void logProductEvent(name, { level: s.level, lives_left: s.lives, ...extra });

interface ArrowScreenProps {
  onBack: () => void;
}

export const ArrowScreen: React.FC<ArrowScreenProps> = ({ onBack }) => {
  const { soundEnabled, soundVolume, hapticEnabled } = useGameStore();
  const storeLevel = useArrowStore((s) => s.level);
  const tutorialSeen = useArrowStore((s) => s.tutorialSeen);
  const [game, setGame] = useState<ArrowGameState | null>(null);
  const level = game?.level ?? storeLevel;
  const [leaving, setLeaving] = useState<LeavingArrow[]>([]);
  const [flash, setFlash] = useState<BlockedFlash | null>(null);
  const [hintId, setHintId] = useState<number | null>(null);
  const [popup, setPopup] = useState<'complete' | 'over' | null>(null);
  const popupTimer = useRef<number | undefined>(undefined);
  /** A rewarded or interstitial ad is open: ignore taps and buttons until it closes */
  const [adBusy, setAdBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [clearStats, setClearStats] = useState<{ stars: number; bonus: number; lives: number; isNewBest: boolean; isMilestone: boolean } | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const [interstitialEvery, setInterstitialEvery] = useState(10);
  // Latest board, for code that runs after an ad closes
  const gameRef = useRef<ArrowGameState | null>(null);
  gameRef.current = game;

  // Load a full-screen ad as soon as the mode opens, so Restart / Try Again have one ready
  useEffect(() => { void preloadInterstitial(); }, []);
  useEffect(() => { void getRemoteSwitches().then((sw) => setInterstitialEvery(Math.max(1, Math.round(sw.arrow_interstitial_every || 10)))); }, []);
  useEffect(() => () => { window.clearTimeout(popupTimer.current); window.clearTimeout(noticeTimer.current); }, []);

  const showNotice = (text: string) => {
    setNotice(text);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2600);
  };
  /** Write the board now, before an ad opens (the effect below also saves, but only after a render) */
  const saveNow = () => { const g = gameRef.current; if (g && g.status !== 'complete') useArrowStore.getState().saveBoard(toSave(g)); };

  /** Start the store's current level fresh (restart, retry, next level) */
  const startLevel = useCallback((fresh: boolean) => {
    window.clearTimeout(popupTimer.current);
    setPopup(null); setLeaving([]); setFlash(null); setHintId(null);
    setGame(null);
    // Build after the loading frame has painted, then prepare the following level
    window.setTimeout(() => {
      const { level: lv, save } = useArrowStore.getState();
      const { state, resumed } = fresh ? { state: newGame(getLevel(lv)), resumed: false } : resumeOrStart(save, lv, getLevel);
      setGame(state);
      if (!resumed) logArrow('arrow_level_start', state);
      prepareLevel(lv + 1);
    }, 30);
  }, []);

  // Opening the mode resumes the saved board if there is one
  useEffect(() => { startLevel(false); }, [startLevel]);

  // Save the board after every change (written at once, so it is safe before any ad opens)
  useEffect(() => {
    if (game) useArrowStore.getState().saveBoard(game.status === 'complete' ? null : toSave(game));
  }, [game]);


  const finishTutorial = () => useArrowStore.getState().markTutorialSeen();

  // Android Back: close the tutorial first, otherwise leave the mode (an ad handles Back itself)
  useBackHandler(true, () => { if (adBusy) return; if (!tutorialSeen) finishTutorial(); else onBack(); });

  const handleTap = useCallback((x: number, y: number) => {
    if (!game || game.status !== 'playing' || adBusy) return;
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
        const store = useArrowStore.getState();
        const prevBest = store.bestLevel;
        store.completeLevel();
        store.setLevelsSinceInterstitial(store.levelsSinceInterstitial + 1);
        logArrow('arrow_level_complete', state);
        // A level never cleared before counts like a new high score for the Play rating prompt
        const newBest = useArrowStore.getState().bestLevel > prevBest;
        const livesLeft = Math.max(1, state.lives);
        const starsEarned = livesLeft >= START_LIVES ? 3 : livesLeft === 2 ? 2 : 1;
        const bonusStars = starsEarned * 10;
        const isMilestone = state.level % 5 === 0;
        usePlayerStore.getState().addStars(bonusStars);
        setClearStats({ stars: starsEarned, bonus: bonusStars, lives: livesLeft, isNewBest: newBest, isMilestone });
        popupTimer.current = window.setTimeout(() => {
          setPopup('complete');
          playEffectAudio('new_record', soundEnabled, soundVolume);
          safeConfetti({
            particleCount: isMilestone ? 90 : 55,
            spread: 75,
            origin: { y: 0.52 },
            colors: ['#F5C443', '#2DD4BF', '#38B6F6', '#F02E2E', '#55D43C', '#C042F5'],
          });
          // Play's in-app rating card, over the "Temple Cleared!" popup (the app's review rules decide)
          void notifyLevelCompleted(newBest);
        }, leaveDuration(outcome.arrow, state.size) + 150);
      }
    } else {
      setFlash({ arrowId: outcome.arrow.id, blockerId: outcome.blockerId, start: performance.now() });
      playEffectAudio('invalid', soundEnabled, soundVolume);
      triggerEffectHaptic([40, 30, 60], hapticEnabled);
      if (state.status === 'over') {
        logArrow('arrow_level_fail', state);
        // Out of lives: the popup offers +1 LIFE (rewarded ad) or TRY AGAIN (interstitial first)
        popupTimer.current = window.setTimeout(() => {
          setPopup('over');
          playEffectAudio('game_over', soundEnabled, soundVolume);
        }, 550);
      }
    }
  }, [game, adBusy, soundEnabled, soundVolume, hapticEnabled]);

  const handleLeft = useCallback((id: number) => setLeaving((l) => l.filter((x) => x.arrow.id !== id)), []);

  /** Light up an arrow that can leave right now */
  const highlightFree = (): boolean => {
    const g = gameRef.current;
    if (!g || g.status !== 'playing') return false;
    const free = freeArrows(g.arrows, g.size);
    if (!free.length) return false;
    setHintId(free[0].id);
    return true;
  };

  const showHint = async () => {
    if (!game || game.status !== 'playing' || adBusy) return;
    if (hintId !== null) return; // a hint is already showing
    if (!freeArrows(game.arrows, game.size).length) return;
    // Every hint: the rewarded ad first, the hint only when the ad pays out
    saveNow();
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_hint');
    setAdBusy(false);
    if (!rewarded) { showNotice('No video right now. Try again in a moment.'); return; }
    if (highlightFree() && gameRef.current) logArrow('arrow_hint_used', gameRef.current, { kind: 'ad' });
  };

  /** Restart: an interstitial first (the app's caps decide; no ad just restarts), then a fresh board */
  const restartLevel = async () => {
    if (adBusy) return;
    saveNow();
    setAdBusy(true);
    const shown = await showArrowInterstitial();
    setAdBusy(false);
    if (shown) useArrowStore.getState().setLevelsSinceInterstitial(0);
    startLevel(true);
  };

  /** Out of lives: one extra life per level for a rewarded ad */
  const watchForLife = async () => {
    const g = gameRef.current;
    if (!g || g.status !== 'over' || g.extraLifeUsed || adBusy) return;
    saveNow();
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_life');
    setAdBusy(false);
    if (!rewarded) { showNotice('No video right now. Try again in a moment.'); return; }
    const cur = gameRef.current;
    if (!cur) return;
    setGame(grantExtraLife(cur));
    setPopup(null);
  };

  /** Next level, with an interstitial first after every 10 cleared levels (Remote Config; never during play) */
  const nextLevel = async () => {
    if (adBusy) return;
    const store = useArrowStore.getState();
    if (store.levelsSinceInterstitial >= interstitialEvery) {
      setAdBusy(true);
      const shown = await showArrowInterstitial(); // no ad ready just skips it
      setAdBusy(false);
      if (shown) store.setLevelsSinceInterstitial(0);
    }
    startLevel(true);
  };

  const playBgSrc = useThemeBackdropSrc('play');

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1A0E2E' }}>
      {/* Theme-consistent background matching Home & Classic Play */}
      <img
        src={playBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(20,10,8,0.12) 0%, rgba(16,8,28,0.44) 100%)' }}
      />
      <ThemeAtmosphere />
      <div className="relative z-10 flex flex-col items-center h-full px-3 pt-safe pb-3 overflow-hidden">
        {/* Top bar: back, level, lives */}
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
            {game && game.size >= EXTREME_FROM_SIZE ? (
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-red-400">Extreme</p>
            ) : (
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/90">Temple Arrows</p>
            )}
            <p className="text-lg font-black text-white leading-tight">Level {level}</p>
          </div>
          <div className="flex items-center gap-1" aria-label={`${game?.lives ?? START_LIVES} lives left`}>
            {Array.from({ length: START_LIVES }, (_, i) => (
              <img key={i} src={lifeIcon} alt="" className="w-8 h-8 rounded-full border border-amber-300/60 transition-all"
                style={{ opacity: game && i < game.lives ? 1 : 0.22, filter: game && i < game.lives ? 'none' : 'grayscale(1)' }} />
            ))}
          </div>
        </div>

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

        <p className="h-4 mb-1 text-[11px] font-bold text-amber-100/90" role="status">{notice ?? ''}</p>

        {/* Bottom bar: hint, restart */}
        <div className="w-full max-w-md flex items-center justify-center gap-6 pb-1">
          <button onClick={() => void showHint()} disabled={adBusy} className="relative flex flex-col items-center gap-1" aria-label="Hint, watch a video">
            <img src={hintIcon} alt="" className="w-14 h-14 rounded-full shadow-[0_0_16px_rgba(94,234,212,0.35)]" />
            <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-amber-400 text-slate-900 text-[11px] font-black flex items-center justify-center border-2 border-slate-900">
              <Play size={11} fill="currentColor" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Hint</span>
          </button>
          <button onClick={() => void restartLevel()} disabled={adBusy} className="flex flex-col items-center gap-1" aria-label="Restart level">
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
                  <div className="relative w-28 h-28 mx-auto -mt-10 mb-1">
                    <motion.img
                      src={victoryArt}
                      alt=""
                      initial={{ scale: 0.5, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                      className="w-full h-full rounded-full border-2 border-amber-300 shadow-[0_0_28px_rgba(245,196,67,0.55)]"
                    />
                    {(clearStats?.isMilestone || clearStats?.isNewBest) && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 text-[#052E26] text-[9px] font-black uppercase tracking-[0.14em] shadow">
                        {clearStats.isMilestone ? `★ MILESTONE LV ${level}` : '🏆 NEW BEST'}
                      </span>
                    )}
                  </div>

                  {/* Animated 1–3 Star Rating */}
                  <div className="flex items-center justify-center gap-2 mt-3 mb-1">
                    {[1, 2, 3].map((i) => {
                      const earned = (clearStats?.stars ?? 3) >= i;
                      return (
                        <motion.div
                          key={i}
                          initial={{ scale: 0, rotate: -25 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ delay: 0.12 * i, type: 'spring', stiffness: 320, damping: 14 }}
                          className={i === 2 ? '-mt-2' : undefined}
                        >
                          <Star
                            size={i === 2 ? 36 : 28}
                            className={earned ? 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]' : 'text-slate-600'}
                            fill={earned ? '#FCD34D' : 'none'}
                            strokeWidth={2}
                          />
                        </motion.div>
                      );
                    })}
                  </div>

                  <h2 className="text-3xl font-black text-amber-300 tracking-tight leading-tight">
                    {(clearStats?.stars ?? 3) === 3 ? 'FLAWLESS!' : clearStats?.stars === 2 ? 'AWESOME!' : 'CLUTCH CLEAR!'}
                  </h2>
                  <p className="text-xs font-semibold text-teal-100/90 mt-0.5">
                    {(clearStats?.stars ?? 3) === 3
                      ? 'Perfect run — zero mistakes!'
                      : clearStats?.stars === 2
                        ? 'Sharp eyes, temple master!'
                        : 'You conquered the temple!'}
                  </p>

                  {/* Challenge Stats & Star Reward Strip */}
                  <div className="grid grid-cols-3 gap-2 my-4">
                    <div className="rounded-xl bg-black/35 border border-amber-300/25 py-2 px-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Level</p>
                      <p className="text-sm font-black text-white tabular-nums">{level}</p>
                    </div>
                    <div className="rounded-xl bg-black/35 border border-amber-300/25 py-2 px-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Lives</p>
                      <p className="text-sm font-black text-rose-300 tabular-nums">{clearStats?.lives ?? START_LIVES}/{START_LIVES}</p>
                    </div>
                    <div className="rounded-xl bg-amber-400/15 border border-amber-300/50 py-2 px-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">Reward</p>
                      <p className="text-sm font-black text-amber-200 tabular-nums">+{clearStats?.bonus ?? 30} ★</p>
                    </div>
                  </div>

                  <button onClick={() => void nextLevel()} disabled={adBusy} className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base shadow-[0_6px_20px_rgba(245,196,67,0.4)]">
                    NEXT LEVEL →
                  </button>
                </>
              ) : (
                <>
                  <img src={lifeIcon} alt="" className="w-24 h-24 mx-auto mb-2 rounded-full grayscale" />
                  <h2 className="text-3xl font-black text-white tracking-tight">Out of Lives</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level}</p>
                  {game && !game.extraLifeUsed && (
                    <button onClick={() => void watchForLife()} disabled={adBusy} className="aztlan-btn-gold w-full py-3.5 mb-2 rounded-full font-black text-base flex items-center justify-center gap-2">
                      <Play size={16} fill="currentColor" /> +1 LIFE
                    </button>
                  )}
                  <button onClick={() => void restartLevel()} disabled={adBusy}
                    className={game && !game.extraLifeUsed ? 'w-full py-3 rounded-full font-black text-sm border-2 border-amber-300/60 text-amber-200' : 'aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base'}>
                    TRY AGAIN
                  </button>
                  {notice && <p className="mt-2 text-[11px] font-bold text-amber-100/90">{notice}</p>}
                </>
              )}
              <button onClick={onBack} className="mt-3 text-xs font-bold text-slate-300 underline underline-offset-2">Back</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First visit: the 3-step tutorial */}
      <AnimatePresence>{!tutorialSeen && <ArrowTutorial onDone={finishTutorial} />}</AnimatePresence>
    </div>
  );
};

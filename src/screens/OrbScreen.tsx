/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, Lightbulb, Play, RotateCcw, Star, Undo2 } from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { OrbBoard } from '../components/OrbBoard';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { preloadInterstitial, showArrowInterstitial, showRewardedAd } from '../lib/appServices';
import { useBackHandler } from '../lib/backHandlers';
import { playEffectAudio, triggerEffectHaptic } from '../lib/effectsRegistry';
import { safeConfetti } from '../lib/safeConfetti';
import { addExtraTube, canMove, isTubeDone, Move, moveOrb, newGame, OrbGameState, undoMove } from '../orbs/game';
import { generateLevel, GENERATOR_VERSION } from '../orbs/generator';
import { solve } from '../orbs/solver';
import { useGameStore } from '../store/useGameStore';
import { useOrbStore } from '../store/useOrbStore';
import { usePlayerStore } from '../store/usePlayerStore';
import hintIcon from '../assets/art/arrow_hint.jpg';
import victoryArt from '../assets/art/orbs_victory.jpg';

interface OrbScreenProps {
  onBack: () => void;
}

interface ClearStats {
  stars: number;
  bonus: number;
  moves: number;
}

function loadLevelState(level: number, fresh: boolean): OrbGameState {
  const store = useOrbStore.getState();
  if (!fresh && store.saved && store.saved.level === level && store.saved.generatorVersion === GENERATOR_VERSION) {
    return store.saved;
  }
  const state = newGame(level, generateLevel(level), GENERATOR_VERSION);
  store.setSaved(state);
  return state;
}

export const OrbScreen: React.FC<OrbScreenProps> = ({ onBack }) => {
  const [game, setGame] = useState<OrbGameState>(() => loadLevelState(useOrbStore.getState().level, false));
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [landed, setLanded] = useState<{ tube: number; nonce: number } | null>(null);
  const [invalidTube, setInvalidTube] = useState<{ tube: number; nonce: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [clearStats, setClearStats] = useState<ClearStats | null>(null);
  const [showPopup, setShowPopup] = useState(false);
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

  // The popup follows the game status (also after reopening), after the last orb has landed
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

  const commit = (next: OrbGameState) => {
    setGame(next);
    setSelected(null);
    setHint(null);
    if (next.status !== 'complete') useOrbStore.getState().setSaved(next);
  };

  const tapTube = (index: number) => {
    if (adBusy || game.status !== 'playing') return;
    if (selected === null) {
      if (game.tubes[index].length > 0) {
        setSelected(index);
        triggerEffectHaptic(8, hapticEnabled);
      }
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    if (!canMove(game.tubes, selected, index)) {
      // If tube has orbs and isn't full, switch selection; otherwise shake & play invalid feedback
      if (game.tubes[index].length > 0 && game.tubes[index].length < 4) {
        setSelected(index);
        triggerEffectHaptic(8, hapticEnabled);
      } else {
        setInvalidTube({ tube: index, nonce: Date.now() });
        playEffectAudio('invalid', soundEnabled, soundVolume);
        triggerEffectHaptic([30, 25, 40], hapticEnabled);
      }
      return;
    }
    const next = moveOrb(game, selected, index);
    setLanded({ tube: index, nonce: next.history.length + next.undos * 10000 });
    commit(next);
    if (next.status === 'complete') {
      const stars = next.undos === 0 && !next.extraTubeUsed ? 3 : next.undos <= 3 ? 2 : 1;
      const bonus = stars * 10;
      setClearStats({ stars, bonus, moves: next.history.length });
      usePlayerStore.getState().addStars(bonus);
      useOrbStore.getState().advanceLevel(next.level);
      playEffectAudio('new_record', soundEnabled, soundVolume);
      triggerEffectHaptic([18, 30, 28], hapticEnabled);
    } else if (isTubeDone(next.tubes[index])) {
      playEffectAudio('combo', soundEnabled, soundVolume);
      triggerEffectHaptic([14, 24, 18], hapticEnabled);
      void safeConfetti({ particleCount: 28, spread: 48, origin: { y: 0.55 } });
    } else if (next.status === 'stuck') {
      playEffectAudio('game_over', soundEnabled, soundVolume);
      triggerEffectHaptic([40, 30, 60], hapticEnabled);
    } else {
      playEffectAudio('place', soundEnabled, soundVolume);
      triggerEffectHaptic(12, hapticEnabled);
    }
  };

  const undo = () => {
    if (adBusy) return;
    setLanded(null);
    commit(undoMove(game));
  };

  const showHint = async () => {
    if (adBusy || game.status !== 'playing') return;
    // Solve before offering the video, so no one watches an ad for a board that cannot be finished
    const plan = solve(game.tubes);
    if (!plan || plan.length === 0) {
      showNotice('No way to finish from here. Try Undo or Restart.');
      return;
    }
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_hint');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    setSelected(null);
    setHint(plan[0]);
    showNotice('Move an orb between the glowing tubes!');
  };

  const watchForTube = async () => {
    if (adBusy || game.extraTubeUsed || game.status === 'complete') return;
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_life');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    commit(addExtraTube(game));
    showNotice('+1 tube unlocked!');
  };

  const startLevel = (target: number) => {
    const next = loadLevelState(target, true);
    setGame(next);
    setSelected(null);
    setHint(null);
    setLanded(null);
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

  const controls = [
    {
      id: 'orbs-undo',
      label: 'Undo',
      onClick: undo,
      disabled: game.history.length === 0 || game.status === 'complete',
      icon: <Undo2 size={24} className="text-amber-300" />,
    },
    {
      id: 'orbs-add-tube',
      label: '+1 Tube',
      onClick: () => void watchForTube(),
      disabled: game.extraTubeUsed || game.status === 'complete',
      icon: <Play size={22} className="text-amber-300" fill="currentColor" />,
    },
    {
      id: 'orbs-restart',
      label: 'Restart',
      onClick: () => void restart(),
      disabled: false,
      icon: <RotateCcw size={24} className="text-amber-300" />,
    },
  ];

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
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(20,10,8,0.12) 0%, rgba(16,8,28,0.48) 100%)' }}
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
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/90">Temple Orbs</p>
            <p className="text-lg font-black text-white leading-tight">Level {level}</p>
          </div>
          <button
            type="button"
            id="orbs-hint"
            onClick={() => void showHint()}
            disabled={adBusy}
            aria-label="Hint, watch a video"
            className="relative"
          >
            <img src={hintIcon} alt="" className="w-11 h-11 rounded-full shadow-[0_0_16px_rgba(94,234,212,0.35)]" />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center border-2 border-slate-900">
              <Lightbulb size={10} />
            </span>
          </button>
        </div>

        <p className="mt-3 text-[11px] font-bold text-amber-100/90 text-center">
          Tap a tube, then tap another. Get one colour in each tube.
        </p>

        <div className="flex-1 min-h-0 w-full max-w-md flex items-center justify-center">
          <OrbBoard tubes={game.tubes} selected={selected} hint={hint} landed={landed} invalidTube={invalidTube} onTapTube={tapTube} />
        </div>

        <p className="h-4 mb-1 text-[11px] font-bold text-amber-100/90 text-center" role="status">
          {notice ?? ''}
        </p>

        <div className="w-full max-w-md flex items-center justify-center gap-6 pb-1">
          {controls.map((c) => (
            <button
              key={c.id}
              id={c.id}
              type="button"
              onClick={c.onClick}
              disabled={c.disabled || adBusy}
              className="flex flex-col items-center gap-1 disabled:opacity-40"
            >
              <span className="w-14 h-14 rounded-full aztlan-card-gold flex items-center justify-center">{c.icon}</span>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showPopup && game.status !== 'playing' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="aztlan-card-gold w-full max-w-xs rounded-[2rem] p-6 text-center"
            >
              {game.status === 'complete' ? (
                <>
                  <img
                    src={victoryArt}
                    alt=""
                    className="w-28 h-28 mx-auto -mt-10 rounded-full border-2 border-amber-300 shadow-[0_0_28px_rgba(245,196,67,0.55)]"
                  />
                  <div className="flex items-center justify-center gap-2 mt-3 mb-1">
                    {[1, 2, 3].map((i) => (
                      <Star
                        key={i}
                        size={i === 2 ? 36 : 28}
                        className={(clearStats?.stars ?? 3) >= i ? 'text-amber-300' : 'text-slate-600'}
                        fill={(clearStats?.stars ?? 3) >= i ? '#FCD34D' : 'none'}
                      />
                    ))}
                  </div>
                  <h2 className="text-3xl font-black text-amber-300 tracking-tight">SORTED!</h2>
                  <p className="text-xs font-semibold text-teal-100/90 mt-1 mb-4">
                    Level {level} in {clearStats?.moves ?? game.history.length} moves · +{clearStats?.bonus ?? 30} ★
                  </p>
                  <button
                    id="orbs-next"
                    onClick={() => startLevel(level + 1)}
                    className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base"
                  >
                    NEXT LEVEL →
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-black text-white tracking-tight">No Moves</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level}</p>
                  {!game.extraTubeUsed && (
                    <button
                      onClick={() => void watchForTube()}
                      disabled={adBusy}
                      className="aztlan-btn-gold w-full py-3.5 mb-2 rounded-full font-black text-base flex items-center justify-center gap-2"
                    >
                      <Play size={16} fill="currentColor" /> +1 TUBE
                    </button>
                  )}
                  {game.history.length > 0 && (
                    <button
                      onClick={undo}
                      disabled={adBusy}
                      className="w-full py-3 mb-2 rounded-full bg-white/10 border border-white/20 text-white font-black text-sm"
                    >
                      UNDO
                    </button>
                  )}
                  <button
                    onClick={() => void restart()}
                    disabled={adBusy}
                    className="w-full py-3 rounded-full bg-white/10 border border-white/20 text-white font-black text-sm"
                  >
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

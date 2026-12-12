/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { RotateCcw, Home, Share2, Star, Zap, Target, LayoutGrid, Play, ShieldOff } from 'lucide-react';
import { MagicSunburstRays } from '../components/GameVectors';
import { useGameStore } from '../store/useGameStore';
import { safeConfetti as confetti } from '../lib/safeConfetti';
import { useThemeStore } from '../store/useThemeStore';
import { usePlayerStore, getRankForXP, getNextRank, xpForScore } from '../store/usePlayerStore';
import { shareScore } from '../lib/shareCard';
import {
  AdsStateSnapshot,
  HouseAdItem,
  getAdsState,
  hideNativeAdSlot,
  logProductEvent,
  markDailyChallengeCompleted,
  onAdsStateUpdated,
  pickHouseAd,
  showGameOverInterstitial,
  showNativeAdSlot,
  showRewardedAd,
} from '../lib/appServices';
import { HouseAdCard } from '../components/HouseAdCard';

interface GameOverScreenProps {
  onRestart: () => void;
  onHome: () => void;
}

function getStarRating(score: number, difficulty: string): number {
  const thresholds: Record<string, [number, number, number]> = {
    easy:   [200,  600,  1200],
    medium: [400,  1000, 2500],
    hard:   [800,  2000, 4500],
  };
  const [one, two, three] = thresholds[difficulty] ?? [400, 1000, 2500];
  if (score >= three) return 3;
  if (score >= two) return 2;
  if (score >= one) return 1;
  return 0;
}

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string | number; accent?: boolean }> = ({
  icon, label, value, accent
}) => (
  <div className="aztlan-card flex flex-col items-center gap-1 p-3 rounded-2xl border border-amber-400/20">
    <div className={`${accent ? 'text-amber-400' : 'text-amber-300/75'}`}>{icon}</div>
    <span className={`text-xl font-black ${accent ? 'text-amber-300' : 'text-white'}`}>{value}</span>
    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest text-center">{label}</span>
  </div>
);

export const GameOverScreen: React.FC<GameOverScreenProps> = ({ onRestart, onHome }) => {
  const {
    score,
    highScore,
    difficulty,
    blocksPlaced,
    totalLinesCleared,
    maxCombo,
    gridSize,
    isDailyChallenge,
    journeyLevel,
    completeDailyChallenge,
    hasUsedAdContinue,
    continueGameAfterAd,
  } = useGameStore();
  const { currentTheme } = useThemeStore();
  const { xp, addXP, addStats } = usePlayerStore();
  const [adsState, setAdsState] = useState<AdsStateSnapshot | null>(null);
  const [nativeLoaded, setNativeLoaded] = useState(false);
  const [houseAd, setHouseAd] = useState<HouseAdItem | null>(null);
  const [rewardBusy, setRewardBusy] = useState<string | null>(null);
  const nativeSlotRef = useRef<HTMLDivElement>(null);
  const isNewBest = score >= highScore && score > 0;
  const stars = getStarRating(score, difficulty);
  const rank = getRankForXP(xp);
  const nextRank = getNextRank(xp);

  // Award XP, log product analytics, and show post-Game-Over interstitial (after screen has shown)
  useEffect(() => {
    const earned = xpForScore(score, maxCombo, difficulty);
    addXP(earned);
    addStats(blocksPlaced, 1); // blocks placed this game, +1 game played

    const mode = isDailyChallenge ? 'daily' : journeyLevel ? 'journey' : useGameStore.getState().gameMode;
    if (isDailyChallenge) {
      completeDailyChallenge();
      void markDailyChallengeCompleted();
      void logProductEvent('level_completed', { level: 1, mode: 'daily' });
    } else if ((mode === 'classic' || mode === 'sudoku') && isNewBest) {
      void logProductEvent('level_completed', {
        level: Math.max(1, totalLinesCleared),
        mode: 'classic',
      });
    }
    void logProductEvent('game_over', { score, mode });
    if (isNewBest) {
      void logProductEvent('high_score', { score, mode });
    }

    void getAdsState().then(setAdsState);
    let unsub: (() => void) | undefined;
    void onAdsStateUpdated(setAdsState).then((fn) => {
      unsub = fn;
    });

    // Interstitial shows strictly after Game Over screen has appeared
    const interstitialTimer = setTimeout(() => {
      void showGameOverInterstitial();
    }, 750);

    return () => {
      clearTimeout(interstitialTimer);
      unsub?.();
      void hideNativeAdSlot();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Anchor Native Ad card below the score when eligible, falling back to House Ad when needed
  useEffect(() => {
    if (!adsState) {
      return;
    }
    if (!adsState.canShowNative) {
      setNativeLoaded(false);
      void hideNativeAdSlot();
      void pickHouseAd(false, 'game_over').then(setHouseAd);
      return;
    }

    let resizeTimer: number | undefined;
    const positionNativeAd = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const el = nativeSlotRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0) {
          void showNativeAdSlot({
            left: Math.round(rect.left),
            top: Math.round(rect.top),
            width: Math.round(rect.width),
            height: 88,
          }).then((loaded) => {
            setNativeLoaded(loaded);
            if (loaded) {
              setHouseAd(null);
            } else {
              void pickHouseAd(false, 'game_over').then(setHouseAd);
            }
          });
        }
      }, 350);
    };

    positionNativeAd();
    window.addEventListener('resize', positionNativeAd);
    window.addEventListener('orientationchange', positionNativeAd);

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', positionNativeAd);
      window.removeEventListener('orientationchange', positionNativeAd);
    };
  }, [adsState]);

  const handleRewardContinue = async () => {
    if (rewardBusy || hasUsedAdContinue) return;
    setRewardBusy('continue');
    const { rewarded } = await showRewardedAd('continue_game');
    setRewardBusy(null);
    if (rewarded) {
      void hideNativeAdSlot();
      continueGameAfterAd();
    }
  };

  const handleRewardAdFree = async () => {
    if (rewardBusy) return;
    setRewardBusy('adfree');
    await showRewardedAd('no_ads_24h');
    setRewardBusy(null);
  };

  const handleShare = async () => {
    await shareScore({
      score, highScore, stars,
      gridSize,
      difficulty,
      combo: maxCombo,
      theme: currentTheme,
    });
  };

  useEffect(() => {
    if (isNewBest) {
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
      const colors = currentTheme.blockColors ?? ['#FF5252', '#448AFF', '#FFD740', '#69F0AE', '#E040FB'];
      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);
        const particleCount = 50 * (timeLeft / duration);
        confetti({ ...defaults, particleCount, colors, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, colors, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);
      return () => clearInterval(interval);
    }
  }, [isNewBest, currentTheme]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="aztlan-card-gold w-full max-w-[92vw] sm:max-w-sm rounded-[2.2rem] overflow-hidden"
      >
        <div className="p-6 text-center relative overflow-hidden">
          {isNewBest && (
            <div className="absolute -top-14 left-1/2 -translate-x-1/2 opacity-80 pointer-events-none">
              <MagicSunburstRays size={260} />
            </div>
          )}
          {/* Trophy / Crown icon */}
          <motion.div
            initial={{ y: -20, opacity: 0, scale: 0 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 300 }}
            className="relative z-10 inline-flex p-1.5 rounded-full mb-2 border-2 border-amber-400/70 bg-amber-500/15"
          >
            <img
              src={isNewBest ? '/assets/game/crown.jpg' : '/assets/game/trophy.jpg'}
              alt={isNewBest ? 'New Best Crown' : 'Trophy'}
              className="w-16 h-16 rounded-full object-cover"
            />
          </motion.div>

          <h2 className="relative z-10 text-3xl font-black italic text-amber-300 mb-1 tracking-tight">
            {isNewBest ? 'NEW BEST!' : 'GAME OVER'}
          </h2>

          {/* Star Rating */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 300 }}
            className="flex items-center justify-center gap-1 mb-4"
          >
            {[1, 2, 3].map((s) => (
              <motion.div
                key={s}
                initial={{ rotate: -30, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ delay: 0.3 + s * 0.1, type: 'spring', stiffness: 400 }}
              >
                <Star
                  size={26}
                  className={s <= stars ? 'text-amber-400' : 'text-slate-700'}
                  fill={s <= stars ? 'currentColor' : 'none'}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Main Scores */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="aztlan-card p-3.5 rounded-2xl border border-amber-400/20">
              <span className="block text-[9px] font-black uppercase tracking-widest text-amber-300/75 mb-1">SCORE</span>
              <span className="text-2xl font-black text-white">{score.toLocaleString()}</span>
            </div>
            <div className="aztlan-card p-3.5 rounded-2xl border border-amber-400/20">
              <span className="block text-[9px] font-black uppercase tracking-widest text-amber-300/75 mb-1">BEST</span>
              <span className="text-2xl font-black text-amber-300">
                {highScore.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Session Stats */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <StatCard icon={<LayoutGrid size={16} />} label="Blocks" value={blocksPlaced} />
            <StatCard icon={<Target size={16} />} label="Lines" value={totalLinesCleared} />
            <StatCard icon={<Zap size={16} />} label="Max Combo" value={`${maxCombo}x`} accent={maxCombo >= 3} />
          </div>

          {/* Native Ad or House Ad fallback slot — below score & stats, separated from Play Again */}
          {adsState?.canShowNative && (
            <div
              ref={nativeSlotRef}
              className="w-full mb-5 rounded-2xl overflow-hidden"
              style={{ minHeight: nativeLoaded ? 88 : 1 }}
            />
          )}
          {!nativeLoaded && houseAd && (
            <div className="w-full mb-5">
              <HouseAdCard item={houseAd} placement="game_over" />
            </div>
          )}

          {/* XP / Rank bar */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="aztlan-card p-3 rounded-2xl border border-white/10 mb-5"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-lg">{rank.emoji}</span>
                <span className="font-black text-white text-sm">{rank.title}</span>
              </div>
              <span className="text-[10px] font-bold text-amber-300">{xp.toLocaleString()} XP</span>
            </div>
            <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: nextRank ? `${Math.min(100, ((xp - rank.minXP) / (nextRank.minXP - rank.minXP)) * 100)}%` : '100%' }}
                transition={{ duration: 1, delay: 0.6, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200"
              />
            </div>
            {nextRank && (
              <p className="text-[9px] text-slate-400 mt-1 text-right">
                {(nextRank.minXP - xp).toLocaleString()} XP to {nextRank.emoji} {nextRank.title}
              </p>
            )}
          </motion.div>

          {/* Buttons: Big Animated Watch Ad CTA first, smaller compact secondary controls below */}
          <div className="flex flex-col gap-2.5">
            {adsState?.canShowRewarded && !hasUsedAdContinue && (
              <motion.button
                whileTap={{ scale: 0.96 }}
                disabled={rewardBusy !== null}
                onClick={() => void handleRewardContinue()}
                className="aztlan-watch-ad-btn flex items-center justify-center gap-3 w-full py-4 px-5 rounded-full font-black text-base uppercase tracking-wide disabled:opacity-60"
              >
                <span className="w-8 h-8 rounded-full bg-[#06281E]/20 border border-[#06281E]/30 flex items-center justify-center flex-shrink-0">
                  <Play size={16} fill="#06281E" className="ml-0.5" />
                </span>
                <span>{rewardBusy === 'continue' ? 'LOADING AD...' : 'WATCH AD • CONTINUE GAME'}</span>
              </motion.button>
            )}

            {adsState?.canShowRewarded && !adsState.adFreeActive && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={rewardBusy !== null}
                onClick={() => void handleRewardAdFree()}
                className="aztlan-btn-gold flex items-center justify-center gap-2 w-full py-3 rounded-full font-black text-xs uppercase tracking-wider disabled:opacity-60"
              >
                <ShieldOff size={14} />
                {rewardBusy === 'adfree' ? 'LOADING AD...' : 'WATCH AD • 24H AD-FREE PASS'}
              </motion.button>
            )}

            <div className="grid grid-cols-3 gap-2 pt-1">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onRestart}
                className="aztlan-card flex items-center justify-center gap-1.5 py-2.5 text-white rounded-full font-bold text-[11px] uppercase tracking-wider border border-white/15"
              >
                <RotateCcw size={13} />
                RETRY
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onHome}
                className="aztlan-card flex items-center justify-center gap-1.5 py-2.5 text-slate-300 rounded-full font-bold border border-white/10 text-[11px] uppercase tracking-wider"
              >
                <Home size={13} />
                HOME
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={handleShare}
                className="aztlan-card flex items-center justify-center gap-1.5 py-2.5 text-slate-300 rounded-full font-bold border border-white/10 text-[11px] uppercase tracking-wider"
              >
                <Share2 size={13} />
                SHARE
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

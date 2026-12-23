/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Target, CheckCircle, Lock, Star, Zap, Play, Gift } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { AdsStateSnapshot, getAdsState, onAdsStateUpdated, showRewardedAd } from '../lib/appServices';
import { safeConfetti as confetti } from '../lib/safeConfetti';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';

const getResetTime = () => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diff = tomorrow.getTime() - now.getTime();
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${h}h ${m}m`;
};

export const QuestsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { quests, dailyAdsWatchedDate, dailyAdsWatchedCount, dailyAdUnlockTokens } = usePlayerStore();
  const [resetTime, setResetTime] = useState(getResetTime());
  const [adsState, setAdsState] = useState<AdsStateSnapshot | null>(null);
  const [adBusy, setAdBusy] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const todayAds = dailyAdsWatchedDate === today ? (dailyAdsWatchedCount ?? 0) : 0;
  const clampedAds = Math.min(10, todayAds);

  useEffect(() => {
    void getAdsState().then(setAdsState);
    let unsub: (() => void) | undefined;
    void onAdsStateUpdated(setAdsState).then((fn) => {
      unsub = fn;
    });
    return () => unsub?.();
  }, []);

  const handleWatchDailyAd = async () => {
    if (adBusy || !adsState?.canShowRewarded) return;
    setAdBusy(true);
    try {
      const { rewarded } = await showRewardedAd('extra_hint');
      if (rewarded) {
        confetti({
          particleCount: 45,
          spread: 70,
          origin: { y: 0.45 },
          colors: ['#F5C443', '#34D399', '#A855F7'],
          disableForReducedMotion: true,
        });
      }
    } finally {
      setAdBusy(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setResetTime(getResetTime()), 60000);
    return () => clearInterval(timer);
  }, []);

  const completedCount = quests.filter(q => q.completed).length;

  const triggerConfetti = (e: React.MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;
    confetti({
      particleCount: 40,
      spread: 70,
      origin: { x, y },
      colors: ['#4ade80', '#22c55e', '#16a34a', '#facc15'],
      disableForReducedMotion: true
    });
  };

  return (
    <AztlanBackdrop>
      <div className="flex flex-col h-full py-5 px-5 relative safe-area-inset overflow-hidden">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md mx-auto relative z-10 flex flex-col h-full"
        >
          {/* Header */}
          <div className="flex flex-col mb-8 mt-2">
            <div className="flex justify-between items-center w-full mb-4">
              <TempleIconBtn onClick={onBack} ariaLabel="Back">
                <ChevronLeft size={22} className="text-amber-300" />
              </TempleIconBtn>
            <div className="aztlan-card-gold px-4 py-2 rounded-full flex items-center gap-2">
              <Zap size={14} className="text-amber-300" />
              <span className="text-xs font-black tracking-wide text-amber-100">Resets in {resetTime}</span>
            </div>
          </div>
          
          <div className="text-center mt-2">
            <h1 className="text-4xl font-black italic text-amber-300 tracking-tight uppercase">
              CHAMBER TRIALS
            </h1>
            <p className="text-sm font-bold mt-2 text-amber-200/75">
              <span className="text-amber-300">{completedCount}</span> of {quests.length} Completed
            </p>
          </div>
        </div>

        {/* Quests List */}
        <div className="space-y-5 pb-10 flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {/* Daily 10-Ad Free Theme/Skin/Board Unlock Card */}
          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="aztlan-card-gold relative p-5 rounded-[2rem] overflow-hidden border border-amber-400/60"
          >
            <div className="flex justify-between items-start mb-4 gap-3">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-amber-400/20 border border-amber-400/50 text-amber-300 flex items-center justify-center">
                  <Gift size={24} />
                </div>
                <div>
                  <h3 className="font-black text-base tracking-tight text-white">
                    Watch 10 Ads Today
                  </h3>
                  <p className="text-xs font-bold text-amber-200/80 mt-0.5">
                    Unlock ANY Theme, Block Skin, or Board Style FREE!
                  </p>
                </div>
              </div>
              {dailyAdUnlockTokens > 0 && (
                <span className="px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/60 text-[10px] font-black uppercase text-emerald-200 flex-shrink-0">
                  {dailyAdUnlockTokens} Ready!
                </span>
              )}
            </div>

            <div className="mb-3.5">
              <div className="flex justify-between text-xs font-black mb-1.5 px-1">
                <span className="uppercase tracking-wider text-[10px] text-amber-200/70">Daily Progress</span>
                <span className={clampedAds >= 10 ? 'text-emerald-300' : 'text-amber-300'}>
                  {clampedAds} / 10 Ads
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full overflow-hidden bg-[#120624]/80 border border-amber-400/35">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-400 to-emerald-400"
                  style={{ width: `${Math.min(100, (clampedAds / 10) * 100)}%` }}
                />
              </div>
            </div>

            {dailyAdUnlockTokens > 0 ? (
              <div className="w-full py-2.5 px-4 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-center text-xs font-black uppercase tracking-wider text-emerald-200">
                Open Themes on Home to Unlock Any Item Free!
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleWatchDailyAd()}
                disabled={adBusy || !adsState?.canShowRewarded}
                className="aztlan-watch-ad-btn w-full py-3 px-4 rounded-full font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Play size={13} fill="#06281E" />
                <span>{adBusy ? 'LOADING AD...' : adsState?.canShowRewarded ? `WATCH AD (${clampedAds}/10)` : 'AD NOT READY YET'}</span>
              </button>
            )}
          </motion.div>

          <AnimatePresence>
            {quests.map((quest, i) => {
              const isCompleted = quest.completed;
              const isNotStarted = !isCompleted && quest.current === 0;
              const isActive = !isCompleted && quest.current > 0;
              
              let cardStyle = '';
              let progressBg = '';
              let progressFill = '';
              let iconBg = '';
              let iconColor = '';
              let titleColor = '';

              if (isCompleted) {
                cardStyle = 'aztlan-card-gold border-emerald-400/60';
                progressBg = 'bg-[#120624]/80 border border-emerald-500/40';
                progressFill = 'bg-gradient-to-r from-emerald-500 to-lime-400';
                iconBg = 'bg-emerald-500/20 border-emerald-400/50';
                iconColor = 'text-emerald-300';
                titleColor = 'text-emerald-200';
              } else if (isActive) {
                cardStyle = 'aztlan-card-gold';
                progressBg = 'bg-[#120624]/80 border border-amber-400/35';
                progressFill = 'bg-gradient-to-r from-amber-400 to-orange-400';
                iconBg = 'bg-amber-400/20 border-amber-400/50';
                iconColor = 'text-amber-300';
                titleColor = 'text-white';
              } else {
                cardStyle = 'aztlan-card opacity-90';
                progressBg = 'bg-[#120624]/80 border border-amber-400/20';
                progressFill = 'bg-amber-400/40';
                iconBg = 'bg-[#1A0B2E]/80 border-amber-400/25';
                iconColor = 'text-amber-200/60';
                titleColor = 'text-amber-100/85';
              }

              return (
                <motion.div
                  key={quest.id}
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  whileTap={isCompleted ? { scale: 0.96 } : { scale: 0.98 }}
                  onClick={isCompleted ? triggerConfetti : undefined}
                  transition={{ delay: i * 0.1, type: 'spring', stiffness: 300, damping: 24 }}
                  className={`relative p-5 rounded-[2rem] overflow-hidden ${cardStyle} transition-all duration-300`}
                >
                  <div className="flex justify-between items-start mb-5 relative z-10">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-2xl ${iconBg} flex items-center justify-center border`}>
                        {isCompleted ? <CheckCircle size={24} className={iconColor} /> : 
                         isNotStarted ? <Lock size={24} className={iconColor} /> : 
                         <Target size={24} className={iconColor} />}
                      </div>
                      <div>
                        <h3 className={`font-black text-lg tracking-tight ${titleColor}`}>
                          {quest.description}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1">
                          <div className="flex items-center gap-1.5 bg-[#1A0B2E]/80 px-2.5 py-1 rounded-full border border-amber-400/35">
                            <Star size={12} className="text-amber-300 fill-amber-300" />
                            <span className="text-xs font-black text-amber-300">
                              +{quest.rewardXP} XP
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {isCompleted && (
                      <div className="px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50">
                        <span className="text-[10px] font-black text-emerald-300 tracking-widest uppercase">Done</span>
                      </div>
                    )}
                  </div>

                  {/* Progress bar */}
                  <div className="relative z-10">
                    <div className="flex justify-between text-xs font-black mb-2 px-1">
                      <span className="uppercase tracking-wider text-[10px] text-amber-200/70">Progress</span>
                      <span className={isCompleted ? 'text-emerald-300' : isActive ? 'text-amber-300' : 'text-amber-200/60'}>
                        {quest.current} / {quest.target}
                      </span>
                    </div>
                    <div className={`h-3.5 w-full rounded-full overflow-hidden relative ${progressBg}`}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (quest.current / quest.target) * 100)}%` }}
                        transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 + (i * 0.08) }}
                        className={`h-full rounded-full relative ${progressFill}`}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </motion.div>
      </div>
    </AztlanBackdrop>
  );
};

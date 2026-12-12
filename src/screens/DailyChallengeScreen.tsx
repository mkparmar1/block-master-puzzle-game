/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Clock, Play, Star, Award, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { getTodayChallengeId } from '../lib/dailySeed';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';
import { IconFlame3D } from '../assets/GameIconsPack';

interface DailyChallengeScreenProps {
  onBack: () => void;
  onStart: () => void;
}

const getCountdownString = () => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diff = Math.max(0, tomorrow.getTime() - now.getTime());
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const s = Math.floor((diff % (1000 * 60)) / 1000);
  return `${String(h).padStart(2, '0')} : ${String(m).padStart(2, '0')} : ${String(s).padStart(2, '0')}`;
};

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({ onBack, onStart }) => {
  const { startGame, dailyStreak, lastDailyDate, highScore } = useGameStore();
  const [countdown, setCountdown] = useState(getCountdownString);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getCountdownString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayDateId = getTodayChallengeId();
  const alreadyPlayed = lastDailyDate === todayDateId;

  const handleStart = () => {
    startGame(8, 'medium', true);
    onStart();
  };

  return (
    <AztlanBackdrop>
      <div className="flex-1 flex flex-col items-center px-4 pt-safe pb-6 overflow-y-auto overflow-x-hidden no-scrollbar">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md pt-4 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <TempleIconBtn onClick={onBack} ariaLabel="Back">
              <ChevronLeft size={22} className="text-amber-300" />
            </TempleIconBtn>
            <h1 className="text-3xl font-black italic tracking-tight text-amber-300 uppercase">
              DAILY CHALLENGE
            </h1>
          </div>

          {/* Main Solar Disk Card */}
          <div className="aztlan-card-gold rounded-[2rem] p-5 sm:p-6 space-y-6">
            {/* Reset Countdown Pill */}
            <div className="aztlan-card rounded-2xl px-4 py-3 flex items-center justify-between border border-amber-400/20">
              <div className="flex items-center gap-2 text-[10px] font-black italic uppercase tracking-[0.16em] text-amber-300">
                <Clock size={14} />
                RESET COUNTDOWN
              </div>
              <span className="text-sm font-black tracking-widest text-amber-200 font-mono whitespace-nowrap">
                {countdown}
              </span>
            </div>

            {/* Sun Disk Header */}
            <div className="text-center space-y-2">
              <p className="text-[10px] font-black italic uppercase tracking-[0.25em] text-amber-300/80">
                DAILY CHALLENGE
              </p>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-snug">
                SUN DISK • <span className="whitespace-nowrap">{todayDateId}</span>
              </h2>
              <span className="inline-block px-4 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
                MEDIUM
              </span>
            </div>

            {/* Mission Box */}
            <div className="aztlan-card rounded-2xl p-4 text-center space-y-2 border border-white/10">
              <p className="text-[10px] font-black italic uppercase tracking-[0.22em] text-amber-300">
                TODAY&apos;S GOAL
              </p>
              <p className="text-xs font-bold text-slate-200 leading-relaxed">
                Reach a 3x Combo by clearing lines back-to-back.
              </p>
            </div>

            {/* Reward Pills */}
            <div className="grid grid-cols-2 gap-3">
              <div className="aztlan-card rounded-2xl p-3 flex items-center gap-3 border border-white/10">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center flex-shrink-0">
                  <Star size={16} fill="#F5C443" className="text-amber-300" />
                </div>
                <div>
                  <p className="text-[8px] font-black uppercase tracking-widest text-amber-300/80">
                    REWARD STARS
                  </p>
                  <p className="text-sm font-black text-white">+50 Stars</p>
                </div>
              </div>

              <div className="aztlan-card rounded-2xl p-3 flex items-center gap-3 border border-white/10">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center flex-shrink-0">
                  <Award size={16} className="text-purple-300" />
                </div>
                <div>
                  <p className="text-[8px] font-black uppercase tracking-widest text-amber-300/80">
                    REWARD EXP
                  </p>
                  <p className="text-sm font-black text-white">+200 XP</p>
                </div>
              </div>
            </div>

            {/* Streak + Best Result */}
            <div className="border-t border-white/10 pt-4 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black italic uppercase tracking-widest text-amber-300/80">
                  SACRED STREAK
                </p>
                <p className="text-sm font-black text-amber-200 mt-0.5 flex items-center gap-1.5">
                  <IconFlame3D size={16} />
                  {dailyStreak} DAYS STREAK
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black italic uppercase tracking-widest text-amber-300/80">
                  BEST RESULT
                </p>
                <p className="text-sm font-black text-amber-200 mt-0.5 flex items-center justify-end gap-1">
                  <Trophy size={13} className="text-amber-300" />
                  {highScore > 0 ? highScore.toLocaleString() : '—'}
                </p>
              </div>
            </div>

            {alreadyPlayed && (
              <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/45 text-center text-xs font-black text-emerald-300 uppercase tracking-wide">
                Challenge completed today! Play again to beat your score.
              </div>
            )}

            {/* Play Challenge CTA */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleStart}
              className="aztlan-btn-red w-full py-4 rounded-full font-black text-sm tracking-[0.12em] uppercase text-white flex items-center justify-center gap-2.5"
            >
              <Play size={16} fill="white" />
              PLAY CHALLENGE
            </motion.button>
          </div>
        </motion.div>
      </div>
    </AztlanBackdrop>
  );
};

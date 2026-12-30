/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Clock, Play, Star, Trophy } from 'lucide-react';
import { ThemeBackdrop, WoodBannerHeader } from '../components/AztlanBackdrop';
import { useBackHandler } from '../lib/backHandlers';
import { getTodayChallengeId } from '../lib/dailySeed';
import { useGameStore } from '../store/useGameStore';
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
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
};

export const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({ onBack, onStart }) => {
  const { startGame, dailyStreak, lastDailyDate, highScore } = useGameStore();
  const [countdown, setCountdown] = useState(getCountdownString);

  useBackHandler(true, onBack);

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
    <ThemeBackdrop variant="play">
      <div className="flex-1 flex flex-col items-center px-4 pt-safe pb-6 overflow-y-auto overflow-x-hidden no-scrollbar">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md pt-3 flex flex-col"
        >
          <WoodBannerHeader title="DAILY CHALLENGE" onBack={onBack} />

          {/* Countdown Pill */}
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-200 mb-3">
            <Clock size={14} className="text-amber-300" />
            <span>Ends in {countdown}</span>
          </div>

          {/* Glowing Golden Trophy Hero (Ref Tile 8) */}
          <div className="flex flex-col items-center justify-center my-2 relative">
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center relative"
              style={{
                background: 'radial-gradient(circle, rgba(250,204,21,0.38) 0%, rgba(250,204,21,0) 72%)',
              }}
            >
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{
                  background: 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 65%, #B45309 100%)',
                  border: '3px solid #FFFBEB',
                  boxShadow: '0 6px 0 #78350F, 0 0 30px rgba(250,204,21,0.65)',
                }}
              >
                <Trophy size={40} className="text-[#451A03]" strokeWidth={2.4} />
              </div>
            </div>
            <span className="mt-1 px-3 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-[10px] font-black uppercase tracking-widest text-amber-200">
              Sun Disk · {todayDateId}
            </span>
          </div>

          {/* Challenge Goal Card */}
          <div
            className="rounded-2xl p-4 text-center my-3"
            style={{
              background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.96) 100%)',
              border: '1.5px solid rgba(245,196,67,0.55)',
              boxShadow: '0 4px 0 #110524',
            }}
          >
            <p className="text-sm font-black text-white">
              Beat Today&apos;s Challenge &amp; win rewards!
            </p>
            <p className="text-xs font-semibold text-slate-300 mt-1">
              Reach a 3x Combo by clearing lines back-to-back.
            </p>
          </div>

          {/* Reward Strip */}
          <div
            className="rounded-2xl p-3.5 mb-3"
            style={{
              background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.96) 100%)',
              border: '1.5px solid rgba(245,196,67,0.55)',
              boxShadow: '0 4px 0 #110524',
            }}
          >
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300 text-center mb-2">
              REWARD
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-black/35 border border-amber-300/30 py-2 px-3 flex items-center justify-center gap-2">
                <Star size={16} fill="#FDE047" className="text-amber-300" />
                <span className="text-sm font-black text-white">+50 Stars</span>
              </div>
              <div className="rounded-xl bg-black/35 border border-purple-300/30 py-2 px-3 flex items-center justify-center gap-2">
                <Award size={16} className="text-purple-300" />
                <span className="text-sm font-black text-white">+200 XP</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mt-3 pt-2 border-t border-white/10">
              <span className="flex items-center gap-1 text-amber-200">
                <IconFlame3D size={14} /> {dailyStreak} Day Streak
              </span>
              <span>Best: {highScore > 0 ? highScore.toLocaleString() : '—'}</span>
            </div>
          </div>

          {alreadyPlayed && (
            <div className="mb-3 p-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-center text-xs font-black text-emerald-200">
              Completed today! Play again to beat your high score.
            </div>
          )}

          {/* Glossy Gold-Orange Play Challenge Pill */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleStart}
            className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base tracking-wider uppercase flex items-center justify-center gap-2"
          >
            <Play size={17} fill="currentColor" />
            PLAY CHALLENGE
          </motion.button>
        </motion.div>
      </div>
    </ThemeBackdrop>
  );
};

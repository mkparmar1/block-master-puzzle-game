/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, animate } from 'motion/react';
import { ChevronLeft, Trophy, Medal, Crown, Play, Target, Zap, LayoutGrid, Layers, Award, Star } from 'lucide-react';
import { useGameStore, ScoreRecord } from '../store/useGameStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';
import { IconBolt3D, IconCrown3D, IconPlay3D, IconTrophy3D } from '../assets/GameIconsPack';
import { cn } from '../lib/utils';

interface LeaderboardScreenProps {
  onBack: () => void;
}

const CountUp: React.FC<{ to: number; duration?: number; delay?: number }> = ({ to, duration = 2, delay = 0 }) => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    timeoutId = setTimeout(() => {
      const controls = animate(0, to, {
        duration,
        onUpdate: (v) => setCount(Math.floor(v)),
        ease: "easeOut"
      });
      return controls.stop;
    }, delay * 1000);
    
    return () => clearTimeout(timeoutId);
  }, [to, duration, delay]);
  
  return <>{count.toLocaleString()}</>;
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: number | string; delay: number; color?: string }> = ({ icon, label, value, delay, color = 'text-blue-400' }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5, ease: "easeOut" }}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    className="aztlan-card flex flex-col items-center justify-center p-4 rounded-2xl transition-all duration-300"
  >
    <div className={cn("mb-2 drop-shadow-md", color)}>{icon}</div>
    <p className="font-black text-xl text-white tracking-tight tabular-nums">{value}</p>
    <p className="text-[10px] text-amber-200/75 uppercase tracking-widest font-bold mt-1 text-center">{label}</p>
  </motion.div>
);

const difficultyColors: Record<string, string> = {
  easy: 'text-green-400 bg-green-500/20 border border-green-500/30',
  medium: 'text-blue-400 bg-blue-500/20 border border-blue-500/30',
  hard: 'text-purple-400 bg-purple-500/20 border border-purple-500/30',
};

const RankIcon: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) return <IconCrown3D size={22} />;
  if (rank === 2) return <Medal size={18} className="text-amber-100" />;
  if (rank === 3) return <Medal size={18} className="text-amber-500" />;
  return <span className="text-amber-200/70 font-black text-sm">{rank}</span>;
};

const ScoreRow: React.FC<{ record: ScoreRecord; rank: number }> = ({ record, rank }) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: 0.4 + rank * 0.05 }}
    className={cn(
      "flex items-center gap-4 p-4 rounded-2xl transition-all",
      rank <= 3 ? "aztlan-card-gold" : "aztlan-card"
    )}
  >
    <div className="w-8 flex items-center justify-center flex-shrink-0">
      <RankIcon rank={rank} />
    </div>

    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <span
          className={cn(
            "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shadow-sm",
            difficultyColors[record.difficulty] ?? 'text-amber-200 bg-amber-500/15 border border-amber-400/30'
          )}
        >
          {record.difficulty}
        </span>
        <span className="text-[10px] text-amber-100 font-bold bg-[#1A0B2E]/80 px-2 py-0.5 rounded-full border border-amber-400/25">
          {record.gridSize}×{record.gridSize}
        </span>
      </div>
      <p className="text-[10px] text-amber-200/60 font-semibold">{record.date}</p>
    </div>

    <div className="text-right">
      <p className="font-black text-xl text-white tracking-tight tabular-nums">
        {record.score.toLocaleString()}
      </p>
      <p className="text-[9px] text-amber-300/75 uppercase tracking-widest font-bold">pts</p>
    </div>
  </motion.div>
);

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({ onBack }) => {
  const { leaderboard, highScore, maxCombo } = useGameStore();
  const { gamesPlayed, totalBlocks, xp } = usePlayerStore();

  const hasPlayed = gamesPlayed > 0 || leaderboard.length > 0;
  
  // Estimate lines cleared (since it's not persisted globally right now)
  const estimatedLines = Math.floor(totalBlocks / 4);

  return (
    <AztlanBackdrop>
      <div className="flex flex-col h-full py-5 px-5 relative safe-area-inset overflow-y-auto overflow-x-hidden no-scrollbar">

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md mx-auto relative z-10 pb-10"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8 mt-2 w-full">
          <TempleIconBtn onClick={onBack} ariaLabel="Back">
            <ChevronLeft size={22} className="text-amber-300" />
          </TempleIconBtn>
          <h1 className="text-3xl font-black italic text-amber-300 tracking-tight uppercase">RECORDS</h1>
          <div className="w-11 h-11" /> {/* Spacer to center title */}
        </div>

        {!hasPlayed ? (
          /* Engaging Empty State */
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="aztlan-card-gold flex flex-col items-center justify-center mt-12 p-8 rounded-[2rem] text-center relative overflow-hidden"
          >
            <div className="mb-5">
              <IconTrophy3D size={72} />
            </div>
            
            <h2 className="text-2xl font-black text-white mb-2 tracking-tight">No records yet!</h2>
            <p className="text-amber-100/75 text-sm mb-8 px-4 font-medium leading-relaxed">
              The leaderboard is waiting. Play your first game and start breaking records!
            </p>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onBack}
              className="aztlan-btn-gold flex items-center gap-2 px-8 py-4 rounded-full font-black text-[#1A0B2E] uppercase tracking-wider"
            >
              <IconPlay3D size={18} />
              PLAY NOW
            </motion.button>
          </motion.div>
        ) : (
          /* Stats View */
          <>
            {/* Personal Best Card */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="aztlan-card-gold relative p-6 rounded-[2rem] mb-6 overflow-hidden group"
            >
              <div className="flex items-center gap-5 relative z-10">
                <div className="w-16 h-16 bg-[#1A0B2E]/90 rounded-2xl flex items-center justify-center border border-amber-400/50 shadow-inner">
                  <IconTrophy3D size={36} />
                </div>
                <div>
                  <p className="text-amber-300 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Personal Best</p>
                  <p className="text-5xl font-black tracking-tighter text-white tabular-nums">
                    <CountUp to={highScore} duration={1.5} delay={0.2} />
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Lifetime Stats Grid */}
            <div className="mb-8">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300/85 mb-3 flex items-center gap-2 px-2">
                <Target size={12} /> Lifetime Stats
              </p>
              <div className="grid grid-cols-2 gap-3">
                <StatCard 
                  icon={<IconPlay3D size={24} />} 
                  label="Games Played" 
                  value={gamesPlayed} 
                  delay={0.2} 
                  color="text-emerald-400"
                />
                <StatCard 
                  icon={<IconBolt3D size={24} />} 
                  label="Highest Combo" 
                  value={maxCombo > 0 ? `x${maxCombo}` : '0'} 
                  delay={0.25} 
                  color="text-amber-400"
                />
                <StatCard 
                  icon={<LayoutGrid size={24} />} 
                  label="Blocks Placed" 
                  value={totalBlocks} 
                  delay={0.3} 
                  color="text-cyan-400"
                />
                <StatCard 
                  icon={<Layers size={24} />} 
                  label="Lines Cleared" 
                  value={estimatedLines} 
                  delay={0.35} 
                  color="text-purple-300"
                />
              </div>
            </div>

            {/* Top Scores List */}
            {leaderboard.length > 0 && (
              <div className="mb-6">
                <div className="flex justify-between items-end mb-3 px-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300/85 flex items-center gap-2">
                    <Award size={12} /> Top Scores
                  </p>
                  <p className="text-[9px] font-bold text-amber-200/60 uppercase">Top {leaderboard.length}</p>
                </div>
                <div className="flex flex-col gap-2">
                  {leaderboard.slice(0, 5).map((record, i) => (
                    <ScoreRow key={`record-${i}`} record={record} rank={i + 1} />
                  ))}
                </div>
              </div>
            )}
            
            {/* Achievements Preview (Optional extra) */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-6 flex items-center justify-between p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center border border-purple-500/30">
                  <Star size={20} className="text-purple-400" />
                </div>
                <div>
                  <p className="font-bold text-white text-sm">Achievements</p>
                  <p className="text-xs text-slate-400 mt-0.5">Unlock badges & rewards</p>
                </div>
              </div>
              <ChevronLeft size={16} className="text-slate-500 rotate-180" />
            </motion.div>
          </>
        )}
      </motion.div>
      </div>
    </AztlanBackdrop>
  );
};


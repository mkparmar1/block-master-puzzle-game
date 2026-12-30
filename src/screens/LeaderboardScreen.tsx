/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { animate, motion } from 'motion/react';
import { Award, Layers, LayoutGrid, Medal, Play, Trophy } from 'lucide-react';
import { IconBolt3D, IconCrown3D, IconPlay3D, IconTrophy3D } from '../assets/GameIconsPack';
import { ThemeBackdrop, WoodBannerHeader } from '../components/AztlanBackdrop';
import { useBackHandler } from '../lib/backHandlers';
import { cn } from '../lib/utils';
import { ScoreRecord, useGameStore } from '../store/useGameStore';
import { usePlayerStore } from '../store/usePlayerStore';

interface LeaderboardScreenProps {
  onBack: () => void;
}

const CountUp: React.FC<{ to: number; duration?: number; delay?: number }> = ({ to, duration = 1.5, delay = 0 }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      const controls = animate(0, to, {
        duration,
        onUpdate: (v) => setCount(Math.floor(v)),
        ease: 'easeOut',
      });
      return controls.stop;
    }, delay * 1000);
    return () => clearTimeout(t);
  }, [to, duration, delay]);
  return <>{count.toLocaleString()}</>;
};

const RankIcon: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) return <IconCrown3D size={22} />;
  if (rank === 2) return <Medal size={18} className="text-amber-100" />;
  if (rank === 3) return <Medal size={18} className="text-amber-500" />;
  return <span className="text-amber-200/70 font-black text-sm">{rank}</span>;
};

const ScoreRow: React.FC<{ record: ScoreRecord; rank: number }> = ({ record, rank }) => (
  <div
    className="flex items-center gap-3.5 px-4 py-3 rounded-2xl"
    style={{
      background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.96) 100%)',
      border: rank <= 3 ? '1.5px solid #F5C443' : '1.5px solid rgba(245,196,67,0.4)',
      boxShadow: '0 4px 0 #110524',
    }}
  >
    <div className="w-7 flex items-center justify-center flex-shrink-0">
      <RankIcon rank={rank} />
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
          {record.difficulty}
        </span>
        <span className="text-[10px] font-bold text-slate-200 bg-black/35 px-2 py-0.5 rounded-full">
          {record.gridSize}×{record.gridSize}
        </span>
      </div>
      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{record.date}</p>
    </div>
    <div className="text-right">
      <p className="font-black text-lg text-white tabular-nums">{record.score.toLocaleString()}</p>
      <p className="text-[9px] text-amber-300/80 uppercase font-bold">pts</p>
    </div>
  </div>
);

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({ onBack }) => {
  const { leaderboard, highScore, maxCombo, boardClears } = useGameStore();
  const { gamesPlayed, totalBlocks, highestLevel } = usePlayerStore();
  const [tab, setTab] = useState<'scores' | 'wins' | 'stats'>('scores');

  useBackHandler(true, onBack);

  const hasPlayed = gamesPlayed > 0 || leaderboard.length > 0;
  const estimatedLines = Math.floor(totalBlocks / 4);

  return (
    <ThemeBackdrop variant="play">
      <div className="flex-1 flex flex-col items-center px-4 pt-safe pb-8 overflow-y-auto overflow-x-hidden no-scrollbar">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md pt-3"
        >
          <WoodBannerHeader title="RECORDS" onBack={onBack} />

          {/* Scores | Wins | Stats Tabs (Ref Tile 9) */}
          <div
            className="rounded-full p-1 grid grid-cols-3 gap-1 mb-5"
            style={{
              background: 'rgba(22,10,40,0.82)',
              border: '1.5px solid rgba(245,196,67,0.45)',
            }}
          >
            {(['scores', 'wins', 'stats'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  'py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all',
                  tab === t ? 'aztlan-btn-gold text-[#1A0B2E]' : 'text-slate-200',
                )}
              >
                {t}
              </button>
            ))}
          </div>

          {!hasPlayed ? (
            /* Empty State matching Ref Tile 9 */
            <div
              className="rounded-3xl p-7 text-center flex flex-col items-center mt-4"
              style={{
                background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.97) 100%)',
                border: '2px solid #F5C443',
                boxShadow: '0 6px 0 #110524, 0 12px 28px rgba(0,0,0,0.5)',
              }}
            >
              <div className="mb-4">
                <IconTrophy3D size={72} />
              </div>
              <h2 className="text-xl font-black text-white mb-1">No records yet!</h2>
              <p className="text-xs font-semibold text-slate-300 mb-6">
                Play and get started to climb the temple ranks!
              </p>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onBack}
                className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Play size={16} fill="currentColor" />
                PLAY NOW
              </motion.button>
            </div>
          ) : tab === 'scores' ? (
            <div className="space-y-3">
              <div
                className="rounded-3xl p-5 flex items-center gap-4"
                style={{
                  background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.97) 100%)',
                  border: '2px solid #F5C443',
                  boxShadow: '0 5px 0 #110524',
                }}
              >
                <div className="w-14 h-14 rounded-2xl bg-black/35 border border-amber-400/50 flex items-center justify-center">
                  <IconTrophy3D size={34} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">Personal Best</p>
                  <p className="text-4xl font-black text-white tabular-nums leading-tight">
                    <CountUp to={highScore} />
                  </p>
                </div>
              </div>
              {leaderboard.slice(0, 8).map((record, i) => (
                <ScoreRow key={`rec-${i}`} record={record} rank={i + 1} />
              ))}
            </div>
          ) : tab === 'wins' ? (
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl p-4 text-center"
                style={{
                  background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.97) 100%)',
                  border: '1.5px solid #F5C443',
                }}
              >
                <Trophy size={24} className="text-amber-300 mx-auto mb-1.5" />
                <p className="text-2xl font-black text-white tabular-nums">{boardClears}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80 mt-0.5">Board Clears</p>
              </div>
              <div
                className="rounded-2xl p-4 text-center"
                style={{
                  background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.97) 100%)',
                  border: '1.5px solid #F5C443',
                }}
              >
                <Award size={24} className="text-emerald-300 mx-auto mb-1.5" />
                <p className="text-2xl font-black text-white tabular-nums">Lv.{highestLevel}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80 mt-0.5">Adventure</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: <IconPlay3D size={22} />, label: 'Games Played', val: gamesPlayed },
                { icon: <IconBolt3D size={22} />, label: 'Max Combo', val: maxCombo > 0 ? `x${maxCombo}` : '0' },
                { icon: <LayoutGrid size={22} className="text-cyan-400" />, label: 'Blocks Placed', val: totalBlocks.toLocaleString() },
                { icon: <Layers size={22} className="text-purple-300" />, label: 'Lines Cleared', val: estimatedLines.toLocaleString() },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl p-4 flex flex-col items-center text-center"
                  style={{
                    background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.97) 100%)',
                    border: '1.5px solid rgba(245,196,67,0.5)',
                  }}
                >
                  <div className="mb-1.5">{item.icon}</div>
                  <p className="text-xl font-black text-white tabular-nums">{item.val}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200/75 mt-0.5">{item.label}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </ThemeBackdrop>
  );
};

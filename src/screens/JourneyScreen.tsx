/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Lock,
  Play,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { useBackHandler } from '../lib/backHandlers';
import { CAMPAIGN_LEVELS, CampaignLevel, CHAPTER_NAMES } from '../lib/campaignLevels';
import { usePlayerStore } from '../store/usePlayerStore';

interface JourneyScreenProps {
  onBack: () => void;
  onSelectLevel: (level: CampaignLevel) => void;
}

// Smooth S-curve X offsets (percentage across path container)
const CURVE_X = [50, 74, 52, 26];

const getTypeLabel = (lvl: CampaignLevel) => {
  if (lvl.targetGems) return `${lvl.targetGems} Gems`;
  if (lvl.targetScore) return `${lvl.targetScore >= 1000 ? `${(lvl.targetScore / 1000).toFixed(0)}k` : lvl.targetScore} Pts`;
  if (lvl.targetLines) return `${lvl.targetLines} Lines`;
  return `${lvl.targetBlocks} Blocks`;
};

export const JourneyScreen: React.FC<JourneyScreenProps> = ({ onBack, onSelectLevel }) => {
  const { highestLevel = 1, stars = 0, quests, syncQuests } = usePlayerStore();
  const [tab, setTab] = useState<'chapters' | 'missions'>('chapters');

  useBackHandler(true, onBack);

  useEffect(() => {
    syncQuests();
  }, [syncQuests]);

  const completedCount = Math.max(0, highestLevel - 1);
  const currentStage = CAMPAIGN_LEVELS.find((l) => l.id === highestLevel) ?? CAMPAIGN_LEVELS[0];
  const currentChapterIdx = Math.min(CHAPTER_NAMES.length - 1, Math.floor((currentStage.id - 1) / 10));
  const currentChapterName = CHAPTER_NAMES[currentChapterIdx];
  const chapterCleared = Math.max(0, Math.min(10, completedCount - currentChapterIdx * 10));

  const adventureBgSrc = useThemeBackdropSrc('adventure');

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#0F1E18' }}>
      {/* Theme-consistent Adventure Jungle Temple + Waterfall Map Background */}
      <img
        src={adventureBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-top z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,8,28,0.68) 0%, rgba(12,24,18,0.18) 28%, rgba(12,24,18,0.22) 72%, rgba(14,8,28,0.82) 100%)',
        }}
      />
      <ThemeAtmosphere />

      <div className="relative z-10 h-full flex flex-col items-center pt-safe">
        {/* Top HUD Bar */}
        <div className="w-full max-w-md px-4 pt-3 pb-2 flex items-center justify-between gap-2 flex-shrink-0">
          <TempleIconBtn onClick={onBack} ariaLabel="Back">
            <ChevronLeft size={22} className="text-amber-300" />
          </TempleIconBtn>

          <div className="text-center min-w-0">
            <div className="flex items-center justify-center gap-1.5">
              <Crown size={16} className="text-amber-300 flex-shrink-0" />
              <h1
                className="text-xl font-black tracking-wide uppercase truncate"
                style={{ color: '#FDE68A', textShadow: '0 2px 6px rgba(0,0,0,0.75)' }}
              >
                ADVENTURE
              </h1>
            </div>
            <p className="text-[11px] font-bold text-amber-100/90 drop-shadow">
              {completedCount} / {CAMPAIGN_LEVELS.length} Stages Cleared
            </p>
          </div>

          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full flex-shrink-0"
            style={{
              background: 'rgba(24,12,42,0.85)',
              border: '1.5px solid #F5C443',
              boxShadow: '0 3px 0 #120624',
            }}
          >
            <Star size={14} fill="#F5C443" className="text-amber-300" />
            <span className="text-sm font-black text-white tabular-nums">{stars}</span>
          </div>
        </div>

        {/* Compact Chapter Map | Daily Missions Tab Pill */}
        <div className="w-full max-w-md px-4 mb-2 flex-shrink-0">
          <div
            className="rounded-full p-1 grid grid-cols-2 gap-1"
            style={{
              background: 'rgba(22,10,40,0.82)',
              border: '1.5px solid rgba(245,196,67,0.45)',
            }}
          >
            <button
              type="button"
              onClick={() => setTab('chapters')}
              className={`py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all ${
                tab === 'chapters' ? 'aztlan-btn-gold text-[#1A0B2E]' : 'text-slate-200'
              }`}
            >
              Stage Map
            </button>
            <button
              type="button"
              onClick={() => setTab('missions')}
              className={`py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all ${
                tab === 'missions' ? 'aztlan-btn-gold text-[#1A0B2E]' : 'text-slate-200'
              }`}
            >
              Missions ({quests.filter((q) => q.completed).length}/{quests.length})
            </button>
          </div>
        </div>

        {tab === 'chapters' ? (
          <>
            {/* Scrollable Winding Jungle Stage Path */}
            <div className="flex-1 min-h-0 w-full max-w-md overflow-y-auto overflow-x-hidden px-4 pb-4 no-scrollbar">
              <div className="relative pt-3 pb-4 flex flex-col gap-5">
                {CAMPAIGN_LEVELS.map((lvl, idx) => {
                  const isUnlocked = lvl.id <= highestLevel;
                  const isCompleted = lvl.id < highestLevel;
                  const isCurrent = lvl.id === highestLevel;
                  const isBoss = lvl.id % 10 === 0;
                  const isChapterStart = lvl.id % 10 === 1;
                  const chapIdx = Math.floor((lvl.id - 1) / 10);
                  const chapName = CHAPTER_NAMES[chapIdx] ?? '';
                  const xPct = CURVE_X[idx % CURVE_X.length];

                  return (
                    <React.Fragment key={lvl.id}>
                      {isChapterStart && chapName && (
                        <div className="flex justify-center my-1">
                          <div
                            className="px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em]"
                            style={{
                              background: 'linear-gradient(180deg, rgba(49,23,82,0.92) 0%, rgba(24,10,44,0.95) 100%)',
                              border: '1.5px solid #F5C443',
                              color: '#FDE68A',
                              boxShadow: '0 3px 10px rgba(0,0,0,0.45)',
                            }}
                          >
                            Chapter {chapIdx + 1} · {chapName}
                          </div>
                        </div>
                      )}

                      <div className="relative h-16 w-full">
                        <motion.button
                          type="button"
                          whileTap={isUnlocked ? { scale: 0.92 } : undefined}
                          onClick={() => isUnlocked && onSelectLevel(lvl)}
                          disabled={!isUnlocked}
                          aria-label={`Stage ${lvl.id}`}
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center justify-center rounded-full transition-transform"
                          style={{
                            left: `${xPct}%`,
                            width: isCurrent ? 64 : 54,
                            height: isCurrent ? 64 : 54,
                            background: isCurrent
                              ? 'radial-gradient(circle at 35% 30%, #FEF08A 0%, #F59E0B 65%, #B45309 100%)'
                              : isCompleted
                                ? 'radial-gradient(circle at 35% 30%, #6EE7B7 0%, #10B981 65%, #047857 100%)'
                                : isUnlocked
                                  ? 'radial-gradient(circle at 35% 30%, #64748B 0%, #334155 100%)'
                                  : 'radial-gradient(circle at 35% 30%, #334155 0%, #1E293B 100%)',
                            border: isCurrent
                              ? '3px solid #FFFBEB'
                              : isCompleted
                                ? '2.5px solid #A7F3D0'
                                : '2px solid rgba(255,255,255,0.28)',
                            boxShadow: isCurrent
                              ? '0 5px 0 #78350F, 0 0 22px rgba(250,204,21,0.85)'
                              : isCompleted
                                ? '0 4px 0 #064E3B, 0 6px 14px rgba(0,0,0,0.45)'
                                : '0 4px 0 #0F172A, 0 6px 12px rgba(0,0,0,0.45)',
                            opacity: isUnlocked ? 1 : 0.72,
                          }}
                        >
                          {isBoss && isUnlocked && (
                            <Crown
                              size={12}
                              className={isCurrent ? 'text-[#451A03] -mb-0.5' : 'text-amber-200 -mb-0.5'}
                            />
                          )}
                          {isUnlocked ? (
                            <>
                              <span
                                className="text-lg font-black leading-none"
                                style={{
                                  color: isCurrent ? '#451A03' : '#FFFFFF',
                                  textShadow: isCurrent ? 'none' : '0 1px 3px rgba(0,0,0,0.6)',
                                }}
                              >
                                {lvl.id}
                              </span>
                              {isCompleted && (
                                <span className="flex items-center gap-0.5 mt-0.5">
                                  <Star size={8} fill="#FDE047" className="text-amber-300" />
                                  <Star size={8} fill="#FDE047" className="text-amber-300" />
                                  <Star size={8} fill="#FDE047" className="text-amber-300" />
                                </span>
                              )}
                            </>
                          ) : (
                            <Lock size={18} className="text-slate-400" />
                          )}
                        </motion.button>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Bottom Chapter 1 Jungle Temple Banner Card (Ref Tile 4) */}
            <div className="w-full max-w-md px-4 pb-4 pt-1 flex-shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectLevel(currentStage)}
                className="w-full rounded-2xl p-2.5 flex items-center gap-3 text-left"
                style={{
                  background: 'linear-gradient(180deg, rgba(49,23,82,0.96) 0%, rgba(22,9,44,0.98) 100%)',
                  border: '2px solid #F5C443',
                  boxShadow: '0 4px 0 #120524, 0 10px 24px rgba(0,0,0,0.6)',
                }}
              >
                <img
                  src="/assets/bg/adventure-jungle-bg.jpg"
                  alt=""
                  className="w-14 h-12 rounded-xl object-cover object-top border border-amber-300/60 flex-shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-black text-amber-300 uppercase tracking-wider truncate">
                      Chapter {currentChapterIdx + 1} · {currentChapterName}
                    </p>
                    <span className="text-[10px] font-black text-white/80 tabular-nums flex-shrink-0">
                      {chapterCleared}/10
                    </span>
                  </div>
                  <p className="text-xs font-bold text-white mt-0.5 truncate">
                    Stage {currentStage.id}: {getTypeLabel(currentStage)} ({currentStage.gridSize}×{currentStage.gridSize})
                  </p>
                  <div className="w-full h-1.5 rounded-full bg-black/50 mt-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200"
                      style={{ width: `${(chapterCleared / 10) * 100}%` }}
                    />
                  </div>
                </div>
                <span
                  className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{
                    background: 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)',
                    boxShadow: '0 3px 0 #92400E',
                  }}
                >
                  <Play size={17} fill="#451A03" className="text-[#451A03] ml-0.5" />
                </span>
              </motion.button>
            </div>
          </>
        ) : (
          /* Daily Missions Tab */
          <div className="flex-1 min-h-0 w-full max-w-md overflow-y-auto px-4 pb-6 space-y-3 no-scrollbar">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-100/90 text-center">
              Complete missions in any mode to earn Stars &amp; XP!
            </p>
            {quests.map((q) => {
              const pct = Math.min(100, Math.round((q.current / q.target) * 100));
              return (
                <div
                  key={q.id}
                  className="p-3.5 rounded-2xl space-y-2"
                  style={{
                    background: 'linear-gradient(180deg, rgba(49,23,82,0.95) 0%, rgba(25,10,48,0.96) 100%)',
                    border: q.completed ? '2px solid #34D399' : '1.5px solid rgba(245,196,67,0.5)',
                    boxShadow: '0 4px 0 #110524',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {q.completed ? (
                        <CheckCircle2 size={18} className="text-emerald-400 flex-shrink-0" />
                      ) : (
                        <Zap size={18} className="text-amber-300 flex-shrink-0" />
                      )}
                      <span className="font-black text-sm text-white truncate">{q.description}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[10px] font-black text-amber-300 flex-shrink-0">
                      +15 ★ • +{q.rewardXP} XP
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        q.completed ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-300">
                    <span>{q.completed ? 'Completed!' : 'In progress'}</span>
                    <span className="tabular-nums">
                      {q.current.toLocaleString()} / {q.target.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-slate-300/80 pt-1">
              <Target size={13} className="text-amber-300" />
              <span>Progress saves automatically</span>
              <ChevronRight size={13} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

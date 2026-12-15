/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Star, Lock, Crown, Target, Zap, LayoutGrid, CheckCircle2, Play } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { CAMPAIGN_LEVELS, CampaignLevel } from '../lib/campaignLevels';
import { AztlanBackdrop, TempleIconBtn } from '../components/AztlanBackdrop';

interface JourneyScreenProps {
  onBack: () => void;
  onSelectLevel: (level: CampaignLevel) => void;
}

const ZIGZAG = [0, 1, 2, 1];

const CHAPTER_TITLES = [
  'Chapter I • Sunlit Temple',
  'Chapter II • Emerald Canopy',
  'Chapter III • Obsidian Vault',
  'Chapter IV • Celestial Spire',
  'Chapter V • Aztlan Crown',
];

const getTypeIcon = (lvl: CampaignLevel) => {
  if (lvl.targetGems) return <span className="text-[10px] leading-none">💎</span>;
  if (lvl.targetScore) return <Zap size={10} className="text-amber-300" />;
  if (lvl.targetLines) return <Target size={10} className="text-sky-300" />;
  return <LayoutGrid size={10} className="text-emerald-300" />;
};

const getTypeLabel = (lvl: CampaignLevel) => {
  if (lvl.targetGems) return `${lvl.targetGems} gems`;
  if (lvl.targetScore) return `${lvl.targetScore >= 1000 ? `${(lvl.targetScore / 1000).toFixed(0)}k` : lvl.targetScore} pts`;
  if (lvl.targetLines) return `${lvl.targetLines} lines`;
  return `${lvl.targetBlocks} blks`;
};

export const JourneyScreen: React.FC<JourneyScreenProps> = ({ onBack, onSelectLevel }) => {
  const { highestLevel = 1, stars = 0, quests, syncQuests } = usePlayerStore();
  const [tab, setTab] = useState<'chapters' | 'missions'>('chapters');

  useEffect(() => {
    syncQuests();
  }, [syncQuests]);

  const completedCount = Math.max(0, highestLevel - 1);
  const progress = Math.round((completedCount / CAMPAIGN_LEVELS.length) * 100);
  const currentStage = CAMPAIGN_LEVELS.find((l) => l.id === highestLevel) ?? CAMPAIGN_LEVELS[0];
  const positionClass = ['justify-start', 'justify-center', 'justify-end'];

  return (
    <AztlanBackdrop>
      <div className="flex-1 flex flex-col p-4 sm:p-5 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md mx-auto relative z-10 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 mb-4 pt-2 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <TempleIconBtn onClick={onBack} ariaLabel="Back">
                <ChevronLeft size={22} className="text-amber-300" />
              </TempleIconBtn>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-black italic text-amber-300 tracking-tight uppercase truncate">
                  ADVENTURE
                </h1>
                <p className="text-[11px] text-slate-300/80 font-bold uppercase tracking-wider truncate">
                  {completedCount} / {CAMPAIGN_LEVELS.length} Stages Cleared
                </p>
              </div>
            </div>

            <div className="aztlan-card-gold flex items-center gap-1.5 px-3 py-1.5 rounded-full flex-shrink-0">
              <Star size={15} fill="#F5C443" className="text-amber-300" />
              <span className="text-base font-black text-white">{stars}</span>
            </div>
          </div>

          {/* Unified Adventure Tabs: Chapter Map | Daily Missions */}
          <div className="aztlan-card rounded-full p-1 grid grid-cols-2 gap-1 mb-4">
            <button
              type="button"
              onClick={() => setTab('chapters')}
              className={`py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                tab === 'chapters'
                  ? 'aztlan-btn-gold text-[#1A0B2E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              CHAPTER MAP
            </button>
            <button
              type="button"
              onClick={() => setTab('missions')}
              className={`py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                tab === 'missions'
                  ? 'aztlan-btn-gold text-[#1A0B2E]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              DAILY MISSIONS ({quests.filter((q) => q.completed).length}/{quests.length})
            </button>
          </div>

          {tab === 'chapters' ? (
            <>
              {/* Quick Play Current Stage Banner */}
              <div className="aztlan-card-gold rounded-2xl p-3.5 mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/80">
                    NEXT OBJECTIVE • STAGE {currentStage.id}
                  </p>
                  <p className="text-sm font-black text-white mt-0.5">
                    Target: {getTypeLabel(currentStage)} ({currentStage.gridSize}×{currentStage.gridSize})
                  </p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onSelectLevel(currentStage)}
                  className="aztlan-btn-emerald px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5 flex-shrink-0"
                >
                  <Play size={13} fill="#06281E" />
                  PLAY
                </motion.button>
              </div>

              {/* Overall Progress Bar */}
              <div className="mb-4 flex-shrink-0">
                <div className="flex justify-between text-[10px] font-black text-amber-300/80 uppercase tracking-widest mb-1.5">
                  <span>Overall Progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2.5 bg-black/45 rounded-full overflow-hidden border border-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200"
                  />
                </div>
              </div>

              {/* Chapters & Zigzag Stages */}
              <div className="flex flex-col gap-3 pb-8">
                {CAMPAIGN_LEVELS.map((lvl, idx) => {
                  const isUnlocked = lvl.id <= highestLevel;
                  const isCompleted = lvl.id < highestLevel;
                  const isCurrent = lvl.id === highestLevel;
                  const isBoss = lvl.id % 10 === 0;
                  const isChapterStart = lvl.id % 10 === 1;
                  const chapterTitle = CHAPTER_TITLES[Math.floor((lvl.id - 1) / 10)] ?? '';
                  const zigPos = ZIGZAG[idx % 4];

                  return (
                    <React.Fragment key={lvl.id}>
                      {isChapterStart && chapterTitle && (
                        <div className="mt-2 mb-1 px-3 py-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 self-center">
                          <span className="text-[10px] font-black italic uppercase tracking-[0.2em] text-amber-300">
                            {chapterTitle}
                          </span>
                        </div>
                      )}
                      <div className={`flex ${positionClass[zigPos]}`}>
                        <motion.button
                          whileHover={isUnlocked ? { scale: 1.07 } : {}}
                          whileTap={isUnlocked ? { scale: 0.94 } : {}}
                          onClick={() => isUnlocked && onSelectLevel(lvl)}
                          disabled={!isUnlocked}
                          className={`relative flex flex-col items-center justify-center rounded-2xl border-2 transition-all w-20 sm:w-24 aspect-square overflow-hidden ${
                            !isUnlocked ? 'opacity-45' : ''
                          } ${isCurrent ? 'aztlan-card-gold scale-[1.04]' : 'aztlan-card'}`}
                          style={{
                            borderColor: isCompleted
                              ? '#34D399'
                              : isCurrent
                              ? '#F5C443'
                              : isUnlocked
                              ? 'rgba(229,184,66,0.35)'
                              : 'rgba(255,255,255,0.08)',
                          }}
                        >
                          {isBoss && isUnlocked && (
                            <Crown
                              size={11}
                              className={`mb-0.5 ${isCompleted ? 'text-emerald-300' : 'text-amber-300'}`}
                            />
                          )}

                          {isUnlocked ? (
                            <>
                              <span className="text-lg font-black leading-none text-white">
                                {lvl.id}
                              </span>
                              <div className="flex items-center gap-0.5 mt-1">
                                {getTypeIcon(lvl)}
                                <span className="text-[8px] font-bold text-slate-300">
                                  {getTypeLabel(lvl)}
                                </span>
                              </div>
                              {isCompleted && (
                                <Star
                                  size={9}
                                  fill="#34D399"
                                  className="text-emerald-400 absolute top-1.5 right-1.5"
                                />
                              )}
                            </>
                          ) : (
                            <Lock size={17} className="text-slate-500" />
                          )}
                        </motion.button>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-3 pb-8">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300/80 text-center mb-2">
                Complete Daily Missions in any mode to earn Stars &amp; XP!
              </p>
              {quests.map((q) => {
                const pct = Math.min(100, Math.round((q.current / q.target) * 100));
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl space-y-2.5 ${
                      q.completed ? 'aztlan-card-gold' : 'aztlan-card'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {q.completed ? (
                          <CheckCircle2 size={18} className="text-emerald-400 flex-shrink-0" />
                        ) : (
                          <Target size={18} className="text-amber-300 flex-shrink-0" />
                        )}
                        <span className="font-black text-sm text-white">{q.description}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[10px] font-black text-amber-300 flex-shrink-0">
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
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>{q.completed ? 'Completed!' : 'In progress'}</span>
                      <span>
                        {q.current.toLocaleString()} / {q.target.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </AztlanBackdrop>
  );
};

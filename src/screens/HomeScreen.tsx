/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Trophy,
  Settings,
  Calendar,
  Map,
  Star,
  Volume2,
  VolumeX,
  RefreshCw,
  ShoppingBag,
  HelpCircle,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore, getRankForXP } from '../store/usePlayerStore';
import { AppInfo, getAppInfo } from '../lib/appServices';
import { AztlanBackdrop } from '../components/AztlanBackdrop';
import { ExplorerModal, ExplorerTab } from '../components/ExplorerModal';

interface HomeScreenProps {
  onStart: () => void;
  onLeaderboard: () => void;
  onDaily: () => void;
  onQuests: () => void;
  onJourney: () => void;
  onSettings: () => void;
  onGuide?: () => void;
  bannerPaddingPx?: number;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStart,
  onSettings,
  onLeaderboard,
  onDaily,
  onQuests,
  onJourney,
  onGuide,
  bannerPaddingPx = 0,
}) => {
  const { highScore, soundEnabled, toggleSound } = useGameStore();
  const { xp, level, stars } = usePlayerStore();
  const [explorerTab, setExplorerTab] = useState<ExplorerTab | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    void getAppInfo().then(setAppInfo);
  }, []);

  const rank = getRankForXP(xp);

  const bottomActions = [
    { id: 'home-spin-btn', label: 'SPIN', icon: RefreshCw, onClick: () => setExplorerTab('spin') },
    { id: 'home-rewards-btn', label: 'REWARDS', icon: Calendar, onClick: () => setExplorerTab('calendar') },
    { id: 'home-shop-btn', label: 'SHOP', icon: ShoppingBag, onClick: () => setExplorerTab('collections') },
    { id: 'home-leaderboard-btn', label: 'RANKS', icon: Trophy, onClick: onLeaderboard },
    { id: 'home-guide-btn', label: 'GUIDE', icon: HelpCircle, onClick: onGuide ?? onQuests },
    { id: 'home-settings-btn', label: 'OPTIONS', icon: Settings, onClick: onSettings },
  ];

  return (
    <AztlanBackdrop>
      <div
        className="flex-1 flex flex-col items-center justify-between px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{
          paddingBottom: `${Math.max(16, 16 + bannerPaddingPx)}px`,
        }}
      >
        {/* Top Row: Explorer Rank Pill & Stars */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 22 }}
          className="w-full max-w-md flex items-center justify-between gap-3 pt-3 z-10 flex-shrink-0"
        >
          <button
            type="button"
            onClick={() => setExplorerTab('collections')}
            className="aztlan-card-gold rounded-full py-1.5 pl-2 pr-4 flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-400/70 flex items-center justify-center text-lg flex-shrink-0">
              {rank.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black tracking-wide text-white uppercase">
                  CHIEFTAIN
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#1A0B2E] text-[9px] font-black">
                  LV.{level}
                </span>
              </div>
              <p className="text-[9px] font-bold tracking-[0.14em] text-amber-300/80 uppercase truncate">
                {rank.title} EXPLORER
              </p>
            </div>
          </button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => setExplorerTab('collections')}
            className="aztlan-card-gold rounded-full px-3.5 py-2 flex items-center gap-1.5"
          >
            <Star size={14} fill="#F5C443" className="text-amber-300" />
            <span className="text-sm font-black text-white">{stars}</span>
          </motion.button>
        </motion.div>

        {/* Center Brand Identity + Main Actions */}
        <div className="w-full max-w-md flex flex-col items-center my-auto py-3">
          {/* Framed Logo matching Play Store Screenshot */}
          <motion.div
            initial={{ scale: 0.86, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 190 }}
            className="flex flex-col items-center mb-5"
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-1 border-2 border-amber-400 bg-[#030C28] shadow-[0_0_26px_rgba(245,196,67,0.28)] mb-3.5">
              <img
                src="/logo.png"
                alt="Block Master"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>

            <div className="px-4 py-1 rounded-full border border-amber-400/45 bg-amber-500/10 mb-2">
              <span className="text-[9px] font-black italic tracking-[0.22em] uppercase text-amber-300">
                PREMIUM PUZZLE ADVENTURE
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-none text-center select-none">
              <span className="bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(245,196,67,0.3)]">
                BLOCK
              </span>
              <span className="text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
                MASTER
              </span>
            </h1>

            <div className="flex items-center gap-3 mt-1.5">
              <div className="h-[1px] w-7 bg-amber-400/45" />
              <span className="text-[10px] font-black italic tracking-[0.26em] uppercase text-amber-300/90">
                MASTER THE GRID
              </span>
              <div className="h-[1px] w-7 bg-amber-400/45" />
            </div>
          </motion.div>

          {/* Glossy Red-Coral Play Button */}
          <motion.div
            initial={{ scale: 0.78, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.12, type: 'spring', stiffness: 210 }}
            className="mb-6"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={onStart}
              id="home-play-btn"
              aria-label="Play Game"
              className="aztlan-btn-red w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center relative"
            >
              <div className="w-[82%] h-[82%] rounded-full border border-amber-200/40 flex items-center justify-center">
                <Play size={38} fill="#FDE68A" className="text-amber-200 ml-1 drop-shadow-md" />
              </div>
            </motion.button>
          </motion.div>

          {/* Dual Pill Row: Daily Trial & Chambers */}
          <div className="w-full max-w-sm grid grid-cols-2 gap-3 mb-3">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onDaily}
              id="home-daily-btn"
              className="aztlan-btn-red py-3.5 px-4 rounded-2xl font-black text-xs tracking-wider uppercase text-white flex items-center justify-center gap-2"
            >
              <Calendar size={14} className="text-white" />
              DAILY TRIAL
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onQuests}
              id="home-missions-btn"
              className="aztlan-card-gold py-3.5 px-4 rounded-2xl font-black text-xs tracking-wider uppercase text-white flex items-center justify-center gap-2"
            >
              <Trophy size={14} className="text-amber-300" />
              CHAMBERS
            </motion.button>
          </div>

          {/* Primary Wide Pill: Sacred Aztlan Journey */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onJourney}
            id="home-journey-btn"
            className="aztlan-card-gold w-full max-w-sm py-3.5 px-5 rounded-2xl font-black text-xs tracking-[0.14em] uppercase text-white flex items-center justify-center gap-2 mb-5"
          >
            <Map size={14} className="text-amber-300" />
            SACRED AZTLAN JOURNEY
          </motion.button>

          {/* Personal Best Card */}
          <button
            type="button"
            onClick={onLeaderboard}
            id="home-best-score-card"
            className="aztlan-card-gold px-6 py-3.5 rounded-3xl flex items-center gap-4 mb-5 min-w-[210px]"
          >
            <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/50 flex items-center justify-center">
              <Trophy size={18} className="text-amber-300" />
            </div>
            <div className="text-left">
              <p className="text-[9px] font-black italic uppercase tracking-[0.18em] text-amber-300/85">
                PERSONAL BEST
              </p>
              <p className="text-2xl font-black text-white leading-none mt-0.5">
                {highScore.toLocaleString()}
              </p>
            </div>
          </button>

          {/* Sound Toggle Square */}
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="w-11 h-11 rounded-2xl border border-white/15 bg-white/5 flex items-center justify-center text-sky-300 mb-4"
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} className="text-slate-400" />}
          </motion.button>
        </div>

        {/* Bottom Action Row + Version Footer */}
        <div className="w-full max-w-md flex flex-col items-center gap-3 z-10 flex-shrink-0">
          <div className="grid grid-cols-6 gap-2 w-full">
            {bottomActions.map((act) => (
              <motion.button
                key={act.id}
                id={act.id}
                whileTap={{ scale: 0.92 }}
                onClick={act.onClick}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="w-11 h-11 rounded-full border-2 border-amber-400 bg-[#170A2C] flex items-center justify-center shadow-[0_0_14px_rgba(245,196,67,0.18)]">
                  <act.icon size={17} className="text-amber-300" />
                </div>
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-200/85">
                  {act.label}
                </span>
              </motion.button>
            ))}
          </div>

          <p className="text-[9px] font-black italic tracking-[0.34em] uppercase text-slate-400/80 pb-1">
            {appInfo ? `V${appInfo.versionName} • BLOCK MASTER PRO` : 'V1.2.0 • BLOCK MASTER PRO'}
          </p>
        </div>
      </div>

      <ExplorerModal
        isOpen={explorerTab !== null}
        initialTab={explorerTab ?? 'collections'}
        onClose={() => setExplorerTab(null)}
      />
    </AztlanBackdrop>
  );
};

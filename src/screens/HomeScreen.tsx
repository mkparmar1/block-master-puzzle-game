/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { LayoutGrid } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore, getRankForXP } from '../store/usePlayerStore';
import { useArrowStore } from '../store/useArrowStore';
import templeArrowsArt from '../assets/art/mode_arrows.jpg';
import { AppInfo, getAppInfo, openRateAppWithVerification } from '../lib/appServices';
import { AztlanBackdrop } from '../components/AztlanBackdrop';
import { ExplorerModal, ExplorerTab } from '../components/ExplorerModal';
import { GameArt } from '../lib/gameArt';
import {
  IconCalendar3D,
  IconGear3D,
  IconGift3D,
  IconMap3D,
  IconPlay3D,
  IconShop3D,
  RankBadgeShield,
} from '../assets/GameIconsPack';

interface HomeScreenProps {
  onContinue?: () => void;
  onQuickPlay?: () => void;
  onStart: () => void;
  onLeaderboard: () => void;
  onDaily: () => void;
  onQuests: () => void;
  onJourney: () => void;
  onSettings: () => void;
  onGuide?: () => void;
  onModes?: () => void;
  /** Temple Arrows mode (hidden when not passed) */
  onArrows?: () => void;
  onTide?: () => void;
  onSudoku?: () => void;
  bannerPaddingPx?: number;
}

/** Home card for Temple Arrows: art, name, current level and a NEW badge */
const TempleArrowsCard: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const level = useArrowStore((s) => s.level);
  return (
    <motion.button
      id="home-arrows-btn"
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="relative w-full mt-3 rounded-2xl pl-2 pr-4 py-2 flex items-center gap-3 text-left"
      style={{
        background: 'linear-gradient(135deg, rgba(20,83,99,0.95) 0%, rgba(30,16,60,0.96) 60%, rgba(56,30,8,0.95) 100%)',
        border: '2px solid rgba(245,196,67,0.75)',
        boxShadow: '0 0 18px rgba(45,212,191,0.28), inset 0 2px 4px rgba(255,255,255,0.18)',
      }}
    >
      <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full text-[8px] font-black tracking-[0.14em] bg-emerald-400 text-[#06281E] shadow">
        NEW
      </span>
      <img src={templeArrowsArt} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-amber-300/60" />
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-black uppercase tracking-[0.08em] text-white leading-tight">Temple Arrows</p>
        <p className="text-[10px] font-semibold text-teal-100/85 leading-tight mt-0.5">Tap arrows out of the temple</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-[9px] font-black uppercase tracking-[0.16em] text-amber-300/85">Level</p>
        <p className="text-xl font-black text-white leading-none tabular-nums">{level}</p>
      </div>
    </motion.button>
  );
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onContinue,
  onQuickPlay,
  onStart,
  onSettings,
  onLeaderboard,
  onDaily,
  onJourney,
  onModes,
  onArrows,
  bannerPaddingPx = 0,
}) => {
  const { highScore, grid, score, isGameOver, isDailyChallenge, journeyLevel } = useGameStore();
  // A classic or custom run left mid-game is kept on the board and can be resumed
  const canContinue =
    Boolean(onContinue) &&
    !isGameOver &&
    !isDailyChallenge &&
    !journeyLevel &&
    grid.some((row) => row.some((cell) => cell !== null));
  const { xp, level, stars, playStreak, rateBonusClaimed, claimRateBonus } = usePlayerStore();
  const [explorerTab, setExplorerTab] = useState<ExplorerTab | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [rateNotice, setRateNotice] = useState<string | null>(null);

  useEffect(() => {
    void getAppInfo().then(setAppInfo);
  }, []);

  const rank = getRankForXP(xp);

  const dockActions = [
    { id: 'home-daily-btn', label: 'DAILY', renderIcon: () => <IconCalendar3D size={24} />, onClick: onDaily },
    { id: 'home-rewards-btn', label: 'REWARDS', renderIcon: () => <IconGift3D size={24} />, onClick: () => setExplorerTab('calendar') },
    { id: 'home-shop-btn', label: 'THEMES', renderIcon: () => <IconShop3D size={24} />, onClick: () => setExplorerTab('collections') },
  ];

  return (
    <AztlanBackdrop>
      <div
        className="flex-1 flex flex-col items-center justify-between px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{
          paddingBottom: `${Math.max(14, 14 + bannerPaddingPx)}px`,
        }}
      >
        {/* Top Game HUD: Rank Badge on Left, Stars + Settings on Right */}
        <motion.div
          initial={{ y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 22 }}
          className="w-full max-w-md flex items-center justify-between gap-2 pt-3 z-10 flex-shrink-0"
        >
          <button
            type="button"
            onClick={() => setExplorerTab('collections')}
            className="aztlan-card-gold rounded-full py-1.5 pl-1.5 pr-3.5 flex items-center gap-2 text-left"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/75 flex items-center justify-center flex-shrink-0">
              <RankBadgeShield size={24} level={level} />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-black tracking-wide text-white uppercase">
                LV.{level}
              </span>
              <span className="text-[10px] font-bold tracking-wider text-amber-300/90 uppercase">
                {rank.title}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {(playStreak ?? 0) > 0 && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setExplorerTab('calendar')}
                className="aztlan-card-gold rounded-full px-2.5 py-1.5 flex items-center gap-1"
                aria-label="Play Streak"
              >
                <span className="text-sm leading-none">🔥</span>
                <span className="text-xs font-black text-amber-300 tabular-nums">{playStreak}d</span>
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setExplorerTab('collections')}
              className="aztlan-card-gold rounded-full px-3 py-1.5 flex items-center gap-1.5"
            >
              <img src="/assets/game/star-coin.jpg" alt="Stars" className="w-5 h-5 rounded-full object-cover border border-amber-300" />
              <span className="text-sm font-black text-white tabular-nums">{stars}</span>
            </motion.button>

            <motion.button
              id="home-settings-btn"
              whileTap={{ scale: 0.9 }}
              onClick={onSettings}
              aria-label="Settings"
              className="w-10 h-10 rounded-full border-2 border-amber-400/80 bg-[#1B0B33]/95 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
            >
              <IconGear3D size={20} />
            </motion.button>
          </div>
        </motion.div>

        {/* Center Hero: Gem Emblem + Title + Trophy Plaque + 2-Tier 3D Play Controls */}
        <div className="w-full max-w-sm flex flex-col items-center my-auto py-2">
          {/* Floating Gem Cluster around Main Logo */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
            className="flex flex-col items-center mb-5"
          >
            <div className="relative flex items-center justify-center mb-3">
              {/* Left & Right Accent Gem Cubes */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-9 h-9 rounded-lg overflow-hidden border border-amber-300/70 shadow-lg -rotate-12 -mr-2 z-0 opacity-90"
              >
                <GameArt name="block_cyan" fallback={<div className="w-full h-full bg-cyan-400" />} className="w-full h-full object-cover" />
              </motion.div>

              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-3xl p-1 border-2 border-amber-400 bg-[#0C0518] shadow-[0_0_32px_rgba(245,196,67,0.42)] overflow-hidden z-10">
                <img
                  src="/logo.jpg"
                  alt="Block Master"
                  className="w-full h-full object-cover rounded-2xl"
                />
              </div>

              <motion.div
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                className="w-9 h-9 rounded-lg overflow-hidden border border-amber-300/70 shadow-lg rotate-12 -ml-2 z-0 opacity-90"
              >
                <GameArt name="block_red" fallback={<div className="w-full h-full bg-rose-500" />} className="w-full h-full object-cover" />
              </motion.div>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-none text-center select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
              <span className="bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 bg-clip-text text-transparent">
                BLOCK
              </span>
              <span className="text-white">MASTER</span>
            </h1>

            <div className="flex items-center gap-3 mt-1.5">
              <div className="h-[1px] w-8 bg-amber-400/50" />
              <span className="text-[10px] font-black italic tracking-[0.26em] uppercase text-amber-300/90">
                MASTER THE GRID
              </span>
              <div className="h-[1px] w-8 bg-amber-400/50" />
            </div>
          </motion.div>

          {/* Best Score Trophy Plaque */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onLeaderboard}
            id="home-best-score-card"
            className="aztlan-card-gold px-6 py-2.5 rounded-full flex items-center gap-3 mb-6"
          >
            <img src="/assets/game/trophy.jpg" alt="Best" className="w-6 h-6 rounded-full object-cover border border-amber-300" />
            <span className="text-[10px] font-black italic uppercase tracking-[0.18em] text-amber-300/90">
              BEST
            </span>
            <span className="text-xl font-black text-white leading-none tabular-nums">
              {highScore.toLocaleString()}
            </span>
          </motion.button>

          {/* Tier 1: Hero 3D Play Button(s) */}
          {canContinue ? (
            <div className="grid grid-cols-2 gap-3 w-full mb-3.5">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onContinue}
                id="home-continue-btn"
                className="game-btn-continue py-3.5 px-3 rounded-2xl font-black uppercase flex flex-col items-center justify-center gap-0.5"
              >
                <span className="flex items-center gap-1.5 text-sm tracking-wider">
                  <IconPlay3D size={17} />
                  CONTINUE
                </span>
                <span className="text-[11px] font-black tabular-nums opacity-85">
                  {score.toLocaleString()} pts
                </span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onQuickPlay ?? onStart}
                id="home-play-btn"
                className="game-btn-play py-3.5 px-3 rounded-2xl font-black uppercase text-white flex flex-col items-center justify-center gap-0.5"
              >
                <span className="flex items-center gap-1.5 text-sm tracking-wider">
                  <IconPlay3D size={17} />
                  NEW GAME
                </span>
                <span className="text-[11px] font-black opacity-85 normal-case">
                  Classic 8×8
                </span>
              </motion.button>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={onQuickPlay ?? onStart}
              id="home-play-btn"
              className="game-btn-play w-full py-4 sm:py-4.5 px-6 rounded-2xl font-black text-lg sm:text-xl tracking-wider uppercase text-white flex items-center justify-center gap-3 mb-3.5"
            >
              <IconPlay3D size={22} />
              <span>PLAY CLASSIC</span>
              <span className="ml-1 px-2 py-0.5 rounded-full bg-black/25 border border-white/25 text-[10px] font-black tracking-widest">
                8×8
              </span>
            </motion.button>
          )}

          {/* Tier 2: 2 Rich 3D Mode Cards (Adventure + All Modes) */}
          <div className="grid grid-cols-2 gap-3 w-full">
            <motion.button
              id="home-journey-btn"
              whileTap={{ scale: 0.96 }}
              onClick={onJourney}
              className="game-tile-adventure relative rounded-2xl px-3 py-3.5 flex flex-col items-center justify-center gap-1.5 text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center">
                <IconMap3D size={24} />
              </div>
              <span className="text-[13px] font-black uppercase tracking-[0.08em] text-white leading-tight">
                Adventure
              </span>
              <span className="text-[10px] font-semibold text-amber-200/80 leading-tight">
                Temple stages
              </span>
            </motion.button>

            <motion.button
              id="home-modes-btn"
              whileTap={{ scale: 0.96 }}
              onClick={onModes ?? onStart}
              className="game-tile-modes relative rounded-2xl px-3 py-3.5 flex flex-col items-center justify-center gap-1.5 text-center"
            >
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[8px] font-black tracking-[0.14em] whitespace-nowrap bg-emerald-400 text-[#06281E] shadow">
                RISING TIDE
              </span>
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-sky-300/60 bg-sky-500/20 flex items-center justify-center">
                <GameArt
                  name="tile_rainbow"
                  fallback={<LayoutGrid size={22} className="text-sky-200" />}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-[13px] font-black uppercase tracking-[0.08em] text-white leading-tight">
                Game Modes
              </span>
              <span className="text-[10px] font-semibold text-sky-200/85 leading-tight">
                Tide · Sudoku · Bomb
              </span>
            </motion.button>
          </div>

          {/* Temple Arrows: new mode, full-width card with the current level */}
          {onArrows && <TempleArrowsCard onClick={onArrows} />}
        </div>

        {/* Carved Bottom Game Dock (3 Pedestals) + Version Footer */}
        <div className="w-full max-w-sm flex flex-col items-center gap-2 z-10 flex-shrink-0">
          {!rateBonusClaimed && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setRateNotice(null);
                void openRateAppWithVerification((completed) => {
                  if (completed) {
                    claimRateBonus(50);
                  } else {
                    setRateNotice('Finish rating on Google Play first to get +50 ★');
                    setTimeout(() => setRateNotice(null), 4000);
                  }
                });
              }}
              className="w-full px-4 py-2 rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-purple-900/60 to-amber-500/20 flex items-center justify-between shadow-[0_4px_16px_rgba(245,158,11,0.2)]"
            >
              <div className="flex items-center gap-2 text-left">
                <span className="text-amber-300 text-xs tracking-tighter">★★★★★</span>
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-100">
                  {rateNotice ?? 'Enjoying the game? Rate Us!'}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-400 to-orange-500 text-[#1A0B2E] flex-shrink-0">
                +50 ★
              </span>
            </motion.button>
          )}
          <div className="aztlan-card-gold w-full rounded-3xl px-4 py-2.5 grid grid-cols-3 gap-2">
            {dockActions.map((act) => (
              <motion.button
                key={act.id}
                id={act.id}
                whileTap={{ scale: 0.92 }}
                onClick={act.onClick}
                className="flex flex-col items-center gap-1 py-0.5"
              >
                <div className="w-11 h-11 rounded-2xl border border-amber-400/70 bg-gradient-to-b from-[#2A144A] to-[#140826] flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_2px_rgba(255,255,255,0.2)]">
                  {act.renderIcon()}
                </div>
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-200/90">
                  {act.label}
                </span>
              </motion.button>
            ))}
          </div>

          <p className="text-[9px] font-black italic tracking-[0.32em] uppercase text-slate-400/80 pb-0.5">
            {appInfo && appInfo.versionName !== 'web' ? `V${appInfo.versionName} • BLOCK MASTER` : 'V1.2.6 • BLOCK MASTER'}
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

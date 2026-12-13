/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Grid3x3, LayoutGrid, Waves } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore, getRankForXP } from '../store/usePlayerStore';
import { AppInfo, getAppInfo } from '../lib/appServices';
import { AztlanBackdrop } from '../components/AztlanBackdrop';
import { ExplorerModal, ExplorerTab } from '../components/ExplorerModal';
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
  onTide?: () => void;
  onSudoku?: () => void;
  bannerPaddingPx?: number;
}

/** A mode tile in the Home 2-column grid */
const ModeTile: React.FC<{
  id: string;
  onClick?: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: { text: string; className: string };
  className?: string;
  style?: React.CSSProperties;
}> = ({ id, onClick, icon, title, subtitle, badge, className = '', style }) => (
  <motion.button
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    id={id}
    className={`relative rounded-2xl px-2.5 pt-3.5 pb-2.5 flex flex-col items-center justify-center gap-1 text-center min-h-[86px] ${className}`}
    style={style}
  >
    {badge && (
      <span className={`absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[8px] font-black tracking-[0.14em] whitespace-nowrap shadow ${badge.className}`}>
        {badge.text}
      </span>
    )}
    {icon}
    <span className="text-[13px] font-black uppercase tracking-[0.08em] text-white leading-tight">{title}</span>
    <span className="text-[10px] font-semibold text-white/75 leading-tight">{subtitle}</span>
  </motion.button>
);

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onContinue,
  onQuickPlay,
  onStart,
  onSettings,
  onLeaderboard,
  onDaily,
  onJourney,
  onModes,
  onTide,
  onSudoku,
  bannerPaddingPx = 0,
}) => {
  const { highScore, grid, score, isGameOver, isDailyChallenge, journeyLevel, tideBest } = useGameStore();
  // A classic or custom run left mid-game is kept on the board and can be resumed
  const canContinue =
    Boolean(onContinue) &&
    !isGameOver &&
    !isDailyChallenge &&
    !journeyLevel &&
    grid.some((row) => row.some((cell) => cell !== null));
  const { xp, level, stars } = usePlayerStore();
  const [explorerTab, setExplorerTab] = useState<ExplorerTab | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    void getAppInfo().then(setAppInfo);
  }, []);

  const rank = getRankForXP(xp);

  const bottomActions = [
    { id: 'home-daily-btn', label: 'DAILY', renderIcon: () => <IconCalendar3D size={22} />, onClick: onDaily },
    { id: 'home-rewards-btn', label: 'REWARDS', renderIcon: () => <IconGift3D size={22} />, onClick: () => setExplorerTab('calendar') },
    { id: 'home-shop-btn', label: 'THEMES', renderIcon: () => <IconShop3D size={22} />, onClick: () => setExplorerTab('collections') },
    { id: 'home-settings-btn', label: 'OPTIONS', renderIcon: () => <IconGear3D size={22} />, onClick: onSettings },
  ];

  return (
    <AztlanBackdrop>
      <div
        className="flex-1 flex flex-col items-center justify-between px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{
          paddingBottom: `${Math.max(16, 16 + bannerPaddingPx)}px`,
        }}
      >
        {/* Top Row: Compact Explorer Rank Pill & Stars */}
        <motion.div
          initial={{ y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 22 }}
          className="w-full max-w-md flex items-center justify-between gap-3 pt-3 z-10 flex-shrink-0"
        >
          <button
            type="button"
            onClick={() => setExplorerTab('collections')}
            className="aztlan-card-gold rounded-full py-1.5 pl-2 pr-3.5 flex items-center gap-2 text-left"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/70 flex items-center justify-center flex-shrink-0">
              <RankBadgeShield size={26} level={level} />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-black tracking-wide text-white uppercase">
                LV.{level}
              </span>
              <span className="text-[10px] font-bold tracking-wider text-amber-300/85 uppercase">
                {rank.title}
              </span>
            </div>
          </button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => setExplorerTab('collections')}
            className="aztlan-card-gold rounded-full px-3 py-1.5 flex items-center gap-1.5"
          >
            <img src="/assets/game/star-coin.jpg" alt="Stars" className="w-5 h-5 rounded-full object-cover border border-amber-300" />
            <span className="text-sm font-black text-white">{stars}</span>
          </motion.button>
        </motion.div>

        {/* Center Brand Identity + 2 Clear Primary Modes */}
        <div className="w-full max-w-sm flex flex-col items-center my-auto py-3">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
            className="flex flex-col items-center mb-6"
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-1 border-2 border-amber-400 bg-[#0C0518] shadow-[0_0_26px_rgba(245,196,67,0.32)] mb-3.5 overflow-hidden">
              <img
                src="/logo.jpg"
                alt="Block Master"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-none text-center select-none">
              <span className="bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 bg-clip-text text-transparent">
                BLOCK
              </span>
              <span className="text-white">MASTER</span>
            </h1>

            <div className="flex items-center gap-3 mt-1.5">
              <div className="h-[1px] w-7 bg-amber-400/45" />
              <span className="text-[10px] font-black italic tracking-[0.26em] uppercase text-amber-300/90">
                MASTER THE GRID
              </span>
              <div className="h-[1px] w-7 bg-amber-400/45" />
            </div>
          </motion.div>

          {/* Personal Best Trophy Strip */}
          <button
            type="button"
            onClick={onLeaderboard}
            id="home-best-score-card"
            className="aztlan-card-gold px-6 py-3 rounded-full flex items-center gap-3 mb-6"
          >
            <img src="/assets/game/trophy.jpg" alt="Best" className="w-6 h-6 rounded-full object-cover border border-amber-300" />
            <span className="text-[10px] font-black italic uppercase tracking-[0.16em] text-amber-300/85">
              BEST
            </span>
            <span className="text-xl font-black text-white leading-none">
              {highScore.toLocaleString()}
            </span>
          </button>

          {/* Play: Continue + New Game side by side when a run is saved, otherwise one wide Classic Play */}
          {canContinue ? (
            <div className="grid grid-cols-2 gap-2.5 w-full mb-2.5">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onContinue}
                id="home-continue-btn"
                className="aztlan-btn-emerald py-3.5 px-3 rounded-2xl font-black uppercase flex flex-col items-center justify-center gap-0.5"
              >
                <span className="flex items-center gap-1.5 text-sm tracking-wider"><IconPlay3D size={16} />CONTINUE</span>
                <span className="text-[11px] font-black tabular-nums opacity-80">{score.toLocaleString()} pts</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onQuickPlay ?? onStart}
                id="home-play-btn"
                className="aztlan-btn-red py-3.5 px-3 rounded-2xl font-black uppercase text-white flex flex-col items-center justify-center gap-0.5 shadow-[0_10px_28px_rgba(220,38,38,0.4)]"
              >
                <span className="flex items-center gap-1.5 text-sm tracking-wider"><IconPlay3D size={16} />NEW GAME</span>
                <span className="text-[11px] font-black opacity-80 normal-case">Classic 8×8</span>
              </motion.button>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onQuickPlay ?? onStart}
              id="home-play-btn"
              className="aztlan-btn-red w-full py-3.5 sm:py-4.5 px-6 rounded-full font-black text-base sm:text-lg tracking-wider uppercase text-white flex items-center justify-center gap-3 mb-2.5 shadow-[0_10px_28px_rgba(220,38,38,0.45)]"
            >
              <IconPlay3D size={20} />
              CLASSIC PLAY
            </motion.button>
          )}

          {/* Modes: 2 × 2 tiles */}
          <div className="grid grid-cols-2 gap-2.5 w-full">
            {onTide && (
              <ModeTile
                id="home-tide-btn"
                onClick={onTide}
                icon={<Waves size={24} className="text-sky-100" />}
                title="Rising Tide"
                subtitle={tideBest > 0 ? `Best ${tideBest.toLocaleString()}` : 'Rows push in'}
                badge={{ text: 'DAILY PICK', className: 'bg-amber-300 text-[#1A0B2E]' }}
                style={{
                  background: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 55%, #4C1D95 100%)',
                  border: '2px solid rgba(125,211,252,0.8)',
                  boxShadow: '0 0 18px rgba(56,189,248,0.45), inset 0 2px 4px rgba(255,255,255,0.3)',
                }}
              />
            )}
            <ModeTile
              id="home-journey-btn"
              onClick={onJourney}
              icon={<IconMap3D size={24} />}
              title="Adventure"
              subtitle="Temple chambers"
              className="aztlan-card-gold"
            />
            {onSudoku && (
              <ModeTile
                id="home-sudoku-btn"
                onClick={onSudoku}
                icon={<Grid3x3 size={24} className="text-violet-100" />}
                title="Block Sudoku"
                subtitle="9×9 · squares clear"
                style={{
                  background: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 55%, #2E1065 100%)',
                  border: '2px solid rgba(196,181,253,0.7)',
                  boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.25)',
                }}
              />
            )}
            <ModeTile
              id="home-modes-btn"
              onClick={onModes ?? onStart}
              icon={<LayoutGrid size={24} className="text-amber-300" />}
              title="More Modes"
              subtitle="Bomb Rush · Zen · Custom"
              badge={{ text: 'NEW', className: 'bg-emerald-400 text-[#06281E]' }}
              className="border-2 border-amber-400/40 bg-white/5"
            />
          </div>
        </div>

        {/* Clean 4-Icon Bottom Bar + Version Footer */}
        <div className="w-full max-w-sm flex flex-col items-center gap-2 sm:gap-3 z-10 flex-shrink-0">
          <div className="grid grid-cols-4 gap-2 sm:gap-3 w-full">
            {bottomActions.map((act) => (
              <motion.button
                key={act.id}
                id={act.id}
                whileTap={{ scale: 0.92 }}
                onClick={act.onClick}
                className="flex flex-col items-center gap-1"
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-amber-400 bg-[#170A2C] flex items-center justify-center shadow-[0_0_14px_rgba(245,196,67,0.18)]">
                  {act.renderIcon()}
                </div>
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-200/85">
                  {act.label}
                </span>
              </motion.button>
            ))}
          </div>

          <p className="text-[9px] font-black italic tracking-[0.34em] uppercase text-slate-400/80 pb-1">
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

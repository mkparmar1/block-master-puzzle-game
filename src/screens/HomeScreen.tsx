/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Gamepad2, Gift, Map, MapPin, Palette, Play, Plus, Settings } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore, getRankForXP } from '../store/usePlayerStore';
import { AppInfo, getAppInfo } from '../lib/appServices';
import { ExplorerModal, ExplorerTab } from '../components/ExplorerModal';
import { DotWidgetsHomeBanner } from '../components/HouseAdCard';
import { useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';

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

const PURPLE_PILL_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, #5B2890 0%, #381562 55%, #240B42 100%)',
  border: '2px solid #F5C443',
  boxShadow: '0 4px 0 #1A0633, 0 8px 18px rgba(0,0,0,0.52), inset 0 2px 3px rgba(255,255,255,0.28)',
};

const DOCK_TILE_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, #3D1B54 0%, #240E34 65%, #170822 100%)',
  border: '2px solid #EAB308',
  boxShadow: '0 4px 0 #11051B, 0 8px 16px rgba(0,0,0,0.5), inset 0 2px 2px rgba(255,255,255,0.2)',
};

/** Golden stylized bow-and-arrow SVG matching the reference Temple Arrows pill icon */
const GoldenBowIcon: React.FC = () => (
  <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M9 11 C15 7, 25 11, 25 25" stroke="#FBBF24" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M9 11 L25 25" stroke="#FEF3C7" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
    <line x1="8" y1="28" x2="27" y2="9" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
    <polygon points="30,6 22,8.5 27.5,14" fill="#FEF08A" stroke="#92400E" strokeWidth="1" strokeLinejoin="round" />
    <polygon points="7,29 10.5,27 9,25.5" fill="#FDE68A" />
  </svg>
);

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onContinue,
  onQuickPlay,
  onStart,
  onSettings,
  onJourney,
  onModes,
  onArrows,
  bannerPaddingPx = 0,
}) => {
  const { grid, score, isGameOver, isDailyChallenge, journeyLevel } = useGameStore();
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

  const rankInitial = (getRankForXP(xp).title[0] || 'M').toUpperCase();
  const homeBgSrc = useThemeBackdropSrc('home');

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1B1028' }}>
      {/* Theme-consistent Home Hero Backdrop */}
      <img
        src={homeBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-top z-0 select-none"
      />
      {/* Subtle lower shading so pill buttons pop crisply against sunlit steps */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'linear-gradient(180deg, rgba(16,8,30,0.06) 0%, rgba(16,8,30,0.02) 48%, rgba(16,8,30,0.34) 100%)' }}
      />
      <ThemeAtmosphere />

      <div
        className="relative z-10 h-full w-full flex flex-col items-center justify-between px-4 pt-safe overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{ paddingBottom: `${Math.max(14, 14 + bannerPaddingPx)}px` }}
      >
        {/* Top Bar: [M] Lv.1 on Left | [coin] 120 [+] & Gear on Right */}
        <motion.div
          initial={{ y: -14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 22 }}
          className="w-full max-w-md flex items-center justify-between gap-2 pt-3 flex-shrink-0"
        >
          <button
            type="button"
            onClick={() => setExplorerTab('collections')}
            className="relative flex items-center rounded-full pl-9 pr-4 py-1.5"
            style={{
              background: 'linear-gradient(180deg, #3B1A5E 0%, #210B3B 100%)',
              border: '2px solid #F5C443',
              boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
            }}
          >
            <div
              className="absolute -left-1 w-10 h-10 rounded-full flex items-center justify-center font-black text-lg text-white"
              style={{
                background: 'linear-gradient(180deg, #5B2E91 0%, #2D1154 100%)',
                border: '2.5px solid #FCD34D',
                boxShadow: '0 3px 8px rgba(0,0,0,0.5), inset 0 2px 3px rgba(255,255,255,0.25)',
              }}
            >
              {rankInitial}
            </div>
            <span className="text-sm font-black tracking-wide text-white tabular-nums pl-1.5">Lv.{level}</span>
          </button>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setExplorerTab('collections')}
              className="rounded-full pl-1.5 pr-1.5 py-1 flex items-center gap-2"
              style={{
                background: 'linear-gradient(180deg, #3B1A5E 0%, #210B3B 100%)',
                border: '2px solid #F5C443',
                boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
              }}
            >
              <img src="/assets/game/star-coin.jpg" alt="Stars" className="w-6 h-6 rounded-full object-cover border border-amber-300" />
              <span className="text-sm font-black text-white tabular-nums min-w-[26px] text-center">{stars}</span>
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{
                  background: 'linear-gradient(180deg, #4ADE80 0%, #16A34A 100%)',
                  border: '1.5px solid #BBF7D0',
                  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.5)',
                }}
              >
                <Plus size={14} strokeWidth={3.5} className="text-white" />
              </span>
            </motion.button>

            <motion.button
              id="home-settings-btn"
              whileTap={{ scale: 0.9 }}
              onClick={onSettings}
              aria-label="Settings"
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(180deg, #3B1A5E 0%, #210B3B 100%)',
                border: '2px solid #F5C443',
                boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
              }}
            >
              <Settings size={21} strokeWidth={2.5} className="text-amber-300 fill-amber-400/30" />
            </motion.button>
          </div>
        </motion.div>

        {/* Spacer letting the smiling glowing-eye stone guardian shine clearly at top-center */}
        <div className="flex-1 min-h-[12vh]" />

        {/* Logo + Tagline + PLAY Pill + Secondary Pills + 3-Tile Bottom Dock */}
        <div className="w-full max-w-[350px] flex flex-col items-center flex-shrink-0">
          {/* 3D Cartoon Golden BLOCK MASTER PUZZLE Transparent Logo */}
          <motion.img
            src="/assets/game/block-master-logo.png"
            alt="Block Master Puzzle"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 210, damping: 18 }}
            className="w-[86%] max-w-[295px] h-auto select-none pointer-events-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
            draggable={false}
          />

          {/* — MASTER THE GRID — */}
          <div className="flex items-center justify-center gap-2.5 w-full mt-1 mb-3.5">
            <span className="h-[1.5px] w-7 rounded-full bg-amber-200/80" />
            <span className="text-[11px] font-black uppercase tracking-[0.24em] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              MASTER THE GRID
            </span>
            <span className="h-[1.5px] w-7 rounded-full bg-amber-200/80" />
          </div>

          {/* Glossy Sunny Yellow-to-Orange Pill PLAY Button with dark-brown text */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={canContinue ? onContinue : (onQuickPlay ?? onStart)}
            id="home-play-btn"
            className="w-full py-3.5 px-6 rounded-full flex items-center justify-center gap-3 mb-4 relative overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, #FFF066 0%, #FFC91A 45%, #F59E0B 82%, #D97706 100%)',
              border: '3px solid #FEF08A',
              boxShadow: '0 6px 0 #92400E, 0 12px 26px rgba(245,158,11,0.5), inset 0 4px 6px rgba(255,255,255,0.65)',
            }}
          >
            <Play size={26} fill="#5C2300" color="#5C2300" strokeWidth={2} />
            <span
              className="text-3xl font-black uppercase tracking-wider leading-none"
              style={{ color: '#5C2300', textShadow: '0 1px 0 rgba(255,255,255,0.45)' }}
            >
              PLAY
            </span>
            {canContinue && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-[#5C2300]/15 text-[10px] font-black text-[#5C2300] tabular-nums">
                {score.toLocaleString()}
              </span>
            )}
          </motion.button>

          {/* Secondary Row: Pill TEMPLE ARROWS | Pill GAME MODES */}
          <div className="grid grid-cols-2 gap-3 w-full mb-4">
            {onArrows && (
              <motion.button
                id="home-arrows-btn"
                whileTap={{ scale: 0.95 }}
                onClick={onArrows}
                className="rounded-full py-2.5 px-3 flex items-center justify-center gap-2"
                style={PURPLE_PILL_STYLE}
              >
                <GoldenBowIcon />
                <span className="text-[12px] font-black uppercase tracking-[0.04em] text-white leading-[1.08] text-left">
                  Temple<br />Arrows
                </span>
              </motion.button>
            )}

            <motion.button
              id="home-modes-btn"
              whileTap={{ scale: 0.95 }}
              onClick={onModes ?? onStart}
              className={`rounded-full py-2.5 px-3 flex items-center justify-center gap-2 ${!onArrows ? 'col-span-2' : ''}`}
              style={PURPLE_PILL_STYLE}
            >
              <Gamepad2 size={28} className="text-indigo-100 fill-indigo-200/80 flex-shrink-0" strokeWidth={2} />
              <span className="text-[12px] font-black uppercase tracking-[0.04em] text-white leading-[1.08] text-left">
                Game<br />Modes
              </span>
            </motion.button>
          </div>

          {/* Bottom 3-Tile Dock: ADVENTURE | REWARDS (1 badge) | THEMES */}
          <div className="grid grid-cols-3 gap-2.5 w-full mb-1.5">
            <motion.button
              id="home-journey-btn"
              whileTap={{ scale: 0.94 }}
              onClick={onJourney}
              className="relative rounded-2xl py-2.5 px-2 flex flex-col items-center justify-center gap-1"
              style={DOCK_TILE_STYLE}
            >
              <div className="relative">
                <Map size={28} className="text-amber-300 fill-amber-400/85" strokeWidth={2} />
                <MapPin size={14} className="absolute -top-1 -right-1 text-rose-500 fill-rose-500 drop-shadow" />
              </div>
              <span className="text-[9.5px] font-black uppercase tracking-[0.08em] text-white leading-none">
                Adventure
              </span>
            </motion.button>

            <motion.button
              id="home-rewards-btn"
              whileTap={{ scale: 0.94 }}
              onClick={() => setExplorerTab('calendar')}
              className="relative rounded-2xl py-2.5 px-2 flex flex-col items-center justify-center gap-1"
              style={DOCK_TILE_STYLE}
            >
              <span className="absolute -top-2 -right-1.5 w-6 h-6 rounded-full bg-rose-500 border-2 border-white text-[11px] font-black text-white flex items-center justify-center shadow-md">
                1
              </span>
              <Gift size={28} className="text-amber-300 fill-amber-400/85" strokeWidth={2} />
              <span className="text-[9.5px] font-black uppercase tracking-[0.08em] text-white leading-none">
                Rewards
              </span>
            </motion.button>

            <motion.button
              id="home-shop-btn"
              whileTap={{ scale: 0.94 }}
              onClick={() => setExplorerTab('collections')}
              className="relative rounded-2xl py-2.5 px-2 flex flex-col items-center justify-center gap-1"
              style={DOCK_TILE_STYLE}
            >
              <Palette size={28} className="text-amber-300 fill-amber-400/85" strokeWidth={2} />
              <span className="text-[9.5px] font-black uppercase tracking-[0.08em] text-white leading-none">
                Themes
              </span>
            </motion.button>
          </div>

          {/* Small Personal App Promo Banner — Home Screen Only */}
          <div className="w-full mt-1 mb-1">
            <DotWidgetsHomeBanner />
          </div>

          <p className="text-[8.5px] font-black italic tracking-[0.26em] uppercase text-white/65 drop-shadow">
            {appInfo && appInfo.versionName !== 'web' ? `V${appInfo.versionName} • BLOCK MASTER` : 'V1.6.1 • BLOCK MASTER'}
          </p>
        </div>
      </div>

      <ExplorerModal
        isOpen={explorerTab !== null}
        initialTab={explorerTab ?? 'collections'}
        onClose={() => setExplorerTab(null)}
      />
    </div>
  );
};

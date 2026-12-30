/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Compass, Star, CheckCircle2, Zap, Hammer, Play } from 'lucide-react';
import { IconCheck3D, IconCloseX3D, IconSpinWheel3D } from '../assets/GameIconsPack';
import { SpinWheelPointer } from '../assets/GameVfxPack';
import { RELIC_SETS } from '../lib/relics';
import { getActiveSeasonalEvent } from '../lib/events';
import { SuccessModalHeader } from './SuccessModalStyles';
import { safeConfetti as confetti } from '../lib/safeConfetti';
import { usePlayerStore, BlockSkin, getSkinUnlockLevel } from '../store/usePlayerStore';
import { Cell } from './Cell';
import { ThemePicker } from './ThemePicker';
import { useThemeStore } from '../store/useThemeStore';
import { AdsStateSnapshot, getAdsState, onAdsStateUpdated, showRewardedAd } from '../lib/appServices';
import { useBackHandler } from '../lib/backHandlers';
import { BOARD_STYLES, BoardStyleId } from '../lib/boardStyles';
import { artUrl, hasGemArtSkin, ArtName } from '../lib/gameArt';

export type ExplorerTab = 'collections' | 'calendar' | 'spin';

interface ExplorerModalProps {
  isOpen: boolean;
  initialTab: ExplorerTab;
  onClose: () => void;
}

const DAILY_REWARDS = [
  { day: 1, stars: 10 },
  { day: 2, stars: 20 },
  { day: 3, stars: 30 },
  { day: 4, stars: 50 },
  { day: 5, stars: 75 },
  { day: 6, stars: 100 },
  { day: 7, stars: 250 },
];

const SPIN_WEDGES = [
  { label: '200 STARS', stars: 200, charges: 0, icon: '🏆', color: '#F59E0B' },
  { label: '15 STARS', stars: 15, charges: 0, icon: '🐯', color: '#FBBF24' },
  { label: '30 STARS', stars: 30, charges: 0, icon: '💎', color: '#60A5FA' },
  { label: '50 STARS', stars: 50, charges: 0, icon: '🌟', color: '#FACC15' },
  { label: '150 STARS', stars: 150, charges: 0, icon: '👑', color: '#F472B6' },
  { label: '+1 CHARGE', stars: 0, charges: 1, icon: '⚡', color: '#FB923C' },
];

const SPIN_COOLDOWN_MS = 4 * 60 * 60 * 1000;

const COLLECTION_THEMES = [
  { id: 'aztlan_classic', title: 'Classic', subtitle: 'TEMPLE GATE', swatch: '#1E1136', img: '/assets/bg/temple-home-bright.jpg', cost: 0 },
  { id: 'emerald_jungle', title: 'Jungle', subtitle: 'EMERALD', swatch: '#0D3B26', img: '/assets/bg/emerald-jungle.jpg', cost: 0 },
  { id: 'arctic', title: 'Ocean Ice', subtitle: 'CRYSTAL FROST', swatch: '#0B2942', img: '/assets/bg/arctic-ice.jpg', cost: 250 },
  { id: 'volcano_caldera', title: 'Volcano', subtitle: 'OBSIDIAN MAGMA', swatch: '#3B1115', img: '/assets/bg/volcano-lava.jpg', cost: 200 },
  { id: 'sunset', title: 'Palace', subtitle: 'ROYAL TREASURE', swatch: '#422006', img: '/assets/bg/golden-palace.jpg', cost: 300 },
  { id: 'cyber_matrix', title: 'Neon', subtitle: 'SYNTHWAVE GRID', swatch: '#1E1B4B', img: '/assets/bg/cyber-neon.jpg', cost: 350 },
  { id: 'sakura_zen', title: 'Sakura Zen', subtitle: 'BLOSSOM GARDEN', swatch: '#4A1238', img: '/assets/bg/sakura-zen.jpg', cost: 150 },
  { id: 'desert_gold', title: 'Pharaoh', subtitle: 'DESERT GOLD', swatch: '#45210A', img: '/assets/bg/golden-palace.jpg', cost: 180 },
  { id: 'aurora_night', title: 'Aurora', subtitle: 'NORTHERN LIGHTS', swatch: '#0E313E', img: '/assets/bg/aurora-night.jpg', cost: 220 },
  { id: 'royal_amethyst', title: 'Amethyst', subtitle: 'CRYSTAL HALL', swatch: '#2E1054', img: '/assets/bg/aztec-temple.jpg', cost: 250 },
  { id: 'storm_thunder', title: 'Storm', subtitle: 'THUNDER BOLT', swatch: '#112252', img: '/assets/bg/cyber-neon.jpg', cost: 280 },
  { id: 'atlantis_coral', title: 'Atlantis', subtitle: 'OCEAN TEMPLE', swatch: '#0A3846', img: '/assets/bg/atlantis-coral.jpg', cost: 320 },
];

const COLLECTION_SKINS: Array<{ id: BlockSkin; title: string; subtitle: string; cost: number }> = [
  { id: 'aztec_bevel', title: 'Aztec Bevel', subtitle: 'GLOSSY CRYSTAL', cost: 0 },
  { id: 'gold_aztec', title: 'Gold Aztec', subtitle: 'SOLID GOLD', cost: 120 },
  { id: 'fire_3d', title: 'Fire Magma', subtitle: '3D MOLTEN LAVA', cost: 140 },
  { id: 'ice_3d', title: 'Frost Ice', subtitle: '3D FROZEN CUBE', cost: 140 },
  { id: 'nature_3d', title: 'Nature Leaf', subtitle: '3D JUNGLE GEM', cost: 140 },
  { id: 'galaxy_3d', title: 'Cosmic Galaxy', subtitle: '3D STARLIGHT', cost: 180 },
  { id: 'candy_3d', title: 'Glossy Candy', subtitle: '3D JELLY DOME', cost: 180 },
  { id: 'cyber_3d', title: 'Cyber Circuit', subtitle: '3D NEON TECH', cost: 200 },
  { id: 'classic', title: 'Classic', subtitle: 'BEVEL & SHINE', cost: 0 },
  { id: 'neon', title: 'Neon', subtitle: 'GLOW PULSE', cost: 0 },
  { id: 'crystal', title: 'Crystal', subtitle: 'FROSTED ICE', cost: 0 },
  { id: 'matrix', title: 'Matrix', subtitle: 'CODE RAIN', cost: 0 },
  { id: 'gold', title: 'Gold', subtitle: 'LIQUID METAL', cost: 0 },
];

export const ExplorerModal: React.FC<ExplorerModalProps> = ({ isOpen, initialTab, onClose }) => {
  const [tab, setTab] = useState<ExplorerTab>(initialTab);
  const [collectionSubTab, setCollectionSubTab] = useState<'themes' | 'skins' | 'boards'>('themes');
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinMessage, setSpinMessage] = useState<string | null>(null);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [adsState, setAdsState] = useState<AdsStateSnapshot | null>(null);
  const [rewardAdBusy, setRewardAdBusy] = useState(false);

  useEffect(() => {
    void getAdsState().then(setAdsState);
    let unsub: (() => void) | undefined;
    void onAdsStateUpdated(setAdsState).then((fn) => {
      unsub = fn;
    });
    return () => unsub?.();
  }, []);

  const {
    stars,
    inventory,
    refreshCharges,
    blockSkin,
    unlockedSkins,
    highestLevel,
    dailyAdsWatchedDate,
    dailyAdsWatchedCount,
    dailyAdUnlockTokens,
    unlockAnyWithDailyAdToken,
    dailyClaimedDay,
    lastDailyClaimDate,
    lastSpinAt,
    playStreak,
    bestPlayStreak,
    collectedRelics,
    claimedRelicSets,
    eventLinesCleared,
    claimedEventIds,
    unlockThemeWithStars,
    unlockSkinWithStars,
    claimDailyBlessing,
    recordSpinReward,
    claimRelicSetReward,
    claimEventReward,
    purchaseItem,
    addRefreshCharges,
  } = usePlayerStore();
  const { themeId, setTheme, isUnlocked } = useThemeStore();

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setClaimMessage(null);
      setSpinMessage(null);
    }
  }, [isOpen, initialTab]);

  useBackHandler(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || tab !== 'spin') return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [isOpen, tab]);

  // Hooks must run on every render, so these stay above the early return
  const boardStyle = usePlayerStore((s) => s.boardStyle);
  const unlockedBoards = usePlayerStore((s) => s.unlockedBoards);

  if (!isOpen) return null;

  const today = new Date().toISOString().split('T')[0];
  const todayAdsWatched = dailyAdsWatchedDate === today ? (dailyAdsWatchedCount ?? 0) : 0;
  const clampedDailyAds = Math.min(10, todayAdsWatched);
  const canClaimToday = lastDailyClaimDate !== today;
  const nextClaimDay = (dailyClaimedDay % 7) + 1;

  const nextSpinRemainingMs = lastSpinAt ? Math.max(0, lastSpinAt + SPIN_COOLDOWN_MS - nowMs) : 0;
  const canSpin = nextSpinRemainingMs === 0 && !isSpinning;

  const formatCooldown = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
  };

  const handleSelectTheme = (id: string, cost: number) => {
    if (isUnlocked(id)) {
      setTheme(id);
      return;
    }
    if (dailyAdUnlockTokens > 0 && unlockAnyWithDailyAdToken('theme', id)) {
      setTheme(id);
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 }, disableForReducedMotion: true });
      return;
    }
    if (unlockThemeWithStars(id, cost)) {
      setTheme(id);
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.6 }, disableForReducedMotion: true });
    }
  };

  const handleSelectBoard = (board: BoardStyleId, cost: number) => {
    if (!unlockedBoards.includes(board) && dailyAdUnlockTokens > 0 && unlockAnyWithDailyAdToken('board', board)) {
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 }, disableForReducedMotion: true });
      return;
    }
    usePlayerStore.getState().unlockBoardWithStars(board, cost);
  };

  const handleSelectSkin = (skin: BlockSkin, cost: number, isLevelUnlocked = false) => {
    if (unlockedSkins.includes(skin) || isLevelUnlocked) {
      usePlayerStore.getState().setBlockSkin(skin);
      return;
    }
    if (dailyAdUnlockTokens > 0 && unlockAnyWithDailyAdToken('skin', skin)) {
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 }, disableForReducedMotion: true });
      return;
    }
    if (unlockSkinWithStars(skin, cost)) {
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.6 }, disableForReducedMotion: true });
    }
  };

  const handleClaimDaily = () => {
    if (!canClaimToday) return;
    const reward = DAILY_REWARDS.find((r) => r.day === nextClaimDay);
    if (!reward) return;
    if (claimDailyBlessing(reward.day, reward.stars)) {
      setClaimMessage(`CLAIMED DAY ${reward.day} REWARD: +${reward.stars} STARS! 🌟`);
      confetti({
        particleCount: 70,
        spread: 80,
        origin: { y: 0.65 },
        colors: ['#F5C443', '#34D399', '#A855F7', '#FB7185'],
        disableForReducedMotion: true,
      });
    }
  };

  const runSpinAnimation = () => {
    setIsSpinning(true);
    setSpinMessage(null);
    const chosenIdx = Math.floor(Math.random() * SPIN_WEDGES.length);
    const sliceDeg = 360 / SPIN_WEDGES.length;
    const targetSliceCenter = chosenIdx * sliceDeg + sliceDeg / 2;
    const extraRotations = 360 * 5;
    const nextAngle = wheelAngle + extraRotations + (360 - (wheelAngle % 360)) + (360 - targetSliceCenter);
    setWheelAngle(nextAngle);

    setTimeout(() => {
      const wedge = SPIN_WEDGES[chosenIdx];
      recordSpinReward(wedge.stars, wedge.charges);
      setIsSpinning(false);
      setNowMs(Date.now());
      setSpinMessage(`WON: +${wedge.label}!`);
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { y: 0.45 },
        disableForReducedMotion: true,
      });
    }, 3200);
  };

  const handleSpin = () => {
    if (!canSpin) return;
    runSpinAnimation();
  };

  const handleWatchAdSpin = async () => {
    if (isSpinning || rewardAdBusy || !adsState?.canShowRewarded) return;
    setRewardAdBusy(true);
    try {
      const { rewarded } = await showRewardedAd('extra_hint');
      if (rewarded) {
        runSpinAnimation();
      }
    } finally {
      setRewardAdBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 16 }}
          className="aztlan-card-gold w-full max-w-md max-h-[90dvh] rounded-[2rem] flex flex-col overflow-hidden"
        >
          {/* Top modal switcher — 3 fixed columns that fit cleanly on 320px–768px */}
          <div className="flex items-center justify-between gap-2 px-3 pt-3.5 pb-2.5 border-b border-amber-400/15 bg-black/25">
            <div className="flex-1 min-w-0 grid grid-cols-3 gap-1">
              <button
                onClick={() => setTab('collections')}
                className={`px-2 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1 transition-all truncate ${
                  tab === 'collections'
                    ? 'bg-amber-400/15 border border-amber-400 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Compass size={11} className="flex-shrink-0" />
                <span className="truncate">Themes</span>
              </button>
              <button
                onClick={() => setTab('calendar')}
                className={`px-2 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1 transition-all truncate ${
                  tab === 'calendar'
                    ? 'bg-amber-400/15 border border-amber-400 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Calendar size={11} className="flex-shrink-0" />
                <span className="truncate">7-Day</span>
              </button>
              <button
                onClick={() => setTab('spin')}
                className={`px-2 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wide flex items-center justify-center gap-1 transition-all truncate ${
                  tab === 'spin'
                    ? 'bg-amber-400/15 border border-amber-400 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <IconSpinWheel3D size={13} />
                <span className="truncate">Spin</span>
              </button>
            </div>
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 rounded-full border border-amber-400/35 bg-white/5 flex items-center justify-center text-amber-300 hover:bg-amber-400/15 flex-shrink-0"
            >
              <IconCloseX3D size={22} />
            </button>
          </div>

          {/* Compact Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {tab === 'collections' && (
              <>
                {/* Compact Header Row: carved wooden THEMES pill + Stars pill */}
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="px-4 py-1 rounded-full"
                    style={{
                      background: 'linear-gradient(180deg, #8B4C20 0%, #562B0E 100%)',
                      border: '2px solid #F5C443',
                      boxShadow: '0 2px 0 #2D1405, 0 4px 10px rgba(0,0,0,0.4)',
                    }}
                  >
                    <span className="text-xs font-black uppercase tracking-[0.2em] text-amber-200">THEMES</span>
                  </div>
                  <div className="px-2.5 py-1 rounded-full border border-amber-400/60 bg-amber-500/15 flex items-center gap-1 flex-shrink-0">
                    <Star size={12} fill="#F5C443" className="text-amber-300" />
                    <span className="text-xs font-black text-amber-200 tabular-nums">{stars}</span>
                  </div>
                </div>

                {/* Compact 1-line Ad Unlock Progress + optional Watch Ad button */}
                <div className={`px-3 py-2 rounded-xl border ${dailyAdUnlockTokens > 0 ? 'border-emerald-400/70 bg-emerald-500/10' : 'border-amber-400/30 bg-black/30'}`}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-[10px] font-black text-white">
                      {dailyAdUnlockTokens > 0 ? '🎁 Free Unlock Ready!' : '🎬 10 Ads = Free Unlock'}
                    </p>
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${dailyAdUnlockTokens > 0 ? 'bg-emerald-500/25 text-emerald-200' : 'bg-amber-400/15 text-amber-300'}`}>
                      {dailyAdUnlockTokens > 0 ? `${dailyAdUnlockTokens} FREE` : `${clampedDailyAds}/10`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full overflow-hidden bg-[#120624]/80">
                    <div
                      className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-400 to-emerald-400"
                      style={{ width: `${Math.min(100, (clampedDailyAds / 10) * 100)}%` }}
                    />
                  </div>
                </div>

                {adsState?.canShowRewarded && (
                  <button
                    type="button"
                    disabled={rewardAdBusy}
                    onClick={() => {
                      if (rewardAdBusy) return;
                      setRewardAdBusy(true);
                      void showRewardedAd('extra_hint').then(({ rewarded }) => {
                        setRewardAdBusy(false);
                        if (rewarded) {
                          usePlayerStore.getState().addStars(25);
                          addRefreshCharges(1);
                          confetti({ particleCount: 50, spread: 70, origin: { y: 0.45 }, disableForReducedMotion: true });
                        }
                      });
                    }}
                    className="aztlan-watch-ad-btn w-full py-2 px-3 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Play size={13} fill="#06281E" />
                    <span>{rewardAdBusy ? 'LOADING AD...' : 'WATCH AD • +25 ★ & +1 REFRESH'}</span>
                  </button>
                )}

                {/* Compact 3-way sub-tabs so nothing stacks into a long scroll */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-black/35 border border-amber-400/25">
                  {([
                    { id: 'themes', label: 'Themes' },
                    { id: 'skins', label: 'Skins' },
                    { id: 'boards', label: 'Boards' },
                  ] as const).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCollectionSubTab(st.id)}
                      className={`py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${
                        collectionSubTab === st.id
                          ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#451A03] shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {/* TALL PORTRAIT THEME CARDS (fits cleanly without scrolling!) */}
                {collectionSubTab === 'themes' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    {COLLECTION_THEMES.map((item) => {
                      const unlocked = isUnlocked(item.id);
                      const active = themeId === item.id;
                      const canUnlock = unlocked || dailyAdUnlockTokens > 0 || stars >= item.cost;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelectTheme(item.id, item.cost)}
                          disabled={!canUnlock}
                          className="relative aspect-[9/14] rounded-2xl overflow-hidden text-center transition-transform active:scale-95"
                          style={{
                            border: active ? '2.5px solid #FEF08A' : '2px solid rgba(245,196,67,0.6)',
                            boxShadow: active
                              ? '0 0 18px rgba(250,204,21,0.55), 0 6px 16px rgba(0,0,0,0.55)'
                              : '0 6px 14px rgba(0,0,0,0.45)',
                            opacity: canUnlock ? 1 : 0.72,
                          }}
                        >
                          <img src={item.img} alt={item.title} decoding="async" className="absolute inset-0 w-full h-full object-cover" />
                          <div
                            className="absolute inset-0"
                            style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.12) 48%, rgba(18,8,34,0.92) 100%)' }}
                          />
                          {active && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#052E26] text-[8px] font-black uppercase tracking-wider shadow">
                              ON
                            </span>
                          )}
                          <div className="relative z-10 h-full flex flex-col items-center justify-end pb-2.5 px-1">
                            {!unlocked && (
                              <span className="mb-1 px-1.5 py-0.5 rounded-full bg-black/55 border border-amber-300/50 text-[8px] font-black text-amber-200 tabular-nums">
                                {dailyAdUnlockTokens > 0 ? 'FREE' : `🔒 ${item.cost}★`}
                              </span>
                            )}
                            <p className="font-black text-[12px] text-white leading-tight drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]">
                              {item.title}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {/* ALL COLOR PALETTES */}
                  <div className="pt-1">
                    <ThemePicker />
                  </div>
                </div>
                )}

                {/* BLOCK SKINS */}
                {collectionSubTab === 'skins' && (
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black italic tracking-[0.2em] uppercase text-slate-400">
                    BLOCK SKINS
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      ...COLLECTION_SKINS,
                      // Gem Art appears once all 7 block images are in src/assets/art
                      ...(hasGemArtSkin() ? [{ id: 'gem_art' as BlockSkin, title: 'Gem Art', subtitle: 'HAND-PAINTED GEMS', cost: 150 }] : []),
                    ].map((skin) => {
                      const unlockLevel = getSkinUnlockLevel(skin.id);
                      const isLevelSkin = skin.cost === 0 && skin.id !== 'aztec_bevel';
                      const unlocked = unlockedSkins.includes(skin.id) || (isLevelSkin && highestLevel >= unlockLevel);
                      const active = blockSkin === skin.id;
                      const canUnlockSkin = unlocked || dailyAdUnlockTokens > 0 || (!isLevelSkin && stars >= skin.cost);
                      const lockedLabel = dailyAdUnlockTokens > 0 ? 'FREE' : isLevelSkin ? `LVL ${unlockLevel}` : `${skin.cost} ★`;
                      return (
                        <button
                          key={skin.id}
                          onClick={() => handleSelectSkin(skin.id, skin.cost, isLevelSkin && highestLevel >= unlockLevel)}
                          disabled={!canUnlockSkin}
                          className={`p-2.5 rounded-2xl text-left transition-all flex items-center gap-2.5 ${
                            active ? 'aztlan-card-gold' : 'aztlan-card'
                          } ${!canUnlockSkin ? 'opacity-60' : ''}`}
                        >
                          <div className="w-9 h-9 flex-shrink-0">
                            <Cell color={skin.id === 'ice_3d' ? '#40C4FF' : skin.id === 'nature_3d' ? '#69F0AE' : skin.id === 'galaxy_3d' ? '#E040FB' : '#FF5252'} skin={skin.id} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-black text-xs text-white truncate">{skin.title}</p>
                            <div className="flex items-center justify-between gap-1 mt-0.5">
                              <p className="text-[8px] font-bold tracking-wider uppercase text-amber-300/80 truncate">
                                {skin.subtitle}
                              </p>
                              <span
                                className={`text-[9px] font-black flex-shrink-0 ${
                                  active ? 'text-amber-300' : unlocked ? 'text-white' : dailyAdUnlockTokens > 0 ? 'text-emerald-300' : 'text-amber-200'
                                }`}
                              >
                                {active ? 'ON' : unlocked ? 'USE' : lockedLabel}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                )}

                {/* BOARD STYLES */}
                {collectionSubTab === 'boards' && (
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black italic tracking-[0.2em] uppercase text-slate-400">
                    BOARD STYLES
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {BOARD_STYLES.map((b) => {
                      const unlocked = unlockedBoards.includes(b.id);
                      const active = boardStyle === b.id;
                      const canUnlockBoard = unlocked || dailyAdUnlockTokens > 0 || stars >= b.cost;
                      const boardArtUrl = artUrl(`board_${b.id}` as ArtName);
                      return (
                        <button
                          key={b.id}
                          id={`board-style-${b.id}`}
                          onClick={() => handleSelectBoard(b.id, b.cost)}
                          disabled={!canUnlockBoard}
                          className={`p-2.5 rounded-2xl text-left transition-all ${active ? 'aztlan-card-gold' : 'aztlan-card'} ${!canUnlockBoard ? 'opacity-60' : ''}`}
                        >
                          {/* 3D board artwork preview */}
                          <div
                            className="w-full aspect-square max-h-24 mx-auto rounded-xl overflow-hidden mb-2 border border-amber-300/40 shadow-inner"
                            style={
                              boardArtUrl
                                ? { backgroundImage: `url(${boardArtUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                                : { ...b.frame, borderWidth: 1.5 }
                            }
                          />
                          <p className="font-black text-xs text-white truncate">{b.title}</p>
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[8px] font-bold tracking-wider uppercase text-amber-300/80 truncate">{b.subtitle}</p>
                            <span className={`text-[9px] font-black flex-shrink-0 ${active ? 'text-amber-300' : unlocked ? 'text-white' : dailyAdUnlockTokens > 0 ? 'text-emerald-300' : 'text-amber-200'}`}>
                              {active ? 'ON' : unlocked ? 'USE' : dailyAdUnlockTokens > 0 ? 'FREE' : `${b.cost} ★`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                )}

                {collectionSubTab === 'boards' && (
                  <>
                {/* TEMPLE POWER-UPS */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black italic tracking-[0.2em] uppercase text-slate-400">
                    TEMPLE POWER-UPS
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="aztlan-card p-3 rounded-2xl flex flex-col justify-between gap-2">
                      <div className="flex items-center justify-between">
                        <Hammer size={16} className="text-amber-300" />
                        <span className="text-[10px] font-black text-slate-300">Owned: {inventory.hammer}</span>
                      </div>
                      <p className="text-xs font-black text-white">Crystal Hammer</p>
                      <button
                        onClick={() => purchaseItem('hammer', 30)}
                        disabled={stars < 30}
                        className="w-full py-1.5 rounded-full text-[10px] font-black uppercase bg-amber-400/20 border border-amber-400 text-amber-300 disabled:opacity-40"
                      >
                        BUY • 30 ★
                      </button>
                    </div>
                    <div className="aztlan-card p-3 rounded-2xl flex flex-col justify-between gap-2">
                      <div className="flex items-center justify-between">
                        <Zap size={16} className="text-orange-400" />
                        <span className="text-[10px] font-black text-slate-300">Owned: {refreshCharges}</span>
                      </div>
                      <p className="text-xs font-black text-white">+1 Tray Refresh</p>
                      <button
                        onClick={() => {
                          if (usePlayerStore.getState().stars >= 25) {
                            usePlayerStore.setState((s) => ({ stars: s.stars - 25 }));
                            addRefreshCharges(1);
                          }
                        }}
                        disabled={stars < 25}
                        className="w-full py-1.5 rounded-full text-[10px] font-black uppercase bg-amber-400/20 border border-amber-400 text-amber-300 disabled:opacity-40"
                      >
                        BUY • 25 ★
                      </button>
                    </div>
                  </div>
                </div>

                {/* Relic Album (drop from Chests & Mystery Boxes) */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">🏺</span>
                      <span className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
                        RELIC ALBUM
                      </span>
                    </div>
                    <span className="text-[10px] font-black text-amber-200/80">
                      {(collectedRelics ?? []).length} / {RELIC_SETS.reduce((acc, s) => acc + s.items.length, 0)} FOUND
                    </span>
                  </div>
                  <div className="space-y-3">
                    {RELIC_SETS.map((setDef) => {
                      const owned = new Set(collectedRelics ?? []);
                      const foundCount = setDef.items.filter((it) => owned.has(it.id)).length;
                      const isComplete = foundCount === setDef.items.length;
                      const isClaimed = (claimedRelicSets ?? []).includes(setDef.id);
                      return (
                        <div key={setDef.id} className="aztlan-card-gold rounded-2xl p-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-black text-white uppercase tracking-wide">{setDef.title}</p>
                              <p className="text-[10px] font-bold text-amber-200/70">
                                {foundCount} / {setDef.items.length} relics · Chests &amp; Mystery Boxes
                              </p>
                            </div>
                            {isComplete && !isClaimed ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (claimRelicSetReward(setDef.id)) {
                                    setClaimMessage(`+${setDef.rewardStars} Stars from ${setDef.title} set!`);
                                  }
                                }}
                                className="aztlan-btn-gold px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider"
                              >
                                CLAIM +{setDef.rewardStars}★
                              </button>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-white/10 text-amber-300">
                                {isClaimed ? 'CLAIMED ✓' : `+${setDef.rewardStars}★`}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            {setDef.items.map((item) => {
                              const has = owned.has(item.id);
                              return (
                                <div
                                  key={item.id}
                                  className={`rounded-xl p-2 flex flex-col items-center justify-center gap-1 border text-center ${
                                    has
                                      ? 'bg-amber-400/15 border-amber-400/60'
                                      : 'bg-black/35 border-white/10 opacity-50'
                                  }`}
                                >
                                  <span className="text-lg leading-none">{has ? item.icon : '❓'}</span>
                                  <span className="text-[8px] font-black uppercase tracking-wider text-white/85 truncate w-full">
                                    {has ? item.name : 'Locked'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SEASONAL EVENTS */}
                {(() => {
                  const ev = getActiveSeasonalEvent();
                  const evProgress = Math.min(ev.targetLines, eventLinesCleared ?? 0);
                  const evReady = evProgress >= ev.targetLines;
                  const evClaimed = (claimedEventIds ?? []).includes(ev.id);
                  const evPct = Math.round((evProgress / ev.targetLines) * 100);
                  return (
                    <div className="space-y-2">
                      <p className="text-[10px] font-black italic tracking-[0.2em] uppercase text-amber-300/85">
                        LIVE SEASONAL EVENT
                      </p>
                      <div className="aztlan-card-gold p-3.5 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-400/50 flex items-center justify-center flex-shrink-0 text-lg">
                              {ev.icon}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-white truncate uppercase">{ev.title}</p>
                              <p className="text-[10px] font-semibold text-amber-100/75 truncate">
                                {ev.subtitle}
                              </p>
                            </div>
                          </div>
                          {evReady && !evClaimed ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (claimEventReward(ev.id, ev.rewardStars)) {
                                  setClaimMessage(`+${ev.rewardStars} Stars & Bonus Relic from ${ev.title}!`);
                                }
                              }}
                              className="aztlan-btn-gold px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider flex-shrink-0"
                            >
                              CLAIM +{ev.rewardStars}★
                            </button>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-white/10 text-amber-300 flex-shrink-0">
                              {evClaimed ? 'CLAIMED ✓' : `${evProgress}/${ev.targetLines}`}
                            </span>
                          )}
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-300"
                            style={{ width: `${evPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}
                  </>
                )}
              </>
            )}

            {tab === 'calendar' && (
              <div className="flex flex-col items-center text-center py-2 space-y-5">
                <div className="aztlan-card-gold w-full rounded-2xl px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-left">
                    <span className="text-xl leading-none">🔥</span>
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-white">
                        {playStreak ?? 0}-DAY PLAY STREAK
                      </p>
                      <p className="text-[10px] font-bold text-amber-200/75">
                        Best: {bestPlayStreak ?? 0} days · Play daily for +5★ to +50★
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-[10px] font-black text-amber-300">
                    ACTIVE
                  </span>
                </div>

                <div className="px-3.5 py-1 rounded-full border border-amber-400/40 bg-amber-500/10 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
                  7-DAY REWARD PATH
                </div>
                <div>
                  <h2 className="text-3xl font-black italic text-amber-300 tracking-tight">DAILY BLESSINGS</h2>
                  <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mt-1 max-w-xs">
                    CLAIM STARS EVERY DAY TO UNLOCK CUSTOM THEMES &amp; POWER-UP REFRESHES!
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2.5 w-full">
                  {DAILY_REWARDS.map((item) => {
                    const isClaimed = item.day <= dailyClaimedDay && (item.day !== nextClaimDay || !canClaimToday);
                    const isCurrent = item.day === nextClaimDay && canClaimToday;
                    return (
                      <div
                        key={item.day}
                        className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 border ${
                          isClaimed
                            ? 'bg-emerald-950/50 border-emerald-400/70'
                            : isCurrent
                            ? 'aztlan-card-gold scale-[1.03]'
                            : 'aztlan-card opacity-75'
                        }`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 whitespace-nowrap">
                          DAY {item.day}
                        </span>
                        <div className="w-8 h-8 rounded-full bg-amber-500/15 flex items-center justify-center overflow-hidden">
                          {isClaimed ? (
                            <IconCheck3D size={22} />
                          ) : item.day === 7 ? (
                            <img src="/assets/game/chest.jpg" alt="Day 7 Chest" className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                            <img src="/assets/game/star-coin.jpg" alt="Stars" className="w-6 h-6 rounded-full object-cover" />
                          )}
                        </div>
                        <span className={`text-xs font-black ${isClaimed ? 'text-emerald-400' : 'text-amber-300'}`}>
                          +{item.stars}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <motion.button
                  whileTap={canClaimToday ? { scale: 0.96 } : {}}
                  onClick={handleClaimDaily}
                  disabled={!canClaimToday}
                  className="aztlan-btn-gold w-full py-4 rounded-full font-black text-sm uppercase tracking-[0.15em] disabled:opacity-50"
                >
                  {canClaimToday ? 'CLAIM DAILY BONUS' : 'TODAY’S BLESSING CLAIMED'}
                </motion.button>

                {claimMessage && (
                  <div className="aztlan-card-gold rounded-3xl p-3 overflow-hidden">
                    <SuccessModalHeader variant="chest" title="CLAIMED!" subtitle={claimMessage} />
                  </div>
                )}
              </div>
            )}

            {tab === 'spin' && (
              <div className="flex flex-col items-center text-center py-2 space-y-5">
                {/* Circular Wheel */}
                <div className="relative w-64 h-64 flex items-center justify-center">
                  {/* Top pointer */}
                  <div className="absolute -top-3 z-20 flex items-center justify-center">
                    <SpinWheelPointer size={32} />
                  </div>

                  <motion.div
                    animate={{ rotate: wheelAngle }}
                    transition={{ duration: 3.1, ease: [0.17, 0.85, 0.28, 1] }}
                    className="w-full h-full rounded-full border-4 border-dashed border-amber-400/80 p-2 bg-[#140928] shadow-[0_0_30px_rgba(245,196,67,0.2)] relative flex items-center justify-center"
                  >
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      {SPIN_WEDGES.map((wedge, i) => {
                        const angle = 360 / SPIN_WEDGES.length;
                        const start = (i * angle - 90) * (Math.PI / 180);
                        const end = ((i + 1) * angle - 90) * (Math.PI / 180);
                        const x1 = 100 + 95 * Math.cos(start);
                        const y1 = 100 + 95 * Math.sin(start);
                        const x2 = 100 + 95 * Math.cos(end);
                        const y2 = 100 + 95 * Math.sin(end);
                        const midAngleDeg = i * angle + angle / 2;
                        return (
                          <g key={wedge.label}>
                            <path
                              d={`M100,100 L${x1},${y1} A95,95 0 0,1 ${x2},${y2} Z`}
                              fill={i % 2 === 0 ? '#180B30' : '#21103F'}
                              stroke="#E5B842"
                              strokeWidth="1"
                            />
                            <g transform={`rotate(${midAngleDeg}, 100, 100)`}>
                              <text
                                x="100"
                                y="34"
                                textAnchor="middle"
                                fontSize="14"
                              >
                                {wedge.icon}
                              </text>
                              <text
                                x="100"
                                y="53"
                                textAnchor="middle"
                                fill="#FDE68A"
                                fontSize="7.5"
                                fontWeight="900"
                              >
                                {wedge.label}
                              </text>
                            </g>
                          </g>
                        );
                      })}
                      <circle cx="100" cy="100" r="10" fill="#F5C443" stroke="#180B30" strokeWidth="3" />
                    </svg>
                  </motion.div>
                </div>

                <div className="space-y-1.5">
                  <div className="inline-block px-3 py-1 rounded-full border border-amber-400/40 bg-amber-500/10 text-[9px] font-black italic uppercase tracking-[0.2em] text-amber-300">
                    SACRED DISK
                  </div>
                  <h2 className="text-3xl font-black text-amber-300 tracking-tight">SUN SPIN</h2>
                  <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wider max-w-xs">
                    REROLL THE ANCIENT SUN DISK ONCE EVERY 4 HOURS FOR FREE STARS AND REFRESH CHARGES!
                  </p>
                </div>

                <motion.button
                  whileTap={canSpin ? { scale: 0.96 } : {}}
                  onClick={handleSpin}
                  disabled={!canSpin}
                  className="aztlan-btn-gold w-full py-4 rounded-full font-black text-sm uppercase tracking-[0.15em] disabled:opacity-50"
                >
                  {isSpinning
                    ? 'SPINNING SUN DISK...'
                    : canSpin
                    ? 'SPIN NOW'
                    : `NEXT SPIN IN ${formatCooldown(nextSpinRemainingMs)}`}
                </motion.button>

                {!canSpin && !isSpinning && adsState?.canShowRewarded && (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => void handleWatchAdSpin()}
                    disabled={rewardAdBusy}
                    className="aztlan-watch-ad-btn w-full py-3.5 px-4 rounded-full font-black text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Play size={14} fill="#06281E" />
                    <span>{rewardAdBusy ? 'LOADING AD...' : 'WATCH AD • SPIN AGAIN'}</span>
                  </motion.button>
                )}

                {spinMessage && (
                  <p className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                    {spinMessage}
                  </p>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

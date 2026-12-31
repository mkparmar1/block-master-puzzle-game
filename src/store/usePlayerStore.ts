/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedLocalStorage } from '../lib/debouncedStorage';
import { BoardStyleId, DEFAULT_BOARD_STYLE, FREE_BOARD_STYLES } from '../lib/boardStyles';
import { ALL_RELICS, RELIC_SETS, RelicItem, RelicSet } from '../lib/relics';

export type BlockSkin =
  | 'aztec_bevel'
  | 'gold_aztec'
  | 'classic'
  | 'neon'
  | 'crystal'
  | 'matrix'
  | 'gold'
  | 'gem_art'
  | 'fire_3d'
  | 'ice_3d'
  | 'nature_3d'
  | 'galaxy_3d'
  | 'candy_3d'
  | 'cyber_3d';

export const getSkinUnlockLevel = (skin: BlockSkin): number => {
  switch (skin) {
    case 'crystal': return 5;
    case 'matrix': return 15;
    case 'gold': return 30;
    default: return 1;
  }
};

export interface RankDef {
  id: string;
  title: string;
  minXP: number;
  emoji: string;
}

export interface Quest {
  id: string;
  description: string;
  target: number;
  current: number;
  rewardXP: number;
  type: 'score' | 'lines' | 'blocks';
  completed: boolean;
}

export const RANKS: RankDef[] = [
  { id: 'novice', title: 'Novice', minXP: 0, emoji: '🌱' },
  { id: 'apprentice', title: 'Apprentice', minXP: 500, emoji: '🔨' },
  { id: 'pro', title: 'Pro', minXP: 2000, emoji: '⚔️' },
  { id: 'expert', title: 'Expert', minXP: 5000, emoji: '🔥' },
  { id: 'master', title: 'Master', minXP: 10000, emoji: '👑' },
  { id: 'grandmaster', title: 'Grandmaster', minXP: 25000, emoji: '🌟' }
];

export const getRankForXP = (xp: number): RankDef => {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].minXP) return RANKS[i];
  }
  return RANKS[0];
};

export const getNextRank = (xp: number): RankDef | null => {
  for (let i = 0; i < RANKS.length; i++) {
    if (xp < RANKS[i].minXP) return RANKS[i];
  }
  return null; // Max rank achieved
};

interface PlayerState {
  xp: number;
  level: number;
  rank: string;
  gamesPlayed: number;
  totalBlocks: number;
  blockSkin: BlockSkin;
  hasSeenTutorial: boolean;
  highestLevel: number;
  quests: Quest[];
  lastQuestDate: string | null;
  stars: number;
  refreshCharges: number;
  unlockedThemes: string[];
  unlockedSkins: BlockSkin[];
  /** Board look (frame and empty cells), unlocked with stars like block skins */
  boardStyle: BoardStyleId;
  unlockedBoards: BoardStyleId[];
  dailyClaimedDay: number;
  lastDailyClaimDate: string | null;
  lastSpinAt: number | null;
  playStreak: number;
  bestPlayStreak: number;
  lastPlayDate: string | null;
  collectedRelics: string[];
  claimedRelicSets: string[];
  solvedPuzzleIds: number[];
  eventLinesCleared: number;
  claimedEventIds: string[];
  rateBonusClaimed: boolean;
  dailyAdsWatchedDate: string | null;
  dailyAdsWatchedCount: number;
  dailyAdUnlockTokens: number;
  dailyAdRewardGrantedDate: string | null;
  modePlayCounts: Record<string, number>;
  inventory: {
    hammer: number;
  };
  addStars: (amount: number) => void;
  claimRateBonus: (bonusStars?: number) => boolean;
  recordRewardedAdWatched: () => { count: number; unlockedToken: boolean };
  unlockAnyWithDailyAdToken: (kind: 'theme' | 'skin' | 'board', id: string) => boolean;
  addRefreshCharges: (amount: number) => void;
  consumeRefreshCharge: () => boolean;
  unlockThemeWithStars: (themeId: string, cost: number) => boolean;
  unlockSkinWithStars: (skin: BlockSkin, cost: number) => boolean;
  unlockBoardWithStars: (board: BoardStyleId, cost: number) => boolean;
  setBoardStyle: (board: BoardStyleId) => void;
  claimDailyBlessing: (day: number, starsReward: number) => boolean;
  recordSpinReward: (rewardStars: number, rewardCharges: number) => void;
  recordDailyPlay: () => { streak: number; bonusStars: number } | null;
  unlockRandomRelic: () => { relic: RelicItem; isNew: boolean; completedSet?: RelicSet };
  claimRelicSetReward: (setId: string) => boolean;
  markPuzzleSolved: (puzzleId: number, rewardStars: number) => void;
  recordEventLines: (lines: number) => void;
  claimEventReward: (eventId: string, rewardStars: number) => boolean;
  purchaseItem: (id: 'hammer', cost: number) => boolean;
  consumeItem: (id: 'hammer') => boolean;
  addXP: (amount: number) => void;
  addStats: (blocks: number, games: number) => void;
  syncRank: () => string | null;
  setBlockSkin: (skin: BlockSkin) => void;
  markTutorialSeen: () => void;
  unlockLevel: (levelIndex: number) => void;
  syncQuests: () => void;
  advanceQuest: (type: 'score' | 'lines' | 'blocks', amount: number) => string | null;
  recordModePlay: (modeId: string) => void;
  resetPlayer: () => void;
}

export const xpForScore = (score: number, combo: number, difficulty: string): number => {
  const mult = difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
  return Math.floor((score / 10 + combo * 5) * mult);
};

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      xp: 0,
      level: 1,
      rank: RANKS[0].title,
      gamesPlayed: 0,
      totalBlocks: 0,
      blockSkin: 'aztec_bevel',
      hasSeenTutorial: false,
      highestLevel: 1,
      quests: [],
      lastQuestDate: null,
      stars: 120, // Starting bonus
      refreshCharges: 3,
      unlockedThemes: ['aztlan_classic', 'emerald_jungle'],
      unlockedSkins: ['aztec_bevel', 'classic'],
      boardStyle: DEFAULT_BOARD_STYLE,
      unlockedBoards: [...FREE_BOARD_STYLES],
      dailyClaimedDay: 0,
      lastDailyClaimDate: null,
      lastSpinAt: null,
      playStreak: 0,
      bestPlayStreak: 0,
      lastPlayDate: null,
      collectedRelics: [],
      claimedRelicSets: [],
      solvedPuzzleIds: [],
      eventLinesCleared: 0,
      claimedEventIds: [],
      rateBonusClaimed: false,
      modePlayCounts: {},
      dailyAdsWatchedDate: null,
      dailyAdsWatchedCount: 0,
      dailyAdUnlockTokens: 0,
      dailyAdRewardGrantedDate: null,
      inventory: { hammer: 1 }, // Starting bonus
      addStars: (amount) => set((s) => ({ stars: s.stars + amount })),
      claimRateBonus: (bonusStars = 50) => {
        if (get().rateBonusClaimed) return false;
        set((s) => ({ stars: s.stars + bonusStars, rateBonusClaimed: true }));
        return true;
      },
      recordRewardedAdWatched: () => {
        const today = new Date().toISOString().split('T')[0];
        const s = get();
        const baseCount = s.dailyAdsWatchedDate === today ? (s.dailyAdsWatchedCount ?? 0) : 0;
        const nextCount = baseCount + 1;
        const grantNow = nextCount >= 10 && s.dailyAdRewardGrantedDate !== today;
        set({
          dailyAdsWatchedDate: today,
          dailyAdsWatchedCount: nextCount,
          dailyAdUnlockTokens: (s.dailyAdUnlockTokens ?? 0) + (grantNow ? 1 : 0),
          dailyAdRewardGrantedDate: grantNow ? today : s.dailyAdRewardGrantedDate,
        });
        return { count: nextCount, unlockedToken: grantNow };
      },
      unlockAnyWithDailyAdToken: (kind, id) => {
        const s = get();
        if ((s.dailyAdUnlockTokens ?? 0) <= 0) return false;
        if (kind === 'theme') {
          const nextThemes = s.unlockedThemes.includes(id) ? s.unlockedThemes : [...s.unlockedThemes, id];
          set({ dailyAdUnlockTokens: s.dailyAdUnlockTokens - 1, unlockedThemes: nextThemes });
          return true;
        }
        if (kind === 'skin') {
          const skin = id as BlockSkin;
          const nextSkins = s.unlockedSkins.includes(skin) ? s.unlockedSkins : [...s.unlockedSkins, skin];
          set({ dailyAdUnlockTokens: s.dailyAdUnlockTokens - 1, unlockedSkins: nextSkins, blockSkin: skin });
          return true;
        }
        const board = id as BoardStyleId;
        const nextBoards = s.unlockedBoards.includes(board) ? s.unlockedBoards : [...s.unlockedBoards, board];
        set({ dailyAdUnlockTokens: s.dailyAdUnlockTokens - 1, unlockedBoards: nextBoards, boardStyle: board });
        return true;
      },
      addRefreshCharges: (amount) => set((s) => ({ refreshCharges: (s.refreshCharges ?? 0) + amount })),
      consumeRefreshCharge: () => {
        if ((get().refreshCharges ?? 0) <= 0) return false;
        set((s) => ({ refreshCharges: Math.max(0, (s.refreshCharges ?? 0) - 1) }));
        return true;
      },
      unlockThemeWithStars: (themeId, cost) => {
        const s = get();
        if (s.unlockedThemes.includes(themeId)) return true;
        if (s.stars < cost) return false;
        set({
          stars: s.stars - cost,
          unlockedThemes: [...s.unlockedThemes, themeId],
        });
        return true;
      },
      unlockSkinWithStars: (skin, cost) => {
        const s = get();
        if (s.unlockedSkins.includes(skin)) {
          set({ blockSkin: skin });
          return true;
        }
        if (s.stars < cost) return false;
        set({
          stars: s.stars - cost,
          unlockedSkins: [...s.unlockedSkins, skin],
          blockSkin: skin,
        });
        return true;
      },
      unlockBoardWithStars: (board, cost) => {
        const s = get();
        if (s.unlockedBoards.includes(board)) {
          set({ boardStyle: board });
          return true;
        }
        if (s.stars < cost) return false;
        set({ stars: s.stars - cost, unlockedBoards: [...s.unlockedBoards, board], boardStyle: board });
        return true;
      },
      setBoardStyle: (board) => {
        if (get().unlockedBoards.includes(board)) set({ boardStyle: board });
      },
      claimDailyBlessing: (day, starsReward) => {
        const today = new Date().toISOString().split('T')[0];
        const s = get();
        if (s.lastDailyClaimDate === today) return false;
        const expectedDay = (s.dailyClaimedDay % 7) + 1;
        if (day !== expectedDay) return false;
        set({
          stars: s.stars + starsReward,
          dailyClaimedDay: day,
          lastDailyClaimDate: today,
        });
        return true;
      },
      recordSpinReward: (rewardStars, rewardCharges) => {
        set((s) => ({
          stars: s.stars + rewardStars,
          refreshCharges: (s.refreshCharges ?? 0) + rewardCharges,
          lastSpinAt: Date.now(),
        }));
      },
      recordDailyPlay: () => {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const s = get();
        if (s.lastPlayDate === today) return null;
        const yest = new Date(now);
        yest.setDate(now.getDate() - 1);
        const yesterday = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
        const nextStreak = s.lastPlayDate === yesterday ? (s.playStreak ?? 0) + 1 : 1;
        const bonusStars = nextStreak >= 2 ? Math.min(50, nextStreak * 5) : 0;
        set({
          playStreak: nextStreak,
          bestPlayStreak: Math.max(s.bestPlayStreak ?? 0, nextStreak),
          lastPlayDate: today,
          stars: s.stars + bonusStars,
        });
        return { streak: nextStreak, bonusStars };
      },
      unlockRandomRelic: () => {
        const s = get();
        const owned = new Set(s.collectedRelics ?? []);
        const missing = ALL_RELICS.filter((r) => !owned.has(r.id));
        const pool = missing.length > 0 ? missing : ALL_RELICS;
        const relic = pool[Math.floor(Math.random() * pool.length)];
        const isNew = !owned.has(relic.id);
        const nextCollected = isNew ? [...owned, relic.id] : [...owned];
        const nextSet = new Set(nextCollected);
        const completedSet = isNew
          ? RELIC_SETS.find(
              (setDef) =>
                setDef.id === relic.setId &&
                setDef.items.every((item) => nextSet.has(item.id))
            )
          : undefined;
        set({
          collectedRelics: nextCollected,
          // Duplicate relic gives +10 bonus stars so every drop feels rewarding
          stars: isNew ? s.stars : s.stars + 10,
        });
        return { relic, isNew, completedSet };
      },
      claimRelicSetReward: (setId) => {
        const s = get();
        const setDef = RELIC_SETS.find((r) => r.id === setId);
        if (!setDef) return false;
        if ((s.claimedRelicSets ?? []).includes(setId)) return false;
        const owned = new Set(s.collectedRelics ?? []);
        if (!setDef.items.every((item) => owned.has(item.id))) return false;
        set({
          claimedRelicSets: [...(s.claimedRelicSets ?? []), setId],
          stars: s.stars + setDef.rewardStars,
        });
        return true;
      },
      markPuzzleSolved: (puzzleId, rewardStars) => {
        const s = get();
        const prev = s.solvedPuzzleIds ?? [];
        const firstTime = !prev.includes(puzzleId);
        set({
          solvedPuzzleIds: firstTime ? [...prev, puzzleId] : prev,
          stars: s.stars + (firstTime ? rewardStars : 5),
        });
      },
      recordEventLines: (lines) => {
        if (lines <= 0) return;
        set((s) => ({ eventLinesCleared: (s.eventLinesCleared ?? 0) + lines }));
      },
      claimEventReward: (eventId, rewardStars) => {
        const s = get();
        if ((s.claimedEventIds ?? []).includes(eventId)) return false;
        set({
          claimedEventIds: [...(s.claimedEventIds ?? []), eventId],
          stars: s.stars + rewardStars,
        });
        s.unlockRandomRelic();
        return true;
      },
      purchaseItem: (id, cost) => {
        if (get().stars < cost) return false;
        set((s) => ({
          stars: s.stars - cost,
          inventory: { ...s.inventory, [id]: s.inventory[id] + 1 }
        }));
        return true;
      },
      consumeItem: (id) => {
        if (get().inventory[id] <= 0) return false;
        set((s) => ({
          inventory: { ...s.inventory, [id]: s.inventory[id] - 1 }
        }));
        return true;
      },
      addXP: (amount) => {
        const newXP = get().xp + amount;
        const newLevel = Math.floor(Math.sqrt(newXP / 100)) + 1;
        set({ xp: newXP, level: newLevel });
      },
      addStats: (blocks, games) => {
        set((state) => ({
          totalBlocks: state.totalBlocks + blocks,
          gamesPlayed: state.gamesPlayed + games
        }));
      },
      syncRank: () => {
        const currentXP = get().xp;
        const newRank = getRankForXP(currentXP).title;

        if (newRank !== get().rank) {
          set({ rank: newRank });
          return newRank;
        }
        return null;
      },
      setBlockSkin: (skin) => set({ blockSkin: skin }),
      markTutorialSeen: () => set({ hasSeenTutorial: true }),
      unlockLevel: (newLevel) => set((state) => ({ highestLevel: Math.max(state.highestLevel, newLevel) })),
      syncQuests: () => {
        const today = new Date().toISOString().split('T')[0];
        if (get().lastQuestDate !== today) {
          // Generate 3 fresh quests
          set({
            quests: [
              { id: 'q1', type: 'lines', target: 20, current: 0, rewardXP: 100, description: 'Clear 20 lines', completed: false },
              { id: 'q2', type: 'blocks', target: 50, current: 0, rewardXP: 50, description: 'Place 50 blocks', completed: false },
              { id: 'q3', type: 'score', target: 2000, current: 0, rewardXP: 250, description: 'Score 2000 points', completed: false }
            ],
            lastQuestDate: today
          });
        }
      },
      advanceQuest: (type, amount) => {
        let completedQuest = null;
        set((state) => {
          const updatedQuests = state.quests.map((q) => {
            if (!q.completed && q.type === type) {
              const newCurrent = Math.min(q.current + amount, q.target);
              if (newCurrent >= q.target) {
                completedQuest = q.description; // Capture the message
                return { ...q, current: newCurrent, completed: true };
              }
              return { ...q, current: newCurrent };
            }
            return q;
          });
          return { quests: updatedQuests };
        });
        
        // If a quest was actually completed just now, add XP + Stars automatically
        if (completedQuest) {
          const finished: Quest = get().quests.find(q => q.description === completedQuest) as Quest;
          if (finished) {
            get().addXP(finished.rewardXP);
            get().addStars(15);
          }
        }
        
        return completedQuest;
      },
      recordModePlay: (modeId) => {
        set((state) => ({
          modePlayCounts: {
            ...state.modePlayCounts,
            [modeId]: (state.modePlayCounts[modeId] ?? 0) + 1,
          },
        }));
      },

      resetPlayer: () => set({ 
        xp: 0, 
        level: 1, 
        rank: RANKS[0].title, 
        gamesPlayed: 0, 
        totalBlocks: 0,
        blockSkin: 'aztec_bevel',
        hasSeenTutorial: false,
        highestLevel: 1,
        quests: [],
        lastQuestDate: null,
        stars: 120,
        refreshCharges: 3,
        unlockedThemes: ['aztlan_classic', 'emerald_jungle'],
        unlockedSkins: ['aztec_bevel', 'classic'],
        boardStyle: DEFAULT_BOARD_STYLE,
        unlockedBoards: [...FREE_BOARD_STYLES],
        dailyClaimedDay: 0,
        lastDailyClaimDate: null,
        lastSpinAt: null,
        playStreak: 0,
        bestPlayStreak: 0,
        lastPlayDate: null,
        collectedRelics: [],
        claimedRelicSets: [],
        solvedPuzzleIds: [],
        eventLinesCleared: 0,
        claimedEventIds: [],
        inventory: { hammer: 1 },
      })
    }),
    { 
      name: 'block-master-player',
      version: 5,
      migrate: (persistedState: unknown) => {
        const s = (persistedState && typeof persistedState === 'object' ? persistedState : {}) as Record<string, unknown>;
        const prevBoards = Array.isArray(s.unlockedBoards) ? (s.unlockedBoards as BoardStyleId[]) : [...FREE_BOARD_STYLES];
        const unlockedBoards = Array.from(new Set<BoardStyleId>([...prevBoards, ...FREE_BOARD_STYLES]));
        return {
          ...s,
          blockSkin: s.blockSkin === 'classic' || !s.blockSkin ? 'aztec_bevel' : s.blockSkin,
          boardStyle: !s.boardStyle || s.boardStyle === 'jade' ? DEFAULT_BOARD_STYLE : s.boardStyle,
          unlockedBoards,
          refreshCharges: typeof s.refreshCharges === 'number' ? s.refreshCharges : 3,
          unlockedThemes: Array.isArray(s.unlockedThemes) ? s.unlockedThemes : ['aztlan_classic', 'emerald_jungle'],
          unlockedSkins: Array.isArray(s.unlockedSkins) ? s.unlockedSkins : ['aztec_bevel', 'classic'],
          dailyClaimedDay: typeof s.dailyClaimedDay === 'number' ? s.dailyClaimedDay : 0,
          lastDailyClaimDate: typeof s.lastDailyClaimDate === 'string' ? s.lastDailyClaimDate : null,
          lastSpinAt: typeof s.lastSpinAt === 'number' ? s.lastSpinAt : null,
          playStreak: typeof s.playStreak === 'number' ? s.playStreak : 0,
          bestPlayStreak: typeof s.bestPlayStreak === 'number' ? s.bestPlayStreak : 0,
          lastPlayDate: typeof s.lastPlayDate === 'string' ? s.lastPlayDate : null,
          collectedRelics: Array.isArray(s.collectedRelics) ? s.collectedRelics : [],
          claimedRelicSets: Array.isArray(s.claimedRelicSets) ? s.claimedRelicSets : [],
          solvedPuzzleIds: Array.isArray(s.solvedPuzzleIds) ? s.solvedPuzzleIds : [],
          eventLinesCleared: typeof s.eventLinesCleared === 'number' ? s.eventLinesCleared : 0,
          claimedEventIds: Array.isArray(s.claimedEventIds) ? s.claimedEventIds : [],
        };
      },
      partialize: (state) => ({
        xp: state.xp,
        level: state.level,
        rank: state.rank,
        gamesPlayed: state.gamesPlayed,
        totalBlocks: state.totalBlocks,
        blockSkin: state.blockSkin,
        hasSeenTutorial: state.hasSeenTutorial,
        highestLevel: state.highestLevel,
        quests: state.quests,
        lastQuestDate: state.lastQuestDate,
        stars: state.stars,
        refreshCharges: state.refreshCharges,
        unlockedThemes: state.unlockedThemes,
        unlockedSkins: state.unlockedSkins,
        boardStyle: state.boardStyle,
        unlockedBoards: state.unlockedBoards,
        dailyClaimedDay: state.dailyClaimedDay,
        lastDailyClaimDate: state.lastDailyClaimDate,
        lastSpinAt: state.lastSpinAt,
        playStreak: state.playStreak,
        bestPlayStreak: state.bestPlayStreak,
        lastPlayDate: state.lastPlayDate,
        collectedRelics: state.collectedRelics,
        claimedRelicSets: state.claimedRelicSets,
        solvedPuzzleIds: state.solvedPuzzleIds,
        eventLinesCleared: state.eventLinesCleared,
        claimedEventIds: state.claimedEventIds,
        rateBonusClaimed: state.rateBonusClaimed,
        dailyAdsWatchedDate: state.dailyAdsWatchedDate,
        dailyAdsWatchedCount: state.dailyAdsWatchedCount,
        dailyAdUnlockTokens: state.dailyAdUnlockTokens,
        dailyAdRewardGrantedDate: state.dailyAdRewardGrantedDate,
        modePlayCounts: state.modePlayCounts,
        inventory: state.inventory,
      }),
      storage: createJSONStorage(() => debouncedLocalStorage),
    }
  )
);

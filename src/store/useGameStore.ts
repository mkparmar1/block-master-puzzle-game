/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  Grid, 
  createEmptyGrid, 
  canPlaceBlock, 
  placeBlock, 
  checkLines, 
  isGameOver,
  isTrueDeadlock
} from '../game/gridLogic';
import { BlockTemplate, getRandomBlocks, Difficulty, rotateBlock } from '../game/blockShapes';
import { Achievement, checkAchievements } from '../lib/achievements';
import { getTodayChallengeId } from '../lib/dailySeed';
import { CampaignLevel } from '../lib/campaignLevels';

export interface ScoreRecord {
  score: number;
  gridSize: number;
  difficulty: Difficulty;
  date: string;
}

interface HistorySnapshot {
  grid: Grid;
  availableBlocks: BlockTemplate[];
  score: number;
  combo: number;
  refreshCharges: number;
}

interface GameState {
  grid: Grid;
  gridSize: number;
  difficulty: Difficulty;
  score: number;
  highScore: number;
  availableBlocks: BlockTemplate[];
  isGameOver: boolean;
  isStageCleared: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0.0 – 1.0
  hapticEnabled: boolean;
  lastClearedLines: number;
  refreshCharges: number;
  noMovesLeft: boolean;
  combo: number;
  maxCombo: number;
  encouragementMessage: string | null;
  lastInvalidAction: { type: 'occupied' | 'out-of-bounds'; timestamp: number } | null;
  
  // Undo
  history: HistorySnapshot[];
  undoCharges: number;
  usedRefresh: boolean;

  // Stats (current session)
  blocksPlaced: number;
  totalLinesCleared: number;
  boardClears: number;

  // Achievements & Leaderboard
  unlockedAchievementIds: string[];
  newAchievements: Achievement[];
  leaderboard: ScoreRecord[];

  // Daily Challenge & Time Attack
  dailyChallengeId: string | null;
  dailyStreak: number;
  lastDailyDate: string | null;
  isDailyChallenge: boolean;
  timeLeft: number | null; // Null if endless mode, >0 if time attack
  journeyLevel: CampaignLevel | null; // Tracks current campaign stage constraints
  
  // Actions
  startGame: (size: number, difficulty: Difficulty, isDaily?: boolean) => void;
  placeBlock: (blockId: string, row: number, col: number, shape?: number[][]) => boolean;
  refreshBlocks: () => boolean;
  undoMove: () => boolean;
  toggleSound: () => void;
  setSoundVolume: (vol: number) => void;
  toggleHaptic: () => void;
  resetGame: () => void;
  setInvalidAction: (type: 'occupied' | 'out-of-bounds') => void;
  clearNewAchievements: () => void;
  completeDailyChallenge: () => void;
  resetProgress: () => void;
  setJourneyLevel: (level: CampaignLevel | null) => void;
  
  // Timer Actions
  decrementTime: () => void;
  addTime: (seconds: number) => void;
  removeCell: (row: number, col: number) => void;
  hasUsedAdContinue: boolean;
  continueGameAfterAd: () => void;
  grantFreeRefreshTray: () => void;
  recordCurrentRun: () => void;
  rotateTrayBlock: (blockId: string) => void;
}

function dealPlayableBlocks(grid: Grid, difficulty: Difficulty, count: number = 3): BlockTemplate[] {
  let bestDeal = getRandomBlocks(count, difficulty);
  let bestPlayableCount = 0;

  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = attempt === 0 ? bestDeal : getRandomBlocks(count, difficulty);
    let playableCount = 0;
    for (const blk of candidate) {
      let fits = false;
      for (let r = 0; r < grid.length && !fits; r++) {
        for (let c = 0; c < grid.length && !fits; c++) {
          if (canPlaceBlock(grid, blk.shape, r, c)) fits = true;
        }
      }
      if (fits) playableCount++;
    }
    if (playableCount > bestPlayableCount) {
      bestPlayableCount = playableCount;
      bestDeal = candidate;
    }
    if (bestPlayableCount >= 2) break;
  }
  return bestDeal;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      grid: createEmptyGrid(8),
      gridSize: 8,
      difficulty: 'medium',
      score: 0,
      highScore: 0,
      availableBlocks: [],
      isGameOver: false,
      isStageCleared: false,
      soundEnabled: true,
      soundVolume: 0.6,
      hapticEnabled: true,
      lastClearedLines: 0,
      refreshCharges: 3,
      noMovesLeft: false,
      combo: 0,
      maxCombo: 0,
      encouragementMessage: null,
      lastInvalidAction: null,
      history: [],
      undoCharges: 3,
      usedRefresh: false,
      blocksPlaced: 0,
      totalLinesCleared: 0,
      boardClears: 0,
      unlockedAchievementIds: [],
      newAchievements: [],
      leaderboard: [],
      dailyChallengeId: null,
      dailyStreak: 0,
      lastDailyDate: null,
      isDailyChallenge: false,
      timeLeft: null,
      journeyLevel: null,
      hasUsedAdContinue: false,

      startGame: (size, difficulty, isDaily = false) => {
        // A run left unfinished on Home is kept in the leaderboard before it is replaced
        get().recordCurrentRun();
        set({
          grid: createEmptyGrid(size),
          gridSize: size,
          difficulty,
          score: 0,
          availableBlocks: getRandomBlocks(3, difficulty),
          isGameOver: false,
          isStageCleared: false,
          lastClearedLines: 0,
          refreshCharges: 3,
          noMovesLeft: false,
          combo: 0,
          maxCombo: 0,
          encouragementMessage: null,
          lastInvalidAction: null,
          history: [],
          undoCharges: 3,
          usedRefresh: false,
          blocksPlaced: 0,
          totalLinesCleared: 0,
          boardClears: 0,
          newAchievements: [],
          isDailyChallenge: isDaily,
          dailyChallengeId: isDaily ? getTodayChallengeId() : null,
          timeLeft: isDaily ? 120 : null,
          journeyLevel: null,
          hasUsedAdContinue: false,
        });
      },

      placeBlock: (blockId, row, col, shape) => {
        const state = get();
        const blockIndex = state.availableBlocks.findIndex((b) => b.id === blockId);
        if (blockIndex === -1) return false;

        const block = state.availableBlocks[blockIndex];
        const blockShape = shape || block.shape;
        if (!canPlaceBlock(state.grid, blockShape, row, col)) return false;

        // Save history snapshot before placing
        const snapshot: HistorySnapshot = {
          grid: state.grid.map(r => [...r]),
          availableBlocks: state.availableBlocks.map(b => ({ ...b, shape: b.shape.map(r => [...r]) })),
          score: state.score,
          combo: state.combo,
          refreshCharges: state.refreshCharges,
        };
        const newHistory = [snapshot, ...state.history].slice(0, 5); // keep 5

        // Place the block
        let newGrid = placeBlock(state.grid, blockShape, block.color, row, col);
        const newBlocksPlaced = state.blocksPlaced + 1;
        
        // Calculate points for placement
        const placementPoints = blockShape.flat().filter(v => v === 1).length * 10;
        
        // Check for cleared lines
        const { newGrid: clearedGrid, clearedLines } = checkLines(newGrid);
        const newTotalLinesCleared = state.totalLinesCleared + clearedLines;

        let newCombo = state.combo;
        let linePoints = 0;
        let encouragement = null;
        let newBoardClears = state.boardClears;
        
        if (clearedLines > 0) {
          newCombo += 1;
          linePoints = clearedLines * 100 * newCombo;
          
          if (clearedLines >= 3) encouragement = 'INCREDIBLE!';
          else if (clearedLines === 2) encouragement = 'AMAZING!';
          else if (clearedLines === 1) encouragement = 'GREAT!';
          
          // Check for total board clear
          const isBoardEmpty = clearedGrid.every(r => r.every(cell => cell === null));
          if (isBoardEmpty) {
            linePoints += 1000;
            newBoardClears += 1;
            encouragement = '🌟 BOARD CLEAR! +1000';
          }
        } else {
          newCombo = 0;
        }
        
        if (newCombo >= 3 && !encouragement) encouragement = 'UNSTOPPABLE!';

        const newScore = state.score + placementPoints + linePoints;
        const newHighScore = Math.max(newScore, state.highScore);
        const newMaxCombo = Math.max(newCombo, state.maxCombo);

        // Remove the used block
        const newAvailableBlocks = [...state.availableBlocks];
        newAvailableBlocks.splice(blockIndex, 1);

        // If no blocks left, deal a smart playable set
        const finalAvailableBlocks = newAvailableBlocks.length === 0
          ? dealPlayableBlocks(clearedGrid, state.difficulty, 3)
          : newAvailableBlocks;

        // Check for game over (only count Undo if in Journey mode where Undo is available)
        const noMoves = isGameOver(clearedGrid, finalAvailableBlocks);
        const trueDeadlock = noMoves && isTrueDeadlock(clearedGrid, finalAvailableBlocks);
        const hasUndoAvailable = Boolean(state.journeyLevel) && state.undoCharges > 0;
        const gameOver = trueDeadlock && state.refreshCharges === 0 && !hasUndoAvailable;

        // Check achievements
        const newlyEarned = checkAchievements({
          score: newScore,
          combo: newCombo,
          difficulty: state.difficulty,
          boardCleared: newBoardClears > state.boardClears,
          linesCleared: clearedLines,
          usedRefresh: state.usedRefresh,
          blocksPlaced: newBlocksPlaced,
          dailyStreak: state.dailyStreak,
          existingIds: state.unlockedAchievementIds,
        });

        // Save leaderboard record if game over
        let newLeaderboard = state.leaderboard;
        if (gameOver) {
          const record: ScoreRecord = {
            score: newScore,
            gridSize: state.gridSize,
            difficulty: state.difficulty,
            date: new Date().toLocaleDateString(),
          };
          newLeaderboard = [...state.leaderboard, record]
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);
        }

        if (clearedLines > 0 && state.isDailyChallenge) {
          get().addTime(clearedLines * 5); // Time attack bonus!
        }

        // Check Journey Mode Victory
        let stageCleared = state.isStageCleared;
        if (state.journeyLevel && !stageCleared) {
          const jl = state.journeyLevel;
          if (jl.targetScore && newScore >= jl.targetScore) stageCleared = true;
          if (jl.targetLines && newTotalLinesCleared >= jl.targetLines) stageCleared = true;
          if (jl.targetBlocks && newBlocksPlaced >= jl.targetBlocks) stageCleared = true;
        }

        set({
          grid: clearedGrid,
          score: newScore,
          highScore: newHighScore,
          availableBlocks: finalAvailableBlocks,
          isGameOver: gameOver,
          isStageCleared: stageCleared,
          lastClearedLines: clearedLines,
          noMovesLeft: noMoves,
          combo: newCombo,
          maxCombo: newMaxCombo,
          encouragementMessage: encouragement,
          history: newHistory,
          blocksPlaced: newBlocksPlaced,
          totalLinesCleared: newTotalLinesCleared,
          boardClears: newBoardClears,
          unlockedAchievementIds: [
            ...state.unlockedAchievementIds,
            ...newlyEarned.map(a => a.id),
          ],
          newAchievements: newlyEarned,
          leaderboard: newLeaderboard,
        });

        if (encouragement) {
          setTimeout(() => set({ encouragementMessage: null }), 2000);
        }

        return true;
      },

      refreshBlocks: () => {
        const state = get();
        if (state.refreshCharges <= 0 || state.isGameOver) return false;

        const newBlocks = dealPlayableBlocks(state.grid, state.difficulty, 3);
        const noMoves = isGameOver(state.grid, newBlocks);
        const trueDeadlock = noMoves && isTrueDeadlock(state.grid, newBlocks);
        const newCharges = state.refreshCharges - 1;
        const hasUndoAvailable = Boolean(state.journeyLevel) && state.undoCharges > 0;
        const gameOver = trueDeadlock && newCharges === 0 && !hasUndoAvailable;

        let newLeaderboard = state.leaderboard;
        if (gameOver && state.score > 0) {
          const record: ScoreRecord = {
            score: state.score,
            gridSize: state.gridSize,
            difficulty: state.difficulty,
            date: new Date().toLocaleDateString(),
          };
          newLeaderboard = [...state.leaderboard, record]
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);
        }

        set({
          availableBlocks: newBlocks,
          refreshCharges: newCharges,
          isGameOver: gameOver,
          noMovesLeft: noMoves,
          usedRefresh: true,
          leaderboard: newLeaderboard,
        });
        return true;
      },

      undoMove: () => {
        const state = get();
        if (state.undoCharges <= 0 || state.history.length === 0 || state.isGameOver) return false;

        const [last, ...rest] = state.history;
        set({
          grid: last.grid,
          availableBlocks: last.availableBlocks,
          score: last.score,
          combo: last.combo,
          refreshCharges: last.refreshCharges,
          history: rest,
          undoCharges: state.undoCharges - 1,
          isGameOver: false,
          noMovesLeft: false,
        });
        return true;
      },

      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      setSoundVolume: (vol) => set({ soundVolume: Math.max(0, Math.min(1, vol)) }),
      toggleHaptic: () => set((state) => ({ hapticEnabled: !state.hapticEnabled })),
      
      resetGame: () => {
        const state = get();
        set({
          grid: createEmptyGrid(state.gridSize),
          score: 0,
          availableBlocks: getRandomBlocks(3, state.difficulty),
          isGameOver: false,
          refreshCharges: 3,
          combo: 0,
          maxCombo: 0,
          encouragementMessage: null,
          lastInvalidAction: null,
          history: [],
          undoCharges: 3,
          usedRefresh: false,
          blocksPlaced: 0,
          totalLinesCleared: 0,
          boardClears: 0,
          newAchievements: [],
          hasUsedAdContinue: false,
          noMovesLeft: false,
          isStageCleared: false,
          lastClearedLines: 0,
          timeLeft: state.isDailyChallenge ? 120 : null,
        });
      },

      setInvalidAction: (type) => {
        set({ lastInvalidAction: { type, timestamp: Date.now() } });
        setTimeout(() => {
          const state = get();
          if (state.lastInvalidAction?.type === type) {
            set({ lastInvalidAction: null });
          }
        }, 2000);
      },

      clearNewAchievements: () => set({ newAchievements: [] }),

      completeDailyChallenge: () => {
        const state = get();
        const todayId = getTodayChallengeId();
        if (state.dailyChallengeId === todayId && state.lastDailyDate !== todayId) {
          // Check if streak continues (was last played yesterday)
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayId = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
          const streak = state.lastDailyDate === yesterdayId ? state.dailyStreak + 1 : 1;
          set({ lastDailyDate: todayId, dailyStreak: streak });
        }
      },

      resetProgress: () => {
        set({
          highScore: 0,
          leaderboard: [],
          unlockedAchievementIds: [],
          dailyStreak: 0,
          lastDailyDate: null,
          score: 0,
        });
      },

      setJourneyLevel: (level) => set({ journeyLevel: level }),
      
      decrementTime: () => {
        const { timeLeft, isGameOver } = get();
        if (timeLeft !== null && timeLeft > 0 && !isGameOver) {
          const newTime = timeLeft - 1;
          set({ timeLeft: newTime, isGameOver: newTime <= 0 });
        }
      },

      addTime: (seconds) => {
        const { timeLeft, isGameOver } = get();
        if (timeLeft !== null && !isGameOver) {
          set({ timeLeft: Math.min(timeLeft + seconds, 120) }); // Cap at 120 secs max
        }
      },

      removeCell: (row, col) => {
        const state = get();
        if (state.isGameOver) return;

        const newGrid = state.grid.map((r, ri) => 
          r.map((c, ci) => (ri === row && ci === col ? null : c))
        );

        // Check for lines cleared after deletion (though usually only 1 cell changes, 
        // it might complete multiple lines if that was the last cell needed).
        const { newGrid: clearedGrid, clearedLines } = checkLines(newGrid);
        
        let newScore = state.score;
        let newTotalLines = state.totalLinesCleared;
        let newCombo = state.combo;

        if (clearedLines > 0) {
          newCombo += 1;
          newScore += clearedLines * 100 * newCombo;
          newTotalLines += clearedLines;
        }

        set({
          grid: clearedGrid,
          score: newScore,
          totalLinesCleared: newTotalLines,
          combo: newCombo,
          lastClearedLines: clearedLines,
        });

        if (clearedLines > 0) {
          setTimeout(() => set({ encouragementMessage: 'SMASH!' }), 100);
          setTimeout(() => set({ encouragementMessage: null }), 1600);
        }
      },

      continueGameAfterAd: () => {
        const state = get();
        if (state.hasUsedAdContinue) return;
        const size = state.grid.length;
        const centerStart = Math.max(0, Math.floor(size / 2) - 1);
        const centerEnd = Math.min(size - 1, centerStart + 2);
        const clearedGrid = state.grid.map((row, r) =>
          row.map((cell, c) =>
            r >= centerStart && r <= centerEnd && c >= centerStart && c <= centerEnd ? null : cell
          )
        );
        const newBlocks = isGameOver(clearedGrid, state.availableBlocks)
          ? getRandomBlocks(3, state.difficulty)
          : state.availableBlocks;

        set({
          grid: clearedGrid,
          availableBlocks: newBlocks,
          isGameOver: false,
          noMovesLeft: false,
          refreshCharges: Math.max(1, state.refreshCharges),
          undoCharges: Math.max(1, state.undoCharges),
          timeLeft: state.isDailyChallenge ? Math.min(120, (state.timeLeft ?? 0) + 30) : state.timeLeft,
          hasUsedAdContinue: true,
        });
      },

      grantFreeRefreshTray: () => {
        const state = get();
        if (state.isGameOver) return;
        let workingGrid = state.grid;
        let newBlocks = getRandomBlocks(3, state.difficulty);
        for (let attempt = 0; attempt < 8; attempt++) {
          if (!isGameOver(workingGrid, newBlocks)) break;
          newBlocks = getRandomBlocks(3, state.difficulty);
        }
        // If the board has zero space left at all, clear a small center pocket so the rewarded ad always unblocks play
        if (isGameOver(workingGrid, newBlocks)) {
          const size = workingGrid.length;
          const mid = Math.floor(size / 2);
          workingGrid = workingGrid.map((row, r) =>
            row.map((cell, c) =>
              Math.abs(r - mid) <= 1 && Math.abs(c - mid) <= 1 ? null : cell
            )
          );
        }
        set({
          grid: workingGrid,
          availableBlocks: newBlocks,
          noMovesLeft: false,
          isGameOver: false,
          usedRefresh: true,
        });
      },

      rotateTrayBlock: (blockId) => {
        const state = get();
        if (state.isGameOver) return;
        const availableBlocks = state.availableBlocks.map((b) => (b.id === blockId ? rotateBlock(b) : b));
        set({ availableBlocks, noMovesLeft: isGameOver(state.grid, availableBlocks) });
      },

      recordCurrentRun: () => {
        const state = get();
        if (state.score <= 0 || state.isGameOver) return;
        const today = new Date().toLocaleDateString();
        const alreadyRecorded = state.leaderboard.some(
          (r) =>
            r.score === state.score &&
            r.gridSize === state.gridSize &&
            r.difficulty === state.difficulty &&
            r.date === today
        );
        if (alreadyRecorded) return;
        const record: ScoreRecord = {
          score: state.score,
          gridSize: state.gridSize,
          difficulty: state.difficulty,
          date: today,
        };
        set({
          leaderboard: [...state.leaderboard, record]
            .sort((a, b) => b.score - a.score)
            .slice(0, 10),
        });
      },
    }),
    {
      name: 'block-master-storage',
      partialize: (state) => ({ 
        highScore: state.highScore, 
        soundEnabled: state.soundEnabled,
        soundVolume: state.soundVolume,
        hapticEnabled: state.hapticEnabled,
        grid: state.grid,
        gridSize: state.gridSize,
        difficulty: state.difficulty,
        score: state.score,
        availableBlocks: state.availableBlocks,
        refreshCharges: state.refreshCharges,
        combo: state.combo,
        undoCharges: state.undoCharges,
        unlockedAchievementIds: state.unlockedAchievementIds,
        leaderboard: state.leaderboard,
        dailyStreak: state.dailyStreak,
        lastDailyDate: state.lastDailyDate,
        maxCombo: state.maxCombo,
        isStageCleared: state.isStageCleared,
        journeyLevel: state.journeyLevel,
      }),
    }
  )
);

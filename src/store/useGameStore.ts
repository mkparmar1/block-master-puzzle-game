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
  isTrueDeadlock,
  relieveBoard
} from '../game/gridLogic';
import { BlockTemplate, getRandomBlocks, Difficulty, rotateBlock } from '../game/blockShapes';
import { Achievement, checkAchievements } from '../lib/achievements';
import { getTodayChallengeId } from '../lib/dailySeed';
import { CampaignLevel } from '../lib/campaignLevels';
import { usePlayerStore } from './usePlayerStore';
import {
  BOMB_DEFUSE_POINTS,
  CHEST,
  DEFAULT_BOMB_MOVES,
  DEFAULT_SURGE_STEP,
  GOLD,
  HARD_MIX_FROM_SCORE,
  PowerKind,
  SURGE_INFO,
  SURGE_SEQUENCE,
  SurgeKind,
  applyPowerPiece,
  bombCell,
  bombMovesFor,
  canPlacePiece,
  fullLines,
  makePowerPiece,
  spawnSpecialCell,
  specialsInLines,
  tickBombs,
} from '../game/surges';

/** classic: rows and columns clear. sudoku: 9×9 board where 3×3 squares clear too */
/** zen: no game over, a stuck board clears two rows. bomb: Bomb Rush, ticking bombs keep coming */
export type GameMode = 'classic' | 'sudoku' | 'zen' | 'bomb';

/** Something a Temple Surge did, shown as a banner and logged by the game screen */
export interface SurgeEvent {
  id: number;
  icon: string;
  title: string;
  text: string;
  /** Analytics: which surprise arrived, or what happened to a bomb */
  log: 'surge_reached' | 'bomb_defused' | 'bomb_exploded' | null;
  kind: string;
}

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
  gameMode: GameMode;
  startGame: (size: number, difficulty: Difficulty, isDaily?: boolean, mode?: GameMode) => void;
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

  // Temple Surges (Classic only): a surprise every surgeStep points
  surgesEnabled: boolean;
  surgeStep: number;
  surgeBombMoves: number;
  nextSurgeAt: number;
  surgeCount: number;
  surgeEvent: SurgeEvent | null;
  /** Bombs defused in this run (Bomb Rush shows it) */
  bombsDefused: number;
  setSurgeConfig: (config: { enabled?: boolean; step?: number; bombMoves?: number }) => void;
  continueGameAfterAd: () => void;
  grantFreeRefreshTray: () => void;
  recordCurrentRun: () => void;
  rotateTrayBlock: (blockId: string) => void;
}

/** A tray where each piece has a `hardMix` chance of coming from the hard pool */
function randomTray(count: number, difficulty: Difficulty, hardMix: number): BlockTemplate[] {
  if (hardMix <= 0) return getRandomBlocks(count, difficulty);
  return Array.from({ length: count }, () =>
    getRandomBlocks(1, Math.random() < hardMix ? 'hard' : difficulty)[0]
  );
}

function dealPlayableBlocks(grid: Grid, difficulty: Difficulty, count: number = 3, hardMix = 0): BlockTemplate[] {
  let bestDeal = randomTray(count, difficulty, hardMix);
  let bestPlayableCount = 0;

  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = attempt === 0 ? bestDeal : randomTray(count, difficulty, hardMix);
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
      surgesEnabled: true,
      surgeStep: DEFAULT_SURGE_STEP,
      surgeBombMoves: DEFAULT_BOMB_MOVES,
      nextSurgeAt: DEFAULT_SURGE_STEP,
      surgeCount: 0,
      surgeEvent: null,
      bombsDefused: 0,

      setSurgeConfig: ({ enabled, step, bombMoves }) => {
        const state = get();
        const newStep = step && step >= 100 ? Math.round(step) : state.surgeStep;
        set({
          surgesEnabled: enabled ?? state.surgesEnabled,
          surgeStep: newStep,
          surgeBombMoves: bombMoves && bombMoves >= 2 ? Math.round(bombMoves) : state.surgeBombMoves,
          // Keep the next milestone on the new spacing without skipping past the current score
          nextSurgeAt: newStep !== state.surgeStep
            ? (Math.floor(state.score / newStep) + 1) * newStep
            : state.nextSurgeAt,
        });
      },

      gameMode: 'classic',

      startGame: (size, difficulty, isDaily = false, mode = 'classic') => {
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
          gameMode: mode,
          nextSurgeAt: get().surgeStep,
          surgeCount: 0,
          surgeEvent: null,
          bombsDefused: 0,
        });
      },

      placeBlock: (blockId, row, col, shape) => {
        const state = get();
        const blockIndex = state.availableBlocks.findIndex((b) => b.id === blockId);
        if (blockIndex === -1) return false;

        const block = state.availableBlocks[blockIndex];
        const blockShape = shape || block.shape;
        if (!canPlacePiece(state.grid, { shape: blockShape, power: block.power }, row, col)) return false;
        // Surprises run in Classic, Custom and Block Sudoku; Zen stays calm and Bomb Rush has its own bombs
        const surgesOn = state.surgesEnabled && !state.journeyLevel && !state.isDailyChallenge
          && state.gameMode !== 'zen' && state.gameMode !== 'bomb';
        const bombRush = state.gameMode === 'bomb' && !state.journeyLevel && !state.isDailyChallenge;

        // Save history snapshot before placing
        const snapshot: HistorySnapshot = {
          grid: state.grid.map(r => [...r]),
          availableBlocks: state.availableBlocks.map(b => ({ ...b, shape: b.shape.map(r => [...r]) })),
          score: state.score,
          combo: state.combo,
          refreshCharges: state.refreshCharges,
        };
        const newHistory = [snapshot, ...state.history].slice(0, 5); // keep 5

        // Place the block (a power piece acts on the board instead of filling it)
        let newGrid: Grid;
        let powerLines = 0;
        let specialsHit: string[] = [];
        if (block.power) {
          const result = applyPowerPiece(state.grid, block.power, row, col);
          newGrid = result.grid;
          powerLines = result.clearedLines;
          specialsHit = result.specialsHit;
        } else {
          newGrid = placeBlock(state.grid, blockShape, block.color, row, col);
        }
        const newBlocksPlaced = state.blocksPlaced + 1;
        
        // Calculate points for placement
        const placementPoints = blockShape.flat().filter(v => v === 1).length * 10;
        
        // Special cells in lines about to clear pay out
        const sudoku = state.gameMode === 'sudoku';
        const full = fullLines(newGrid, sudoku);
        specialsHit = [...specialsHit, ...specialsInLines(newGrid, full.rows, full.cols, full.boxes)];

        // Check for cleared lines (and 3×3 squares in Block Sudoku)
        const lineResult = checkLines(newGrid, sudoku);
        let clearedGrid = lineResult.newGrid;
        const clearedLines = lineResult.clearedLines + powerLines;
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

        // Temple Surges: payouts, bomb countdown, then the next surprise
        let surgeBonus = 0;
        let refreshBonus = 0;
        let surgeEvent: SurgeEvent | null = null;
        let nextSurgeAt = state.nextSurgeAt;
        let surgeCount = state.surgeCount;
        let pendingPower: PowerKind | null = null;
        const eventId = Date.now();
        const golds = specialsHit.filter((c) => c === GOLD).length;
        const chests = specialsHit.filter((c) => c === CHEST).length;
        const defused = specialsHit.filter((c) => c.startsWith('sp:bomb:')).length;
        if (golds > 0) {
          usePlayerStore.getState().addStars(10 * golds);
          surgeEvent = { id: eventId, icon: '🪙', title: `+${10 * golds} Stars!`, text: 'Gold block cleared', log: null, kind: 'gold' };
        }
        if (chests > 0) {
          refreshBonus += chests;
          surgeEvent = { id: eventId, icon: '🎁', title: 'Free Refresh!', text: 'Treasure chest opened', log: null, kind: 'chest' };
        }
        if (defused > 0) {
          surgeBonus += BOMB_DEFUSE_POINTS * defused;
          surgeEvent = { id: eventId, icon: '✅', title: `Defused! +${BOMB_DEFUSE_POINTS * defused}`, text: 'Bomb cleared in time', log: 'bomb_defused', kind: 'tickingBomb' };
        }
        let bombRushOver = false;
        if (surgesOn || bombRush) {
          const ticked = tickBombs(clearedGrid);
          clearedGrid = ticked.grid;
          if (ticked.exploded > 0) {
            bombRushOver = bombRush;
            surgeEvent = bombRush
              ? { id: eventId, icon: '💥', title: 'Boom!', text: 'A bomb went off. Run over!', log: 'bomb_exploded', kind: 'bombRush' }
              : { id: eventId, icon: '💥', title: 'Boom!', text: 'The bomb left stone blocks', log: 'bomb_exploded', kind: 'tickingBomb' };
          }
        }

        const newScore = state.score + placementPoints + linePoints + surgeBonus;

        if (surgesOn && newScore >= nextSurgeAt) {
          const kind: SurgeKind = SURGE_SEQUENCE[surgeCount % SURGE_SEQUENCE.length];
          let arrived = true;
          if (kind === 'bombPiece' || kind === 'rainbow') {
            pendingPower = kind === 'bombPiece' ? 'bomb' : 'rainbow';
          } else {
            const cell = kind === 'gold' ? GOLD : kind === 'chest' ? CHEST : bombCell(bombMovesFor(surgeCount, state.surgeBombMoves));
            const spawned = spawnSpecialCell(clearedGrid, cell);
            if (spawned) clearedGrid = spawned;
            else arrived = false; // no safe spot this time: the surprise is skipped
          }
          surgeCount += 1;
          nextSurgeAt = (Math.floor(newScore / state.surgeStep) + 1) * state.surgeStep;
          if (arrived) {
            surgeEvent = { id: eventId, ...SURGE_INFO[kind], log: 'surge_reached', kind };
          }
        }
        const newHighScore = Math.max(newScore, state.highScore);
        const newMaxCombo = Math.max(newCombo, state.maxCombo);

        // Remove the used block
        const newAvailableBlocks = [...state.availableBlocks];
        newAvailableBlocks.splice(blockIndex, 1);

        // Bomb Rush: a new bomb every 4 moves (at most 2 on the board); countdowns shrink as the run goes on
        if (bombRush && !bombRushOver && newBlocksPlaced % 4 === 0) {
          const bombsOnBoard = clearedGrid.flat().filter((c) => c !== null && c.startsWith('sp:bomb:')).length;
          if (bombsOnBoard < 2) {
            const moves = Math.max(5, 10 - Math.floor(newBlocksPlaced / 30));
            const spawned = spawnSpecialCell(clearedGrid, bombCell(moves));
            if (spawned) {
              clearedGrid = spawned;
              if (!surgeEvent) {
                surgeEvent = { id: eventId, icon: '💣', title: 'Bomb incoming!', text: `Clear its line within ${moves} moves`, log: null, kind: 'bombRush' };
              }
            }
          }
        }

        // If no blocks left, deal a smart playable set (bigger pieces mix in late in a Classic run)
        const hardMix = surgesOn && newScore >= HARD_MIX_FROM_SCORE && state.difficulty !== 'hard' ? 0.25 : 0;
        let finalAvailableBlocks = newAvailableBlocks.length === 0
          ? dealPlayableBlocks(clearedGrid, state.difficulty, 3, hardMix)
          : newAvailableBlocks;
        // A power piece surprise takes one tray slot
        if (pendingPower) {
          const slot = Math.floor(Math.random() * finalAvailableBlocks.length);
          finalAvailableBlocks[slot] = makePowerPiece(pendingPower);
        }

        // Zen: never stuck. Clear the two fullest rows and deal fresh pieces
        const zen = state.gameMode === 'zen' && !state.journeyLevel && !state.isDailyChallenge;
        if (zen && isTrueDeadlock(clearedGrid, finalAvailableBlocks)) {
          clearedGrid = relieveBoard(clearedGrid);
          finalAvailableBlocks = dealPlayableBlocks(clearedGrid, state.difficulty, 3);
          surgeEvent = { id: eventId, icon: '🍃', title: 'Breathe', text: 'Two rows cleared to keep you going', log: null, kind: 'zen' };
        }

        // Check for game over (only count Undo if in Journey mode where Undo is available)
        const noMoves = isGameOver(clearedGrid, finalAvailableBlocks);
        const trueDeadlock = noMoves && isTrueDeadlock(clearedGrid, finalAvailableBlocks);
        const hasUndoAvailable = Boolean(state.journeyLevel) && state.undoCharges > 0;
        const gameOver = !zen && (
          (trueDeadlock && state.refreshCharges + refreshBonus === 0 && !hasUndoAvailable) || bombRushOver
        );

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
          refreshCharges: state.refreshCharges + refreshBonus,
          nextSurgeAt,
          surgeCount,
          surgeEvent: surgeEvent ?? state.surgeEvent,
          bombsDefused: state.bombsDefused + defused,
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
        const gameOver = state.gameMode !== 'zen' && trueDeadlock && newCharges === 0 && !hasUndoAvailable;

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
          nextSurgeAt: state.surgeStep,
          surgeCount: 0,
          surgeEvent: null,
          bombsDefused: 0,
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
        const { newGrid: clearedGrid, clearedLines } = checkLines(newGrid, state.gameMode === 'sudoku');
        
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
        gameMode: state.gameMode,
        bombsDefused: state.bombsDefused,
        nextSurgeAt: state.nextSurgeAt,
        surgeCount: state.surgeCount,
      }),
    }
  )
);

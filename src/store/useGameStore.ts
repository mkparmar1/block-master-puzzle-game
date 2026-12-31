/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedLocalStorage } from '../lib/debouncedStorage';
import {
  BoardShape,
  Grid,
  createEmptyGrid,
  createShapedGrid,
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
import { PUZZLE_LEVELS, PuzzleLevel } from '../lib/puzzles';
import { usePlayerStore } from './usePlayerStore';
import {
  BOMB_DEFUSE_POINTS,
  CHEST,
  DEFAULT_BOMB_MOVES,
  DEFAULT_SURGE_STEP,
  DRY_SPELL_MOVES,
  FEVER_MOVES,
  GOLD,
  HARD_MIX_FROM_SCORE,
  MYSTERY,
  RESCUE_COOLDOWN,
  RESCUE_FILL,
  rollMysteryPrize,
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
import { DEFAULT_TIDE_EVERY, applyTide, tideDirection, tideInterval } from '../game/tide';

/** classic: rows and columns clear. sudoku: 9×9 board where 3×3 squares clear too */
/** zen: no game over, a stuck board clears two rows. bomb: Bomb Rush, ticking bombs keep coming.
 *  tide: Rising Tide, rows keep pushing in and an overflow ends the run */
export type GameMode = 'classic' | 'sudoku' | 'zen' | 'bomb' | 'tide';

/** Something a Temple Surge did, shown as a banner and logged by the game screen */
export interface SurgeEvent {
  id: number;
  icon: string;
  title: string;
  text: string;
  /** Analytics: which surprise arrived, or what happened to a bomb */
  log: 'surge_reached' | 'bomb_defused' | 'bomb_exploded' | null;
  kind: string;
  /** Visual effect to play on the board: an explosion, or a rainbow beam along a row and column */
  fx?: 'blast' | 'beam' | 'tide' | 'wave' | 'lava' | 'vortex' | 'nova';
  /** Board cell the effect is centred on */
  at?: { row: number; col: number };
  /** Effect only, no banner */
  silent?: boolean;
}

export interface ClearEventSnapshot {
  id: number;
  rows: number[];
  cols: number[];
  cells: { row: number; col: number; color: string }[];
  lines: number;
  combo: number;
  points: number;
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
  musicEnabled: boolean;
  musicVolume: number; // 0.0 – 1.0
  hapticEnabled: boolean;
  lastClearedLines: number;
  lastClearEvent: ClearEventSnapshot | null;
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
  activePuzzleId: number | null;
  gemsCollected: number;
  movesRemaining: number | null;
  
  // Actions
  gameMode: GameMode;
  startGame: (size: number, difficulty: Difficulty, isDaily?: boolean, mode?: GameMode, boardShape?: BoardShape) => void;
  placeBlock: (blockId: string, row: number, col: number, shape?: number[][]) => boolean;
  refreshBlocks: () => boolean;
  undoMove: () => boolean;
  toggleSound: () => void;
  setSoundVolume: (vol: number) => void;
  toggleMusic: () => void;
  setMusicVolume: (vol: number) => void;
  toggleHaptic: () => void;
  resetGame: () => void;
  setInvalidAction: (type: 'occupied' | 'out-of-bounds') => void;
  clearNewAchievements: () => void;
  completeDailyChallenge: () => void;
  resetProgress: () => void;
  setJourneyLevel: (level: CampaignLevel | null) => void;
  startPuzzle: (puzzle: PuzzleLevel) => void;
  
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
  /** Everything the last move triggered, shown as banners one after another */
  surgeEvents: SurgeEvent[];
  /** Moves of double points left */
  feverMoves: number;
  movesSinceClear: number;
  lastRescueAt: number;
  /** Rising Tide mode: a new row pushes in every few moves, faster as the run goes on */
  tideEnabled: boolean;
  tideEvery: number;
  movesUntilTide: number;
  tideCount: number;
  /** Best score in Rising Tide (shown on Home) */
  tideBest: number;
  setSurgeConfig: (config: { enabled?: boolean; step?: number; bombMoves?: number; tideEnabled?: boolean; tideEvery?: number }) => void;
  continueGameAfterAd: () => void;
  grantFreeRefreshTray: () => void;
  triggerGameOver: () => void;
  grantStarterPower: (power: 'bomb' | 'rainbow', cost: number) => boolean;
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
      musicEnabled: true,
      musicVolume: 0.45,
      hapticEnabled: true,
      lastClearedLines: 0,
      lastClearEvent: null,
      refreshCharges: 0,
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
      activePuzzleId: null,
      gemsCollected: 0,
      movesRemaining: null,
      hasUsedAdContinue: false,
      surgesEnabled: true,
      surgeStep: DEFAULT_SURGE_STEP,
      surgeBombMoves: DEFAULT_BOMB_MOVES,
      nextSurgeAt: DEFAULT_SURGE_STEP,
      surgeCount: 0,
      surgeEvent: null,
      bombsDefused: 0,
      surgeEvents: [],
      feverMoves: 0,
      movesSinceClear: 0,
      lastRescueAt: -99,
      tideEnabled: true,
      tideEvery: DEFAULT_TIDE_EVERY,
      movesUntilTide: DEFAULT_TIDE_EVERY,
      tideCount: 0,
      tideBest: 0,

      setSurgeConfig: ({ enabled, step, bombMoves, tideEnabled, tideEvery }) => {
        const state = get();
        const newTideEvery = tideEvery && tideEvery >= 4 ? Math.round(tideEvery) : state.tideEvery;
        const newStep = step && step >= 100 ? Math.round(step) : state.surgeStep;
        set({
          surgesEnabled: enabled ?? state.surgesEnabled,
          surgeStep: newStep,
          surgeBombMoves: bombMoves && bombMoves >= 2 ? Math.round(bombMoves) : state.surgeBombMoves,
          tideEnabled: tideEnabled ?? state.tideEnabled,
          tideEvery: newTideEvery,
          movesUntilTide: Math.min(state.movesUntilTide, newTideEvery),
          // Keep the next milestone on the new spacing without skipping past the current score
          nextSurgeAt: newStep !== state.surgeStep
            ? (Math.floor(state.score / newStep) + 1) * newStep
            : state.nextSurgeAt,
        });
      },

      gameMode: 'classic',

      startGame: (size, difficulty, isDaily = false, mode = 'classic', boardShape = 'square') => {
        // A run left unfinished on Home is kept in the leaderboard before it is replaced
        get().recordCurrentRun();
        set({
          grid: createShapedGrid(size, boardShape),
          gridSize: size,
          difficulty,
          score: 0,
          availableBlocks: getRandomBlocks(3, difficulty),
          isGameOver: false,
          isStageCleared: false,
          lastClearedLines: 0,
          lastClearEvent: null,
          refreshCharges: 0,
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
          activePuzzleId: null,
          gemsCollected: 0,
          movesRemaining: null,
          hasUsedAdContinue: false,
          gameMode: mode,
          nextSurgeAt: get().surgeStep,
          surgeCount: 0,
          surgeEvent: null,
          bombsDefused: 0,
          surgeEvents: [],
          feverMoves: 0,
          movesSinceClear: 0,
          lastRescueAt: -99,
          movesUntilTide: get().tideEvery,
          tideCount: 0,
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
        const surgesOn = state.surgesEnabled && !state.journeyLevel && !state.isDailyChallenge && state.activePuzzleId === null
          && state.gameMode !== 'zen' && state.gameMode !== 'bomb';
        const bombRush = state.gameMode === 'bomb' && !state.journeyLevel && !state.isDailyChallenge && state.activePuzzleId === null;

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

        // Snapshot exact cleared cell coordinates & colors for per-cell destruction VFX
        let clearSnapshot: ClearEventSnapshot | null = null;
        if (clearedLines > 0) {
          const clearedCells: { row: number; col: number; color: string }[] = [];
          const size = newGrid.length;
          for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
              const before = newGrid[r][c];
              if (before && clearedGrid[r][c] === null) {
                clearedCells.push({ row: r, col: c, color: before });
              }
            }
          }
          clearSnapshot = {
            id: Date.now() + Math.random(),
            rows: full.rows,
            cols: full.cols,
            cells: clearedCells,
            lines: clearedLines,
            combo: state.combo + 1,
            points: clearedLines * 100 * (state.combo + 1),
          };
        }

        let newCombo = state.combo;
        let linePoints = 0;
        let encouragement = null;
        let newBoardClears = state.boardClears;
        
        if (clearedLines > 0) {
          usePlayerStore.getState().recordEventLines(clearedLines);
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

        // Temple Surges: payouts, bomb countdown, reactions to how you play, then the next milestone
        let surgeBonus = 0;
        let refreshBonus = 0;
        let nextSurgeAt = state.nextSurgeAt;
        let surgeCount = state.surgeCount;
        let feverMoves = state.feverMoves;
        let movesSinceClear = clearedLines > 0 ? 0 : state.movesSinceClear + 1;
        let lastRescueAt = state.lastRescueAt;
        const pendingPowers: PowerKind[] = [];
        const events: SurgeEvent[] = [];
        const eventId = Date.now();
        const addEvent = (e: Omit<SurgeEvent, 'id'>) => { events.push({ id: eventId + events.length, ...e }); };
        const giveStars = (n: number) => usePlayerStore.getState().addStars(n);
        if (block.power) {
          const fxMap: Record<PowerKind, SurgeEvent['fx']> = {
            bomb: 'blast',
            rainbow: 'beam',
            wave: 'wave',
            lava: 'lava',
            vortex: 'vortex',
            nova: 'nova',
          };
          addEvent({ icon: '', title: '', text: '', log: null, kind: block.power, fx: fxMap[block.power], at: { row, col }, silent: true });
        }

        const streakResult = usePlayerStore.getState().recordDailyPlay();
        if (streakResult && streakResult.bonusStars > 0) {
          addEvent({
            icon: '🔥',
            title: `${streakResult.streak}-Day Streak! +${streakResult.bonusStars}★`,
            text: 'Daily play bonus',
            log: null,
            kind: 'perfect',
          });
        }

        const golds = specialsHit.filter((c) => c === GOLD).length;
        const chests = specialsHit.filter((c) => c === CHEST).length;
        const mysteries = specialsHit.filter((c) => c === MYSTERY).length;
        const defused = specialsHit.filter((c) => c.startsWith('sp:bomb:')).length;
        const gemsHit = specialsHit.filter((c) => c === 'sp:gem').length;
        const newGemsCollected = state.gemsCollected + gemsHit;
        if (golds > 0) {
          giveStars(10 * golds);
          addEvent({ icon: '🪙', title: `+${10 * golds} Stars!`, text: 'Gold block cleared', log: null, kind: 'gold' });
        }
        if (chests > 0) {
          refreshBonus += chests;
          addEvent({ icon: '🎁', title: 'Free Refresh!', text: 'Treasure chest opened', log: null, kind: 'chest' });
          const drop = usePlayerStore.getState().unlockRandomRelic();
          if (drop.isNew) {
            addEvent({
              icon: drop.relic.icon,
              title: `Relic: ${drop.relic.name}!`,
              text: drop.completedSet ? `${drop.completedSet.title} set complete!` : 'Added to Album',
              log: null,
              kind: 'chest',
            });
          }
        }
        for (let i = 0; i < mysteries; i++) {
          const prize = rollMysteryPrize();
          if (prize === 'stars') giveStars(20);
          else if (prize === 'refresh') refreshBonus += 1;
          else pendingPowers.push(prize);
          const label = {
            stars: '+20 Stars',
            refresh: 'Free Refresh',
            rainbow: 'Rainbow Piece',
            bomb: 'Bomb Piece',
            wave: 'Tidal Wave',
            lava: 'Lava Blast',
            vortex: 'Wind Vortex',
            nova: 'Sun Nova',
          }[prize];
          addEvent({ icon: '❓', title: `Mystery: ${label}!`, text: 'Mystery box opened', log: null, kind: 'mystery' });
          const drop = usePlayerStore.getState().unlockRandomRelic();
          if (drop.isNew) {
            addEvent({
              icon: drop.relic.icon,
              title: `Relic: ${drop.relic.name}!`,
              text: drop.completedSet ? `${drop.completedSet.title} set complete!` : 'Added to Album',
              log: null,
              kind: 'mystery',
            });
          }
        }
        if (defused > 0) {
          surgeBonus += BOMB_DEFUSE_POINTS * defused;
          addEvent({ icon: '✅', title: `Defused! +${BOMB_DEFUSE_POINTS * defused}`, text: 'Bomb cleared in time', log: 'bomb_defused', kind: 'tickingBomb' });
        }
        let bombRushOver = false;
        if (surgesOn || bombRush) {
          const ticked = tickBombs(clearedGrid);
          clearedGrid = ticked.grid;
          if (ticked.exploded > 0) {
            bombRushOver = bombRush;
            for (const [r, c] of ticked.explodedAt) {
              addEvent({ icon: '', title: '', text: '', log: null, kind: 'explosion', fx: 'blast', at: { row: r, col: c }, silent: true });
            }
            addEvent(bombRush
              ? { icon: '💥', title: 'Boom!', text: 'A bomb went off. Run over!', log: 'bomb_exploded', kind: 'bombRush' }
              : { icon: '💥', title: 'Boom!', text: 'The bomb left stone blocks', log: 'bomb_exploded', kind: 'tickingBomb' });
          }
        }

        // Reactions to how you play (Classic, Custom, Block Sudoku)
        if (surgesOn) {
          const naturalClears = lineResult.clearedLines; // rainbow clears don't count as a double clear
          if (newCombo === 3) {
            pendingPowers.push('rainbow');
            addEvent({ icon: '🌈', title: 'Combo x3!', text: 'Free rainbow piece', log: 'surge_reached', kind: 'combo3' });
          }
          if (newCombo === 5) {
            giveStars(15);
            addEvent({ icon: '⭐', title: 'Combo x5! +15 Stars', text: 'Keep the streak going', log: 'surge_reached', kind: 'combo5' });
          }
          if (naturalClears >= 3) {
            pendingPowers.push('bomb');
            addEvent({ icon: '💣', title: 'Triple Clear!', text: 'Free bomb piece', log: 'surge_reached', kind: 'triple' });
          } else if (naturalClears === 2) {
            giveStars(5);
            addEvent({ icon: '⭐', title: 'Double Clear! +5 Stars', text: 'Two lines at once', log: 'surge_reached', kind: 'double' });
          }
          if (newBoardClears > state.boardClears) {
            giveStars(25);
            addEvent({ icon: '🌟', title: 'Perfect! +25 Stars', text: 'Whole board cleared', log: 'surge_reached', kind: 'perfect' });
          }
          if (movesSinceClear >= DRY_SPELL_MOVES) {
            pendingPowers.push('rainbow');
            movesSinceClear = 0;
            addEvent({ icon: '🍀', title: 'Lucky Break!', text: 'A rainbow piece to get you clearing', log: 'surge_reached', kind: 'lucky' });
          }
        }

        // Fever doubles everything scored this move
        const multiplier = surgesOn && feverMoves > 0 ? 2 : 1;
        if (multiplier > 1) feverMoves -= 1;
        const newScore = state.score + (placementPoints + linePoints + surgeBonus) * multiplier;

        if (surgesOn && newScore >= nextSurgeAt) {
          const kind: SurgeKind = SURGE_SEQUENCE[surgeCount % SURGE_SEQUENCE.length];
          let arrived = true;
          if (kind === 'bombPiece' || kind === 'rainbow') {
            pendingPowers.push(kind === 'bombPiece' ? 'bomb' : 'rainbow');
          } else if (kind === 'fever') {
            feverMoves = FEVER_MOVES;
          } else {
            const cell = kind === 'gold' ? GOLD
              : kind === 'chest' ? CHEST
              : kind === 'mystery' ? MYSTERY
              : bombCell(bombMovesFor(surgeCount, state.surgeBombMoves));
            const spawned = spawnSpecialCell(clearedGrid, cell);
            if (spawned) clearedGrid = spawned;
            else arrived = false; // no safe spot this time: the surprise is skipped
          }
          surgeCount += 1;
          nextSurgeAt = (Math.floor(newScore / state.surgeStep) + 1) * state.surgeStep;
          if (arrived) {
            addEvent({ ...SURGE_INFO[kind], log: 'surge_reached', kind });
          }
        }

        // Rescue: a nearly full board gets a bomb piece (not too often)
        if (surgesOn) {
          const cells = clearedGrid.length * clearedGrid.length;
          const filled = clearedGrid.flat().filter((c) => c !== null).length;
          if (filled / cells >= RESCUE_FILL && newBlocksPlaced - lastRescueAt >= RESCUE_COOLDOWN) {
            pendingPowers.push('bomb');
            lastRescueAt = newBlocksPlaced;
            addEvent({ icon: '🛟', title: 'Rescue!', text: 'Board is getting full. Free bomb piece', log: 'surge_reached', kind: 'rescue' });
          }
        }
        const newHighScore = Math.max(newScore, state.highScore);
        const newMaxCombo = Math.max(newCombo, state.maxCombo);

        // Remove the used block
        let newAvailableBlocks = [...state.availableBlocks];
        newAvailableBlocks.splice(blockIndex, 1);

        // Air Vortex morphs remaining tray pieces into compact helper shapes
        if (block.power === 'vortex' && newAvailableBlocks.length > 0) {
          const easyShapes = [[[1]], [[1, 1]], [[1], [1]], [[1, 1], [1, 0]]];
          newAvailableBlocks = newAvailableBlocks.map((b) =>
            b.power ? b : { ...b, shape: easyShapes[Math.floor(Math.random() * easyShapes.length)] }
          );
        }

        // Bomb Rush: a new bomb every 4 moves (at most 2 on the board); countdowns shrink as the run goes on
        if (bombRush && !bombRushOver && newBlocksPlaced % 4 === 0) {
          const bombsOnBoard = clearedGrid.flat().filter((c) => c !== null && c.startsWith('sp:bomb:')).length;
          if (bombsOnBoard < 2) {
            const moves = Math.max(5, 10 - Math.floor(newBlocksPlaced / 30));
            const spawned = spawnSpecialCell(clearedGrid, bombCell(moves));
            if (spawned) {
              clearedGrid = spawned;
              if (events.length === 0) {
                addEvent({ icon: '💣', title: 'Bomb incoming!', text: `Clear its line within ${moves} moves`, log: null, kind: 'bombRush' });
              }
            }
          }
        }

        // Rising Tide mode: a new row pushes in from the bottom (every third from the top).
        // Blocks pushed off the edge = overflow = the run ends. Tides come faster over the run.
        let movesUntilTide = state.movesUntilTide;
        let tideCount = state.tideCount;
        let tideOverflow = false;
        const tideOn = state.tideEnabled && state.gameMode === 'tide' && !state.journeyLevel && !state.isDailyChallenge && state.activePuzzleId === null;
        if (tideOn) {
          movesUntilTide -= 1;
          if (movesUntilTide <= 0) {
            const direction = tideDirection(tideCount);
            const tide = applyTide(clearedGrid, direction);
            if (tide.overflow) {
              tideOverflow = true;
              addEvent({ icon: '🌊', title: 'Overflow!', text: direction === 'up' ? 'Blocks were pushed off the top' : 'Blocks were pushed off the bottom', log: 'surge_reached', kind: 'tideOverflow', fx: 'tide' });
            } else {
              clearedGrid = tide.grid;
              tideCount += 1;
              addEvent(direction === 'up'
                ? { icon: '⬆️', title: 'Rising Tide!', text: 'A new row pushed up from below', log: 'surge_reached', kind: 'tide', fx: 'tide' }
                : { icon: '⬇️', title: 'Sky Fall!', text: 'A new row dropped in from above', log: 'surge_reached', kind: 'tide', fx: 'tide' });
            }
            movesUntilTide = tideInterval(state.tideEvery, tideCount);
          }
        }

        // If no blocks left, deal a smart playable set (except in Puzzles mode, where pieces are fixed)
        const hardMix = surgesOn && newScore >= HARD_MIX_FROM_SCORE && state.difficulty !== 'hard' ? 0.25 : 0;
        let finalAvailableBlocks =
          state.activePuzzleId === null && newAvailableBlocks.length === 0
            ? dealPlayableBlocks(clearedGrid, state.difficulty, 3, hardMix)
            : newAvailableBlocks;
        // Each power piece takes a tray slot that doesn't already hold one
        for (const power of pendingPowers) {
          const free = finalAvailableBlocks.map((b, i) => (b.power ? -1 : i)).filter((i) => i >= 0);
          if (free.length === 0) break;
          finalAvailableBlocks[free[Math.floor(Math.random() * free.length)]] = makePowerPiece(power);
        }

        // Zen: never stuck. Clear the two fullest rows and deal fresh pieces
        const zen = state.gameMode === 'zen' && !state.journeyLevel && !state.isDailyChallenge;
        if (zen && isTrueDeadlock(clearedGrid, finalAvailableBlocks)) {
          clearedGrid = relieveBoard(clearedGrid);
          finalAvailableBlocks = dealPlayableBlocks(clearedGrid, state.difficulty, 3);
          addEvent({ icon: '🍃', title: 'Breathe', text: 'Two rows cleared to keep you going', log: null, kind: 'zen' });
        }

        // Check for game over (only count Undo if in Journey mode where Undo is available).
        // Deadlock on normal/tide/sudoku leaves isGameOver=false so GameScreen can run the direct rewarded-ad rescue
        // (and calls triggerGameOver() if ads are unavailable or skipped).
        const noMoves = isGameOver(clearedGrid, finalAvailableBlocks);
        const trueDeadlock = noMoves && isTrueDeadlock(clearedGrid, finalAvailableBlocks);
        const gameOver = !zen && (bombRushOver || tideOverflow);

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

        // Check Journey Mode & Puzzle Mode Victory / Move Limit
        let stageCleared = state.isStageCleared;
        if (state.journeyLevel && !stageCleared) {
          const jl = state.journeyLevel;
          if (jl.targetScore && newScore >= jl.targetScore) stageCleared = true;
          if (jl.targetLines && newTotalLinesCleared >= jl.targetLines) stageCleared = true;
          if (jl.targetBlocks && newBlocksPlaced >= jl.targetBlocks) stageCleared = true;
          if (jl.targetGems && newGemsCollected >= jl.targetGems) stageCleared = true;
        }
        const isPuzzleCleared =
          state.activePuzzleId !== null && clearedGrid.every((rowArr) => rowArr.every((c) => c === null));
        if (isPuzzleCleared) {
          stageCleared = true;
        }
        const puzzleFailed =
          state.activePuzzleId !== null && !stageCleared && finalAvailableBlocks.length === 0;
        const nextMovesRemaining =
          state.journeyLevel && state.movesRemaining !== null
            ? Math.max(0, state.movesRemaining - 1)
            : state.movesRemaining;
        const outOfMoves = Boolean(state.journeyLevel && !stageCleared && nextMovesRemaining === 0);

        set({
          grid: clearedGrid,
          score: newScore,
          highScore: newHighScore,
          availableBlocks: finalAvailableBlocks,
          isGameOver: !stageCleared && (gameOver || outOfMoves || puzzleFailed),
          isStageCleared: stageCleared,
          gemsCollected: newGemsCollected,
          movesRemaining: nextMovesRemaining,
          lastClearedLines: clearedLines,
          lastClearEvent: clearSnapshot,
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
          surgeEvent: events.length > 0 ? events[events.length - 1] : state.surgeEvent,
          surgeEvents: events.length > 0 ? events : state.surgeEvents,
          bombsDefused: state.bombsDefused + defused,
          feverMoves,
          movesSinceClear,
          lastRescueAt,
          movesUntilTide,
          tideCount,
          tideBest: state.gameMode === 'tide' ? Math.max(state.tideBest, newScore) : state.tideBest,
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
      toggleMusic: () => set((state) => ({ musicEnabled: !state.musicEnabled })),
      setMusicVolume: (vol) => set({ musicVolume: Math.max(0, Math.min(1, vol)) }),
      toggleHaptic: () => set((state) => ({ hapticEnabled: !state.hapticEnabled })),
      
      resetGame: () => {
        const state = get();
        if (state.activePuzzleId !== null) {
          const puzzle = PUZZLE_LEVELS.find((p) => p.id === state.activePuzzleId);
          if (puzzle) {
            get().startPuzzle(puzzle);
            return;
          }
        }
        const savedJourney = state.journeyLevel;
        set({
          grid: createEmptyGrid(state.gridSize),
          score: 0,
          availableBlocks: getRandomBlocks(3, state.difficulty),
          isGameOver: false,
          refreshCharges: 0,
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
          surgeEvents: [],
          feverMoves: 0,
          movesSinceClear: 0,
          lastRescueAt: -99,
          movesUntilTide: get().tideEvery,
          tideCount: 0,
        });
        if (savedJourney) {
          get().setJourneyLevel(savedJourney);
        }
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

      setJourneyLevel: (level) => {
        if (!level) {
          set({ journeyLevel: null, gemsCollected: 0, movesRemaining: null });
          return;
        }
        const nextGrid = createEmptyGrid(level.gridSize);
        if (level.obstacles) {
          for (const obs of level.obstacles) {
            if (obs.row >= 0 && obs.row < level.gridSize && obs.col >= 0 && obs.col < level.gridSize) {
              nextGrid[obs.row][obs.col] = obs.kind;
            }
          }
        }
        set({
          journeyLevel: level,
          activePuzzleId: null,
          grid: nextGrid,
          gemsCollected: 0,
          movesRemaining: level.maxMoves ?? null,
        });
      },
      startPuzzle: (puzzle) => {
        set({
          grid: puzzle.grid.map((r) => [...r]),
          gridSize: puzzle.grid.length,
          difficulty: 'easy',
          score: 0,
          availableBlocks: puzzle.pieces.map((p, idx) => ({
            id: `puzzle-${puzzle.id}-${idx}-${Date.now()}`,
            shape: p.shape.map((r) => [...r]),
            color: p.color,
          })),
          isGameOver: false,
          isStageCleared: false,
          lastClearedLines: 0,
          lastClearEvent: null,
          refreshCharges: 0,
          noMovesLeft: false,
          combo: 0,
          maxCombo: 0,
          encouragementMessage: null,
          lastInvalidAction: null,
          history: [],
          undoCharges: 0,
          usedRefresh: false,
          blocksPlaced: 0,
          totalLinesCleared: 0,
          boardClears: 0,
          isDailyChallenge: false,
          dailyChallengeId: null,
          timeLeft: null,
          journeyLevel: null,
          activePuzzleId: puzzle.id,
          gemsCollected: 0,
          movesRemaining: null,
          hasUsedAdContinue: false,
          gameMode: 'classic',
          surgeEvent: null,
          surgeEvents: [],
        });
      },

      grantStarterPower: (power, cost) => {
        const state = get();
        if (state.isGameOver || state.activePuzzleId !== null || state.availableBlocks.length === 0) return false;
        const player = usePlayerStore.getState();
        if (player.stars < cost) return false;
        const slot = state.availableBlocks.findIndex((b) => !b.power);
        if (slot === -1) return false;
        usePlayerStore.setState({ stars: player.stars - cost });
        const nextBlocks = [...state.availableBlocks];
        nextBlocks[slot] = makePowerPiece(power);
        set({ availableBlocks: nextBlocks });
        return true;
      },
      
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
          usePlayerStore.getState().recordEventLines(clearedLines);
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

      triggerGameOver: () => {
        const state = get();
        if (state.isGameOver) return;
        const record: ScoreRecord = {
          score: state.score,
          gridSize: state.gridSize,
          difficulty: state.difficulty,
          date: new Date().toLocaleDateString(),
        };
        const newLeaderboard = [...state.leaderboard, record]
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);
        set({
          isGameOver: true,
          leaderboard: newLeaderboard,
        });
      },

      grantFreeRefreshTray: () => {
        const state = get();
        if (state.isGameOver) return;
        let workingGrid = state.grid;
        const buildAdTray = () => {
          const normals = getRandomBlocks(2, state.difficulty);
          const actionPool: PowerKind[] = ['bomb', 'rainbow', 'wave', 'lava', 'vortex', 'nova'];
          const actionKind: PowerKind = actionPool[Math.floor(Math.random() * actionPool.length)];
          const actionPiece = makePowerPiece(actionKind);
          const slot = Math.floor(Math.random() * 3);
          const tray = [...normals];
          tray.splice(slot, 0, actionPiece);
          return tray;
        };
        let newBlocks = buildAdTray();
        for (let attempt = 0; attempt < 8; attempt++) {
          if (!isGameOver(workingGrid, newBlocks)) break;
          newBlocks = buildAdTray();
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
      version: 2,
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return persistedState as GameState;
        }
        const s = persistedState as Record<string, unknown>;
        const gridSize = typeof s.gridSize === 'number' && s.gridSize >= 8 && s.gridSize <= 12 ? s.gridSize : 8;
        const validGrid =
          Array.isArray(s.grid) &&
          s.grid.length === gridSize &&
          s.grid.every((row) => Array.isArray(row) && row.length === gridSize);
        const validBlocks = Array.isArray(s.availableBlocks);
        return {
          ...s,
          gridSize,
          grid: validGrid ? s.grid : createEmptyGrid(gridSize),
          availableBlocks: validBlocks ? s.availableBlocks : [],
          movesUntilTide: typeof s.movesUntilTide === 'number' ? s.movesUntilTide : 12,
          tideCount: typeof s.tideCount === 'number' ? s.tideCount : 0,
          tideBest: typeof s.tideBest === 'number' ? s.tideBest : 0,
          nextSurgeAt: typeof s.nextSurgeAt === 'number' ? s.nextSurgeAt : 500,
          surgeCount: typeof s.surgeCount === 'number' ? s.surgeCount : 0,
          bombsDefused: typeof s.bombsDefused === 'number' ? s.bombsDefused : 0,
          feverMoves: typeof s.feverMoves === 'number' ? s.feverMoves : 0,
          movesSinceClear: typeof s.movesSinceClear === 'number' ? s.movesSinceClear : 0,
          lastRescueAt: typeof s.lastRescueAt === 'number' ? s.lastRescueAt : 0,
          gemsCollected: typeof s.gemsCollected === 'number' ? s.gemsCollected : 0,
          movesRemaining: typeof s.movesRemaining === 'number' ? s.movesRemaining : null,
        } as unknown as GameState;
      },
      partialize: (state) => ({ 
        highScore: state.highScore, 
        soundEnabled: state.soundEnabled,
        soundVolume: state.soundVolume,
        musicEnabled: state.musicEnabled,
        musicVolume: state.musicVolume,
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
        gemsCollected: state.gemsCollected,
        movesRemaining: state.movesRemaining,
        gameMode: state.gameMode,
        bombsDefused: state.bombsDefused,
        feverMoves: state.feverMoves,
        movesSinceClear: state.movesSinceClear,
        lastRescueAt: state.lastRescueAt,
        movesUntilTide: state.movesUntilTide,
        tideCount: state.tideCount,
        tideBest: state.tideBest,
        nextSurgeAt: state.nextSurgeAt,
        surgeCount: state.surgeCount,
      }),
      storage: createJSONStorage(() => debouncedLocalStorage),
    }
  )
);

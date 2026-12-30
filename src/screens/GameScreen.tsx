/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore, xpForScore } from '../store/usePlayerStore';
import { Grid } from '../components/Grid';
import { DraggableBlock } from '../components/DraggableBlock';
import { AchievementToast } from '../components/AchievementToast';
import { LineClearBurst, ComboFlash, BoardClearFlash, PlaceRipple, FloatingXP, FloatingScoreText, MicroShatterFx, NewRecordBanner, HammerSmash } from '../components/ParticleEffect';
import { playEffectAudio, prefersReducedMotion, triggerEffectHaptic } from '../lib/effectsRegistry';
import { useThemeStore } from '../store/useThemeStore';
import { canPlaceBlock, isTrueDeadlock } from '../game/gridLogic';
import { useBackHandler } from '../lib/backHandlers';
import { SURGE_INFO, SURGE_SEQUENCE } from '../game/surges';
import { BlastFx, BeamFx, WaveFx, LavaFx, VortexFx, NovaFx, EnergySweepFx, RowColSweepFx } from '../components/BoardFx';
import { CanvasVfxLayer } from '../components/CanvasVfxLayer';
import { animationDirector } from '../lib/animationDirector';
import { ArtName, GameArt } from '../lib/gameArt';
import { PUZZLE_LEVELS } from '../lib/puzzles';
import { CAMPAIGN_LEVELS } from '../lib/campaignLevels';

/** Banner art slot for each surprise kind (falls back to the emoji icon) */
const SURGE_ART: Record<string, ArtName> = {
  gold: 'surge_gold', bombPiece: 'surge_bombPiece', tickingBomb: 'surge_tickingBomb', rainbow: 'surge_rainbow',
  fever: 'surge_fever', chest: 'surge_chest', mystery: 'surge_mystery', combo3: 'surge_combo', combo5: 'surge_combo',
  double: 'surge_combo', triple: 'surge_combo', lucky: 'surge_lucky', rescue: 'surge_rescue', perfect: 'surge_perfect',
  tide: 'surge_tide', bombRush: 'surge_tickingBomb',
};
import { StarShop } from '../components/StarShop';
import { RewardedAdModal } from '../components/RewardedAdModal';
import { AztlanBackdrop, TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { MagicSunburstRays, StarCoinVector } from '../components/GameVectors';
import { SuccessModalHeader } from '../components/SuccessModalStyles';
import { ComboWordArtBanner } from '../assets/GameVfxPack';
import { IconBolt3D, IconHintBulb3D, IconHome3D, IconPause3D, IconRestart3D, IconSound3D, IconUndo3D } from '../assets/GameIconsPack';
import { Star, Home, RefreshCw, RotateCcw, Play } from 'lucide-react';
import { safeConfetti as confetti } from '../lib/safeConfetti';
import { BlockTemplate } from '../game/blockShapes';
import {
  AdsStateSnapshot,
  getAdsState,
  getRemoteSwitches,
  logProductEvent,
  notifyLevelCompleted,
  onAdsStateUpdated,
  preloadInterstitial,
  requestConsentInfo,
  requestNotificationPermissionAfterAction,
  showGameOverInterstitial,
  showRewardedAd,
} from '../lib/appServices';

// Local utility for tailwind class merging
function cn(...classes: any[]) {
  return classes.filter(Boolean).filter(c => typeof c === 'string').join(' ');
}

/* ── Space Starfield Background — pure CSS, zero JS runtime cost ── */
const STARS = Array.from({ length: 35 }, (_, i) => ({
  id: i,
  x: ((i * 37 + 13) % 100),          // deterministic spread
  startY: ((i * 53 + 7) % 95),        // start position 0–95%
  size: (i % 3 === 0) ? 2 : (i % 3 === 1) ? 1.5 : 1,
  duration: 10 + (i % 8) * 2.5,       // 10–27.5s
  delay: -((i * 3.7) % 20),           // pre-offset so stars are already visible
  opacity: 0.15 + (i % 5) * 0.08,    // 0.15–0.47
  twinkle: i % 4 === 0,               // every 4th star twinkles
}));

const SHOOTING_STARS = Array.from({ length: 4 }, (_, i) => ({
  id: i,
  x: 15 + i * 22,
  y: 5 + i * 8,
  delay: i * 7 + 2,
  duration: 3 + i * 1.5,
}));

const StarField: React.FC = React.memo(() => (
  <div
    aria-hidden="true"
    className="absolute inset-0 overflow-hidden pointer-events-none"
    style={{ zIndex: 0, contain: 'strict' }}
  >
    {/* Drifting stars */}
    {STARS.map(star => (
      <div
        key={star.id}
        className="absolute rounded-full bg-white"
        style={{
          left: `${star.x}%`,
          top: `${star.startY}%`,
          width: `${star.size}px`,
          height: `${star.size}px`,
          willChange: 'transform, opacity',
          animation: star.twinkle
            ? `star-twinkle ${star.duration * 0.6}s ${star.delay}s ease-in-out infinite`
            : `star-fall ${star.duration}s ${star.delay}s linear infinite`,
          opacity: star.opacity,
          boxShadow: star.size >= 2 ? `0 0 ${star.size * 2}px rgba(147,197,253,0.6)` : 'none',
        }}
      />
    ))}

    {/* Shooting stars */}
    {SHOOTING_STARS.map(s => (
      <div
        key={s.id}
        className="absolute rounded-full"
        style={{
          left: `${s.x}%`,
          top: `${s.y}%`,
          width: '60px',
          height: '1.5px',
          background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(147,197,253,0.8) 50%, rgba(255,255,255,0.95) 100%)',
          willChange: 'transform, opacity',
          animation: `shooting-star ${s.duration}s ${s.delay}s ease-in infinite`,
        }}
      />
    ))}
  </div>
));
StarField.displayName = 'StarField';



interface GameScreenProps {
  onHome: () => void;
}

/** Find the best-scoring empty cell to hint at (top-left of best placement) */
function computeHint(
  grid: (string | null)[][],
  blocks: BlockTemplate[]
): { row: number; col: number } | null {
  const size = grid.length;
  let best: { row: number; col: number } | null = null;
  let bestFit = -1;

  for (const block of blocks) {
    for (let r = 0; r <= size - block.shape.length; r++) {
      for (let c = 0; c <= size - block.shape[0].length; c++) {
        if (canPlaceBlock(grid, block.shape, r, c)) {
          // Score by how many cells are filled adjacent (prefer filling gaps)
          const cells = block.shape.flat().filter(v => v === 1).length;
          if (cells > bestFit) {
            bestFit = cells;
            best = { row: r, col: c };
          }
        }
      }
    }
  }
  return best;
}

export const GameScreen: React.FC<GameScreenProps> = ({ onHome }) => {
  const {
    grid,
    gridSize,
    availableBlocks,
    placeBlock,
    resetGame,
    isGameOver,
    soundEnabled,
    hapticEnabled,
    lastClearedLines,
    lastClearEvent,
    refreshBlocks,
    refreshCharges,
    noMovesLeft,
    combo,
    boardClears,
    encouragementMessage,
    setInvalidAction,
    undoMove,
    undoCharges,
    newAchievements,
    clearNewAchievements,
    score,
    difficulty,
    maxCombo,
    toggleSound,
    timeLeft,
    decrementTime,
    isDailyChallenge,
    isStageCleared,
    journeyLevel,
    soundVolume,
    highScore,
    totalLinesCleared,
    blocksPlaced,
    grantFreeRefreshTray,
    triggerGameOver,
    recordCurrentRun,
    rotateTrayBlock,
    gameMode,
    surgesEnabled,
    surgeStep,
    nextSurgeAt,
    surgeCount,
    surgeEvent,
    setSurgeConfig,
  } = useGameStore();

  // Temple Surges: spacing, bomb countdown and on/off come from Remote Config
  useEffect(() => {
    void getRemoteSwitches().then((sw) =>
      setSurgeConfig({
        enabled: sw.surges_enabled, step: sw.surges_step, bombMoves: sw.surges_bomb_moves,
        tideEnabled: sw.tide_enabled, tideEvery: sw.tide_every_moves,
      })
    );
  }, [setSurgeConfig]);

  const surgesActive = surgesEnabled && !journeyLevel && !isDailyChallenge && gameMode !== 'zen' && gameMode !== 'bomb';
  const bombsDefused = useGameStore((s) => s.bombsDefused);
  const nextSurge = SURGE_INFO[SURGE_SEQUENCE[surgeCount % SURGE_SEQUENCE.length]];
  // Rising Tide mode countdown
  const tideEnabled = useGameStore((s) => s.tideEnabled);
  const movesUntilTide = useGameStore((s) => s.movesUntilTide);
  const tideCount = useGameStore((s) => s.tideCount);
  // Only the Rising Tide mode has tides; every other mode is unchanged
  const tideActive = tideEnabled && gameMode === 'tide' && !journeyLevel && !isDailyChallenge;
  const nextTideDown = (tideCount + 1) % 3 === 0;
  // The row the next tide pushes toward: blocks there would overflow and end the run
  const edgeRow = nextTideDown ? grid[grid.length - 1] : grid[0];
  const edgeInDanger = tideActive && Boolean(edgeRow?.some((c) => c !== null));
  const [tideAnim, setTideAnim] = useState<'up' | 'down' | null>(null);
  const playTideFx = (direction: 'up' | 'down') => {
    setTideAnim(direction);
    setTimeout(() => setTideAnim(null), 380);
    vibrate([30, 30, 60]);
    playSynthTone(direction === 'up' ? 160 : 420, direction === 'up' ? 420 : 140, 0.32, 'triangle', soundVolume * 0.8);
  };

  const surgeProgressPct = Math.max(0, Math.min(100, Math.round(((score - (nextSurgeAt - surgeStep)) / surgeStep) * 100)));

  // Banners for surprises, one after another when a move triggers several (and analytics for each)
  const surgeEvents = useGameStore((s) => s.surgeEvents);
  const feverMoves = useGameStore((s) => s.feverMoves);
  const [surgeBanner, setSurgeBanner] = useState<typeof surgeEvent>(null);

  // Explosions, rainbow beams, waves, lava, vortex, nova and energy sweeps on the board
  type BoardFxType = 'blast' | 'beam' | 'wave' | 'lava' | 'vortex' | 'nova' | 'sweep';
  type BoardFxItem = { id: number; type: BoardFxType; x: number; y: number; cell: number; rect: { left: number; top: number; width: number; height: number } };
  const [boardFx, setBoardFx] = useState<BoardFxItem[]>([]);
  const [rowColSweeps, setRowColSweeps] = useState<{ id: number; rect: { left: number; top: number; width: number; height: number }; size: number; rows: number[]; cols: number[] }[]>([]);
  const playBoardFx = (type: BoardFxType, row: number, col: number) => {
    const el = gridRef.current;
    if (!el) return;
    const board = (el.querySelector(".gs-grid") as HTMLElement | null) ?? el;
    const r = board.getBoundingClientRect();
    const size = grid.length;
    // Measure the real cell on screen (border, padding and gaps included)
    const cellEl = board.children[row * size + col] as HTMLElement | undefined;
    const c = cellEl?.getBoundingClientRect();
    const cell = c ? c.width : r.width / size;
    const x = c ? c.left + c.width / 2 : r.left + (col + 0.5) * cell;
    const y = c ? c.top + c.height / 2 : r.top + (row + 0.5) * cell;
    const id = Date.now() + Math.random();
    setBoardFx((list) => [...list, { id, type, x, y, cell, rect: { left: r.left, top: r.top, width: r.width, height: r.height } }]);
    setTimeout(() => setBoardFx((list) => list.filter((f) => f.id !== id)), 1000);
    if (type === 'blast' || type === 'lava' || type === 'nova') {
      setBoardShake(true);
      setTimeout(() => setBoardShake(false), 320);
      vibrate([60, 30, 140]);
      playSynthTone(type === 'nova' ? 220 : 150, 38, 0.42, 'sawtooth', soundVolume);
      playSynthTone(90, 30, 0.45, 'square', soundVolume * 0.6);
    } else if (type === 'wave') {
      vibrate([35, 25, 65]);
      playSynthTone(240, 620, 0.38, 'sine', soundVolume * 0.85);
    } else if (type === 'vortex') {
      vibrate([30, 20, 50]);
      playSynthTone(360, 980, 0.35, 'triangle', soundVolume * 0.85);
    } else {
      vibrate(40);
      playSynthTone(520, 1250, 0.3, 'sine', soundVolume * 0.8);
    }
  };
  const [bannerQueue, setBannerQueue] = useState<NonNullable<typeof surgeEvent>[]>([]);
  const seenSurgeIds = useRef<Set<number>>(new Set(surgeEvents.map((e) => e.id)));
  useEffect(() => {
    const fresh = surgeEvents.filter((e) => !seenSurgeIds.current.has(e.id));
    if (fresh.length === 0) return;
    fresh.forEach((e) => {
      seenSurgeIds.current.add(e.id);
      if (e.log) void logProductEvent(e.log, { kind: e.kind, score });
      if (e.fx === 'tide') playTideFx(e.icon === '⬇️' ? 'down' : 'up');
      else if (e.fx && e.at) playBoardFx(e.fx, e.at.row, e.at.col);
    });
    const banners = fresh.filter((e) => !e.silent);
    if (banners.length > 0) setBannerQueue((q) => [...q, ...banners].slice(-4));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surgeEvents]);
  useEffect(() => {
    if (surgeBanner || bannerQueue.length === 0) return;
    setSurgeBanner(bannerQueue[0]);
    setBannerQueue((q) => q.slice(1));
  }, [surgeBanner, bannerQueue]);
  useEffect(() => {
    if (!surgeBanner) return;
    const t = setTimeout(() => setSurgeBanner(null), bannerQueue.length > 0 ? 1600 : 2600);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surgeBanner]);

  const { currentTheme } = useThemeStore();
  const { addXP, addStats, syncRank, advanceQuest, syncQuests, unlockLevel, stars, addStars, consumeItem, inventory } = usePlayerStore();

  const [isHammerActive, setIsHammerActive] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hammerSmashData, setHammerSmashData] = useState({ active: false, x: 0, y: 0 });

  useEffect(() => {
    syncQuests();
  }, [syncQuests]);

  const [rippleData, setRippleData] = useState({ show: false, x: 0, y: 0, color: '' });
  const [newRankCelebration, setNewRankCelebration] = useState<string | null>(null);
  // Floating XP chips — [{id, amount, x, y}]
  const [xpFloats, setXpFloats] = useState<{ id: number; amount: number; x: number; y: number }[]>([]);

  const [cellSize, setCellSize] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  // Local block state to support rotation
  // Rotation lives in the store, so a rotated piece stays rotated after another piece is placed
  const localBlocks = availableBlocks;

  // Hint system — show after 18s of no moves
  const [hintCell, setHintCell] = useState<{ row: number; col: number } | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showHintButton, setShowHintButton] = useState(false);
  const [adsState, setAdsState] = useState<AdsStateSnapshot | null>(null);
  const [isLoadingHintAd, setIsLoadingHintAd] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);
  const [showRewardedModal, setShowRewardedModal] = useState(false);
  const [rewardedPromptDismissed, setRewardedPromptDismissed] = useState(false);
  const lastMoveTime = useRef(Date.now());

  // Preload interstitial & rewarded state as soon as gameplay begins so stuck ads fire immediately
  useEffect(() => {
    void preloadInterstitial();
    void getAdsState().then(setAdsState);
    let unsub: (() => void) | undefined;
    void onAdsStateUpdated(setAdsState).then((fn) => {
      unsub = fn;
    });
    return () => {
      unsub?.();
    };
  }, []);

  const resetIdleTimer = useCallback(() => {
    lastMoveTime.current = Date.now();
    setHintCell(null);
    setShowHintButton(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      setShowHintButton(true);
    }, 18000);
  }, []);

  useEffect(() => {
    resetIdleTimer();
    return () => { if (idleTimer.current) clearTimeout(idleTimer.current); };
  }, [availableBlocks, resetIdleTimer]);

  const handleShowHint = useCallback(() => {
    const hint = computeHint(grid, localBlocks);
    setHintCell(hint);
    setShowHintButton(false);
    // Auto-hide hint after 5s
    setTimeout(() => setHintCell(null), 5000);
  }, [grid, localBlocks]);

  // Deadlock rescue: trigger a rewarded ad directly when truly out of moves
  const isOutOfMoves = noMovesLeft && !isGameOver && isTrueDeadlock(grid, availableBlocks);
  const deadlockAdFiredRef = useRef(false);

  const handleRewardedHint = useCallback(async (endRunOnSkip = false) => {
    if (isLoadingHintAd) return;
    setIsLoadingHintAd(true);
    try {
      const { rewarded } = await showRewardedAd('extra_hint');
      if (rewarded) {
        setShowRewardedModal(false);
        setRewardedPromptDismissed(false);
        deadlockAdFiredRef.current = false;
        grantFreeRefreshTray();
      } else if (endRunOnSkip) {
        // Priority: show ad FIRST before the Game Over modal appears
        await showGameOverInterstitial();
        triggerGameOver();
      }
    } finally {
      setIsLoadingHintAd(false);
    }
  }, [isLoadingHintAd, grantFreeRefreshTray, triggerGameOver]);

  const handleRestartWithAd = useCallback(async () => {
    if (isRestarting) return;
    setIsRestarting(true);
    try {
      await showGameOverInterstitial();
    } finally {
      setIsRestarting(false);
      resetGame();
    }
  }, [isRestarting, resetGame]);

  useEffect(() => {
    if (isOutOfMoves && adsState) {
      const hasJourneyUndo = Boolean(journeyLevel) && undoCharges > 0;
      if (adsState.canShowRewarded && !deadlockAdFiredRef.current) {
        deadlockAdFiredRef.current = true;
        void handleRewardedHint(true);
      } else if (!adsState.canShowRewarded && refreshCharges <= 0 && !hasJourneyUndo && !deadlockAdFiredRef.current) {
        deadlockAdFiredRef.current = true;
        // No rewarded ad available: show interstitial FIRST, then open Game Over modal
        void showGameOverInterstitial().finally(() => {
          triggerGameOver();
        });
      }
    } else if (!noMovesLeft) {
      deadlockAdFiredRef.current = false;
      setShowRewardedModal(false);
      setRewardedPromptDismissed(false);
    }
  }, [isOutOfMoves, noMovesLeft, adsState, journeyLevel, undoCharges, refreshCharges, handleRewardedHint, triggerGameOver]);

  // Particle effects state
  const [burstActive, setBurstActive] = useState(false);
  const [burstOrigin, setBurstOrigin] = useState({ x: 0, y: 0 });
  const [shatterActive, setShatterActive] = useState(false);
  const [boardClearActive, setBoardClearActive] = useState(false);
  const [boardShake, setBoardShake] = useState(false);
  const [landingPulse, setLandingPulse] = useState(false);
  const [scoreFloats, setScoreFloats] = useState<{ id: number; points: number; x: number; y: number }[]>([]);
  const [showNewRecord, setShowNewRecord] = useState(false);
  const [showComboBanner, setShowComboBanner] = useState(false);

  const initialHighScoreRef = useRef(highScore);
  const newRecordShownRef = useRef(false);
  useEffect(() => {
    if (score === 0) {
      initialHighScoreRef.current = highScore;
      newRecordShownRef.current = false;
      return;
    }
    if (initialHighScoreRef.current > 0 && score > initialHighScoreRef.current && !newRecordShownRef.current) {
      newRecordShownRef.current = true;
      setShowNewRecord(true);
      playEffectAudio('new_record', soundEnabled, soundVolume, combo);
      triggerEffectHaptic([80, 40, 120], hapticEnabled);
      setTimeout(() => setShowNewRecord(false), 1400);
    }
  }, [score, highScore, soundEnabled, soundVolume, combo, hapticEnabled]);

  useEffect(() => {
    if (isGameOver) {
      animationDirector.playGameOver(soundEnabled, soundVolume, hapticEnabled);
    }
  }, [isGameOver, soundEnabled, soundVolume, hapticEnabled]);

  useEffect(() => {
    return () => animationDirector.cancelAll();
  }, []);

  useEffect(() => {
    if (combo > 1) {
      setShowComboBanner(true);
      const timer = setTimeout(() => setShowComboBanner(false), 2500);
      return () => clearTimeout(timer);
    } else {
      setShowComboBanner(false);
    }
  }, [combo]);

  // Log Journey level completion once per stage clear
  const loggedStageClearRef = useRef(false);
  useEffect(() => {
    if (isStageCleared && journeyLevel && !loggedStageClearRef.current) {
      loggedStageClearRef.current = true;
      void logProductEvent('level_completed', {
        level: journeyLevel.id,
        mode: 'journey',
      });
      const isHigh = score > 0 && score >= highScore;
      if (isHigh) {
        void logProductEvent('high_score', {
          score,
          mode: 'journey',
        });
      }
      // Ask for Play In-App Review only after a completed level that is also a new high score
      void notifyLevelCompleted(isHigh);
      // Ask for notification permission after first main action (never on first launch)
      void requestNotificationPermissionAfterAction();
    } else if (!isStageCleared) {
      loggedStageClearRef.current = false;
    }
  }, [isStageCleared, journeyLevel, score, highScore]);

  // Spawn floating XP on line clear
  useEffect(() => {
    if (lastClearedLines > 0 && gridRef.current) {
      const rect = gridRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const xpAmount = lastClearedLines * 15;
      const id = Date.now();
      setXpFloats(prev => [...prev, { id, amount: xpAmount, x: cx, y: cy }]);
    }
  }, [lastClearedLines]);

  // Master Clock for Time Attack
  useEffect(() => {
    if (isDailyChallenge && !isGameOver && !isPaused && timeLeft !== null && timeLeft > 0) {
      const clock = setInterval(() => {
        decrementTime();
      }, 1000);
      return () => clearInterval(clock);
    }
  }, [isDailyChallenge, isGameOver, isPaused, timeLeft, decrementTime]);

  // Leaving the app (home button, call, notification) pauses the run
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && !isGameOver) setIsPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isGameOver]);

  // Android Back: open the pause menu, or close it when it is open
  useBackHandler(!isGameOver, () => setIsPaused((p) => !p));

  // Classic and custom runs stay on the board for Continue; Adventure and Daily runs end on leave
  const leaveToHome = () => {
    if (journeyLevel || isDailyChallenge) recordCurrentRun();
    onHome();
  };

  useEffect(() => {
    const updateSize = () => {
      if (gridRef.current) {
        setCellSize(gridRef.current.offsetWidth / gridSize);
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (gridRef.current) observer.observe(gridRef.current);
    window.addEventListener('resize', updateSize);
    return () => { observer.disconnect(); window.removeEventListener('resize', updateSize); };
  }, [gridSize]);

  // Offline Web Audio API synth SFX — zero external CDN requests or ORB errors
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playSynthTone = useCallback((freq: number, endFreq: number, duration: number, type: OscillatorType, vol: number) => {
    if (!soundEnabled) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      gain.gain.setValueAtTime(Math.max(0.001, Math.min(0.35, vol * 0.25)), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore audio errors on restricted devices
    }
  }, [soundEnabled]);

  const playPickup = useCallback(() => playEffectAudio('pickup', soundEnabled, soundVolume), [soundEnabled, soundVolume]);
  const playPlace = useCallback(() => {
    playEffectAudio('place', soundEnabled, soundVolume);
    playEffectAudio('snap', soundEnabled, soundVolume);
  }, [soundEnabled, soundVolume]);
  const playClear = useCallback(() => {
    playEffectAudio(lastClearedLines >= 2 ? 'line_multi' : 'line_single', soundEnabled, soundVolume, combo);
    if (combo > 1) {
      playEffectAudio('combo', soundEnabled, soundVolume, combo);
    }
  }, [soundEnabled, soundVolume, combo, lastClearedLines]);
  const playRefresh = useCallback(() => playEffectAudio('refresh', soundEnabled, soundVolume), [soundEnabled, soundVolume]);
  const playError = useCallback(() => playEffectAudio('invalid', soundEnabled, soundVolume), [soundEnabled, soundVolume]);



  const vibrate = useCallback((pattern: number | number[]) => {
    if (hapticEnabled && 'vibrate' in navigator) navigator.vibrate(pattern);
  }, [hapticEnabled]);

  const hapticPatterns = {
    1: [40],
    2: [40, 40, 40],
    3: [60, 40, 60, 40, 60],
    4: [80, 40, 80, 40, 150],
    board: [150, 50, 150, 50, 300]
  };

  // Line clear effects coordinated by GameAnimationDirector (per-row/col sweep + pooled canvas shatter/dissolve)
  const seenClearIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!lastClearEvent || seenClearIdRef.current === lastClearEvent.id) return;
    seenClearIdRef.current = lastClearEvent.id;
    advanceQuest('lines', lastClearEvent.lines);

    animationDirector.playLineCompleted(
      lastClearEvent,
      gridRef.current,
      soundEnabled,
      soundVolume,
      hapticEnabled,
      (rows, cols) => {
        const el = gridRef.current;
        if (!el) return;
        const board = (el.querySelector('.gs-grid') as HTMLElement | null) ?? el;
        const rect = board.getBoundingClientRect();
        if (rows.length > 0 || cols.length > 0) {
          const id = Date.now() + Math.random();
          setRowColSweeps((prev) => [...prev, { id, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, size: gridSize, rows, cols }]);
          setTimeout(() => setRowColSweeps((prev) => prev.filter((s) => s.id !== id)), 450);
        } else {
          playBoardFx('sweep', Math.floor(gridSize / 2), Math.floor(gridSize / 2));
        }
        setScoreFloats((prev) => [
          ...prev.slice(-2),
          { id: Date.now() + Math.random(), points: lastClearEvent.points, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 - 18 },
        ]);
      },
      () => {
        setBoardShake(true);
        setTimeout(() => setBoardShake(false), 260);
      }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastClearEvent]);

  // Board clear flash
  const prevBoardClears = useRef(0);
  useEffect(() => {
    if (boardClears > prevBoardClears.current) {
      setBoardClearActive(true);
      prevBoardClears.current = boardClears;
      setTimeout(() => setBoardClearActive(false), 900);
      vibrate(hapticPatterns.board);

      confetti({
        particleCount: 45,
        spread: 120,
        startVelocity: 32,
        origin: { y: 0.5 },
        colors: ['#FF5252', '#FFD740', '#69F0AE', '#448AFF', '#E040FB', '#FFAB40'],
        disableForReducedMotion: true,
      });
    }
  }, [boardClears]);

  const handleBlockDrop = useCallback((blockId: string, row: number, col: number) => {
    const localBlock = localBlocks.find(b => b.id === blockId);
    if (!localBlock) return;

    const success = placeBlock(blockId, row, col, localBlock.shape);
    if (success) {
      resetIdleTimer();
      if (!prefersReducedMotion()) {
        setLandingPulse(true);
        setTimeout(() => setLandingPulse(false), 180);
      }

      // Trigger landing impact, audio/haptic & canvas sparks at grid position
      if (gridRef.current) {
        const rect = gridRef.current.getBoundingClientRect();
        const gridX = rect.left + (col + 0.5) * cellSize;
        const gridY = rect.top + (row + 0.5) * cellSize;
        animationDirector.playBlockPlaced(gridX, gridY, localBlock.color, soundEnabled, soundVolume, hapticEnabled);
        setRippleData({ show: true, x: gridX, y: gridY, color: localBlock.color });
        setTimeout(() => setRippleData(prev => ({ ...prev, show: false })), 500);
      } else {
        playPlace();
        vibrate(35);
      }

      // Award XP & Quests
      advanceQuest('blocks', 1);
      
      const earned = xpForScore(score, combo, difficulty);
      if (earned > 0) {
        addXP(earned);
        // Check for rank up
        const upgraded = syncRank();
        if (upgraded) {
          setNewRankCelebration(upgraded);
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#FFD740', '#FF5252', '#448AFF']
          });
          setTimeout(() => setNewRankCelebration(null), 4000);
        }
      }
      addStats(1, 0);
    }
  }, [localBlocks, placeBlock, playPlace, vibrate, resetIdleTimer, score, combo, difficulty, addXP, addStats, syncRank, cellSize]);

  const handleGridClick = useCallback((row: number, col: number) => {
    if (isHammerActive && grid[row][col]) {
      const rect = gridRef.current?.getBoundingClientRect();
      if (rect) {
        const x = rect.left + (col + 0.5) * cellSize;
        const y = rect.top + (row + 0.5) * cellSize;
        setHammerSmashData({ active: true, x, y });
        setTimeout(() => setHammerSmashData(prev => ({ ...prev, active: false })), 600);
      }
      
      useGameStore.getState().removeCell(row, col);
      consumeItem('hammer');
      setIsHammerActive(false);
      vibrate([100, 50, 100]);
    }
  }, [isHammerActive, grid, cellSize, consumeItem, vibrate]);

  const handleRotate = useCallback((blockId: string) => {
    rotateTrayBlock(blockId);
    vibrate(20);
  }, [rotateTrayBlock, vibrate]);

  const handleRefresh = () => {
    if (refreshBlocks()) { playRefresh(); vibrate(100); resetIdleTimer(); }
  };

  const handleUndo = () => {
    if (undoMove()) { vibrate(60); resetIdleTimer(); }
  };

  const gemsCollected = useGameStore((s) => s.gemsCollected);
  const movesRemaining = useGameStore((s) => s.movesRemaining);
  const activePuzzleId = useGameStore((s) => s.activePuzzleId);
  const activePuzzle = activePuzzleId ? PUZZLE_LEVELS.find((p) => p.id === activePuzzleId) : undefined;
  const markPuzzleSolved = usePlayerStore((s) => s.markPuzzleSolved);
  const playerStars = usePlayerStore((s) => s.stars);
  const grantStarterPower = useGameStore((s) => s.grantStarterPower);
  const startGame = useGameStore((s) => s.startGame);
  const setJourneyLevel = useGameStore((s) => s.setJourneyLevel);
  const startPuzzle = useGameStore((s) => s.startPuzzle);
  const chamberTarget =
    journeyLevel?.targetGems ??
    journeyLevel?.targetScore ??
    journeyLevel?.targetLines ??
    journeyLevel?.targetBlocks ??
    0;
  const chamberCurrent = journeyLevel?.targetGems
    ? gemsCollected
    : journeyLevel?.targetScore
    ? score
    : journeyLevel?.targetLines
    ? totalLinesCleared
    : blocksPlaced;
  const chamberProgressPct = chamberTarget > 0 ? Math.min(100, Math.round((chamberCurrent / chamberTarget) * 100)) : 0;

  const playBgSrc = useThemeBackdropSrc('play');

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1A0E2E' }}>
      {/* Theme-consistent gameplay background */}
      <img
        src={playBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(20,10,8,0.12) 0%, rgba(16,8,28,0.42) 100%)' }}
      />
      <ThemeAtmosphere />
      <div className="gs-root flex flex-col items-center h-full px-3 pt-safe pb-2 overflow-hidden relative z-10">
      {/* Achievement Toast */}
      <AchievementToast achievements={newAchievements} onDone={clearNewAchievements} />

      {/* Particle Effects (global) */}
      <LineClearBurst
        active={burstActive}
        originX={burstOrigin.x}
        originY={burstOrigin.y}
        colors={currentTheme.blockColors ?? ['#FF5252', '#448AFF', '#FFD740', '#69F0AE']}
        count={lastClearedLines * 10}
      />
      <ComboFlash combo={combo} />
      <BoardClearFlash active={boardClearActive} />
      <PlaceRipple {...rippleData} />

      {/* Floating XP numbers */}
      {scoreFloats.map(f => (
        <FloatingScoreText
          key={f.id}
          points={f.points}
          x={f.x}
          y={f.y}
          onDone={() => setScoreFloats(prev => prev.filter(item => item.id !== f.id))}
        />
      ))}
      <MicroShatterFx active={shatterActive} x={burstOrigin.x} y={burstOrigin.y} colors={currentTheme.blockColors ?? ['#FF5252', '#448AFF', '#FFD740', '#69F0AE', '#E040FB']} />
      <NewRecordBanner show={showNewRecord} />
      {xpFloats.map(f => (
        <FloatingXP
          key={f.id}
          amount={f.amount}
          x={f.x}
          y={f.y}
          onDone={() => setXpFloats(prev => prev.filter(p => p.id !== f.id))}
        />
      ))}

      {/* Rank Up Celebration */}
      <AnimatePresence>
        {newRankCelebration && !isPaused && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            transition={{ type: 'spring', damping: 15, stiffness: 300 }}
            onClick={() => setNewRankCelebration(null)}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/70 backdrop-blur-sm cursor-pointer"
          >
            <div className="aztlan-card-gold rounded-[3rem] p-7 text-center relative overflow-hidden">
              <SuccessModalHeader variant="rank" title="RANK UP!" subtitle={newRankCelebration} />
              <div className="relative z-10 h-1 w-24 mx-auto bg-purple-400 rounded-full my-2" />
              <p className="relative z-10 text-[10px] font-bold uppercase tracking-widest text-amber-200/75">
                Tap anywhere to continue
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top HUD: Home | Best | Score | Restart | Pause */}
      <div className="w-full max-w-md relative z-10 flex flex-col items-center gap-2 pt-2 mb-1">
        <div className="w-full flex items-center justify-between gap-1.5">
          <TempleIconBtn onClick={leaveToHome} ariaLabel="Home">
            <IconHome3D size={19} />
          </TempleIconBtn>

          <div className="flex-1 min-w-0 grid grid-cols-2 gap-1.5">
            <div className="aztlan-card-gold min-w-0 overflow-hidden rounded-2xl px-1.5 py-1.5 flex flex-col items-center justify-center">
              <div className="flex items-center justify-center gap-1 max-w-full min-w-0">
                <img src="/assets/game/trophy.jpg" alt="Best" className="w-3.5 h-3.5 flex-shrink-0 rounded-full object-cover border border-amber-300/70" />
                <span
                  className={cn(
                    'font-black text-amber-200 tabular-nums leading-none whitespace-nowrap truncate',
                    highScore >= 1000000 ? 'text-[11px]' : highScore >= 100000 ? 'text-xs' : highScore >= 10000 ? 'text-[13px]' : 'text-sm'
                  )}
                >
                  {highScore.toLocaleString()}
                </span>
              </div>
              <span className="text-[8px] font-black italic uppercase tracking-[0.18em] text-amber-400/80 mt-0.5">
                BEST
              </span>
            </div>

            <div className="aztlan-card-gold min-w-0 overflow-hidden rounded-2xl px-1.5 py-1.5 flex flex-col items-center justify-center">
              <span
                className={cn(
                  'font-black text-amber-200 tabular-nums leading-none whitespace-nowrap truncate max-w-full',
                  score >= 1000000 ? 'text-[11px]' : score >= 100000 ? 'text-xs' : score >= 10000 ? 'text-[13px]' : 'text-sm'
                )}
              >
                {score.toLocaleString()}
              </span>
              <span className="text-[8px] font-black italic uppercase tracking-[0.18em] text-amber-400/80 mt-0.5">
                SCORE
              </span>
            </div>
          </div>

          <TempleIconBtn
            onClick={() => void handleRestartWithAd()}
            ariaLabel="Restart game"
          >
            <RotateCcw size={17} className={cn('text-amber-300', isRestarting && 'animate-spin')} />
          </TempleIconBtn>

          <button
            type="button"
            onClick={() => setIsPaused(true)}
            aria-label="Pause"
            className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform"
            style={{
              background: 'linear-gradient(180deg, #FFE066 0%, #F59E0B 65%, #D97706 100%)',
              border: '2px solid #FEF08A',
              boxShadow: '0 3px 0 #92400E, 0 6px 14px rgba(0,0,0,0.45), inset 0 2px 2px rgba(255,255,255,0.55)',
            }}
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-4 rounded-sm bg-[#5C2300]" />
              <span className="w-1.5 h-4 rounded-sm bg-[#5C2300]" />
            </span>
          </button>
        </div>

        {/* Zen and Bomb Rush: one line saying what this mode is about */}
        {!journeyLevel && !isDailyChallenge && (gameMode === 'zen' || gameMode === 'bomb' || gameMode === 'tide') && (
          <div className="w-full flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.16em] text-amber-200">
            {gameMode === 'zen' ? '🍃 Zen · no game over'
              : gameMode === 'tide' ? `🌊 Rising Tide · rows pushed ${tideCount}`
              : `💣 Bomb Rush · defused ${bombsDefused}`}
          </div>
        )}

        {/* Temple Surges: clean dark pill so progress reads clearly over jungle leaves */}
        {surgesActive && (
          <div className="w-full flex items-center gap-2 px-3 py-1 rounded-full bg-black/55 border border-amber-300/35 backdrop-blur-[2px]" aria-label={`Next surprise at ${nextSurgeAt}`}>
            <div className="flex-1 h-2 rounded-full bg-black/60 overflow-hidden border border-amber-400/25">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-300"
                style={{ width: `${surgeProgressPct}%` }}
              />
            </div>
            <span className="text-[10px] font-black text-amber-200 whitespace-nowrap tabular-nums">
              {feverMoves > 0
                ? `🔥 x2 points · ${feverMoves} move${feverMoves === 1 ? '' : 's'}`
                : `${nextSurge.icon} ${nextSurge.title.replace('!', '')} at ${nextSurgeAt.toLocaleString()}`}
            </span>
          </div>
        )}

        {/* Rising Tide mode: always-visible countdown, and a warning when the edge row has blocks */}
        {tideActive && (
          <motion.div
            key={`tide-${movesUntilTide}-${edgeInDanger}`}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.12em] border text-center ${
              edgeInDanger && movesUntilTide <= 2 ? 'bg-red-500/25 border-red-400 text-red-200 animate-pulse'
              : edgeInDanger || movesUntilTide <= 1 ? 'bg-amber-500/20 border-amber-300 text-amber-100'
              : 'bg-sky-500/15 border-sky-300/50 text-sky-200'
            }`}
          >
            {nextTideDown ? '⬇️ Row drops from above' : '⬆️ Row rises from below'} in {movesUntilTide} move{movesUntilTide === 1 ? '' : 's'}
            {edgeInDanger && (nextTideDown ? ' · clear the bottom row!' : ' · clear the top row!')}
          </motion.div>
        )}

        {/* Surprise banner */}
        <AnimatePresence>
          {surgeBanner && (
            <motion.div
              key={surgeBanner.id}
              initial={{ opacity: 0, y: -12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-40 pointer-events-none w-[min(92vw,22rem)]"
            >
              <div className="aztlan-card-gold rounded-2xl px-4 py-2.5 flex items-center gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
                <div className="w-9 h-9 flex-shrink-0 flex items-center justify-center">
                  {(() => {
                    const art: ArtName | undefined =
                      surgeBanner.log === 'bomb_defused' ? 'surge_defused'
                      : surgeBanner.log === 'bomb_exploded' ? 'surge_boom'
                      : SURGE_ART[surgeBanner.kind];
                    const emoji = <span className="text-2xl leading-none">{surgeBanner.icon}</span>;
                    return art ? <GameArt name={art} fallback={emoji} className="w-9 h-9 object-cover rounded-xl border border-amber-400/50 shadow-sm" /> : emoji;
                  })()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-amber-200 leading-tight">{surgeBanner.title}</p>
                  <p className="text-[11px] font-semibold text-slate-200 leading-tight">{surgeBanner.text}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chamber Objective strip (Journey mode) or Puzzle strip */}
        {activePuzzle && (
          <div className="aztlan-card-gold w-full rounded-2xl px-3.5 py-2 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em]">
            <span className="text-amber-300">🧩 PUZZLE #{activePuzzle.id} · {activePuzzle.title}</span>
            <span className="text-white">CLEAR BOARD</span>
          </div>
        )}
        {journeyLevel && (
          <div className="aztlan-card-gold w-full rounded-2xl px-3.5 py-2 space-y-1">
            <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-[0.16em]">
              <span className="text-amber-300">
                {journeyLevel.targetGems ? '💎 COLLECT GEMS' : `CHAMBER ${journeyLevel.id}`}
                {journeyLevel.chapter ? ` · ${journeyLevel.chapter}` : ''}
              </span>
              <div className="flex items-center gap-2">
                {movesRemaining !== null && (
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-[9px] font-black tabular-nums',
                      movesRemaining <= 3
                        ? 'bg-red-500/80 text-white animate-pulse'
                        : 'bg-white/10 text-amber-200'
                    )}
                  >
                    {movesRemaining} moves
                  </span>
                )}
                <span className="text-white tabular-nums">{chamberCurrent} / {chamberTarget}</span>
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-black/50 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-300"
                style={{ width: `${chamberProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Time Attack Massive Overlay */}
        {isDailyChallenge && timeLeft !== null && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              "px-6 py-2 rounded-2xl border backdrop-blur-md text-center flex items-center gap-3",
              timeLeft <= 10 ? "border-red-500 bg-red-500/20 text-red-400 animate-pulse" : "aztlan-card-gold text-amber-300"
            )}
          >
            <span className="text-[9px] uppercase font-black tracking-[0.22em]">SUN DISK TIMER</span>
            <span className="text-xl font-black tabular-nums">
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </span>
          </motion.div>
        )}
      </div>

      {/* Grid Area — takes all remaining space */}
      <div className="flex-1 min-h-0 flex items-center justify-center w-full max-w-md px-1 relative z-10">
        <AnimatePresence>
          {showComboBanner && combo > 1 && (
            <motion.div
              key={`combo-${combo}`}
              initial={{ scale: 0.4, opacity: 0, y: 12 }}
              animate={{ scale: [0.4, 1.15, 1], opacity: 1, y: 0 }}
              exit={{ scale: 1.25, opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
            >
              <div className="px-6 py-2.5 rounded-full flex items-center gap-2.5 border-2 border-amber-300 bg-[#140826]/90 shadow-[0_0_32px_rgba(245,196,67,0.65)]">
                <span className="text-2xl sm:text-3xl font-black italic text-white tracking-tight">
                  Combo
                </span>
                <span className="w-10 h-10 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-[#1A0B2E] font-black text-xl flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.8)]">
                  {combo}
                </span>
              </div>
            </motion.div>
          )}

          {noMovesLeft && !isGameOver && (
            <motion.div key="no-moves" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="absolute top-0 z-20 bg-amber-500 text-[#1A0B2E] px-4 py-1.5 rounded-full font-black text-xs shadow-lg flex items-center gap-1.5">
              <IconBolt3D size={14} />
              Stuck? Tap piece to rotate or Refresh!
            </motion.div>
          )}

          {/* Hint button */}
          {showHintButton && !isGameOver && (
            <motion.button key="hint-btn" initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0 }}
              onClick={handleShowHint}
              className="aztlan-btn-gold absolute top-0 left-4 z-20 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-black text-xs shadow-lg">
              <IconHintBulb3D size={15} />
              Hint
            </motion.button>
          )}

          {/* Prominent animated Watch Ad floating CTA if user skipped ad while stuck */}
          {isOutOfMoves && adsState?.canShowRewarded && !showRewardedModal && (
            <motion.button
              key="rewarded-hint-btn"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              disabled={isLoadingHintAd}
              onClick={() => void handleRewardedHint()}
              className="aztlan-watch-ad-btn absolute top-11 z-20 flex items-center gap-2 px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wide"
            >
              <Play size={13} fill="#06281E" />
              {isLoadingHintAd ? 'Loading ad...' : 'Watch Ad • Refresh Move'}
            </motion.button>
          )}

          {encouragementMessage && (
            <motion.div key={`enc-${encouragementMessage}`}
              initial={{ scale: 0, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 1.2, opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none px-4">
              <div className="inline-block">
                <ComboWordArtBanner text={encouragementMessage} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          ref={gridRef}
          animate={
            boardShake ? { x: [0, -4, 4, -3, 3, 0], y: [0, 2, -2, 1, 0] }
            : landingPulse ? { scale: [0.97, 1.02, 1] }
            : tideAnim ? { x: 0, y: tideAnim === 'up' ? [18, -4, 0] : [-18, 4, 0] }
            : { x: 0, y: 0, scale: 1 }
          }
          transition={{ duration: landingPulse ? 0.18 : 0.26 }}
          className={cn(
            "w-full max-w-[min(88vw,48dvh)] sm:max-w-[min(28rem,56dvh)] transition-all duration-500",
            isHammerActive && "cursor-crosshair",
            isGameOver && "opacity-55 grayscale-[0.45] brightness-75 pointer-events-none"
          )}
        >
          <Grid grid={grid} hintCell={hintCell} onCellClick={handleGridClick} sudokuBoxes={gameMode === 'sudoku'} />
        </motion.div>
      </div>

      {/* Block Tray with floating orange-gold Refresh badge matching Play Store */}
      <div className="w-full max-w-md relative flex-shrink-0 mt-4 mb-2 z-10">
        <button
          type="button"
          onClick={() => {
            if (adsState?.canShowRewarded) {
              void handleRewardedHint();
            } else if (refreshCharges > 0) {
              handleRefresh();
            } else if (!isLoadingHintAd) {
              void (async () => {
                setIsLoadingHintAd(true);
                try {
                  await requestConsentInfo();
                  const next = await getAdsState();
                  setAdsState(next);
                  if (next.canShowRewarded) {
                    setIsLoadingHintAd(false);
                    await handleRewardedHint();
                  }
                } finally {
                  setIsLoadingHintAd(false);
                }
              })();
            }
          }}
          disabled={isLoadingHintAd}
          aria-label="Watch ad to refresh blocks"
          className="absolute -top-3.5 right-3 z-20 px-3 py-1 rounded-full font-black text-[11px] flex items-center gap-1 border-2 transition-opacity"
          style={{
            background: 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)',
            borderColor: '#FEF9C3',
            color: '#451A03',
            boxShadow: '0 3px 10px rgba(0,0,0,0.45)',
          }}
        >
          <RefreshCw size={12} className={isLoadingHintAd ? 'animate-spin' : undefined} />
          <IconBolt3D size={13} />
          <span>{isLoadingHintAd ? '...' : !adsState?.canShowRewarded && refreshCharges > 0 ? refreshCharges : 'AD'}</span>
        </button>

        <div
          // No overflow clipping here: a dragged piece must stay visible over the board and outside the tray
          className="w-full grid grid-cols-3 gap-2 items-center rounded-2xl p-2"
          style={{
            minHeight: '5.6rem',
            background: 'linear-gradient(180deg, #3A1D4D 0%, #1F0D2E 100%)',
            border: '2.5px solid #D49A42',
            boxShadow: '0 4px 0 #12061D, 0 10px 26px rgba(0,0,0,0.58), inset 0 2px 3px rgba(255,220,145,0.28)',
          }}
        >
          <AnimatePresence mode="popLayout">
            {localBlocks.map((block) => (
              <motion.div
                key={block.id}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.14 }}
                className="group flex items-center justify-center w-full h-[5.1rem] p-1.5 rounded-xl"
                style={{
                  background: 'radial-gradient(circle at 50% 45%, rgba(28,16,42,0.92) 0%, rgba(12,6,22,0.96) 100%)',
                  border: '1.5px solid rgba(212,154,66,0.38)',
                  boxShadow: 'inset 0 3px 8px rgba(0,0,0,0.75), 0 1px 0 rgba(255,220,145,0.12)',
                }}
              >
                <DraggableBlock
                  block={block}
                  gridRef={gridRef}
                  cellSize={cellSize}
                  onDrop={(row, col) => handleBlockDrop(block.id, row, col)}
                  onRotate={handleRotate}
                  onPickup={playPickup}
                  onError={playError}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Opening-move Boosters (Classic / Tide / Sudoku / Bomb Rush / Adventure, before first move) */}
      {blocksPlaced === 0 && !activePuzzle && !isDailyChallenge && !isGameOver && (
        <div className="flex items-center justify-center gap-3 w-full max-w-md pt-2 pb-1 z-10">
          <button
            type="button"
            disabled={playerStars < 20 || availableBlocks.every((b) => Boolean(b.power))}
            onClick={() => { if (grantStarterPower('bomb', 20)) vibrate(30); }}
            className="flex-1 max-w-[165px] py-2 px-4 rounded-full text-xs font-black uppercase tracking-wider text-white flex items-center justify-center gap-1.5 disabled:opacity-45 active:scale-95 transition-transform"
            style={{
              background: 'linear-gradient(180deg, #4E2278 0%, #240B40 100%)',
              border: '2px solid #F5C443',
              boxShadow: '0 3px 0 #140526, 0 6px 14px rgba(0,0,0,0.45), inset 0 1px 2px rgba(255,255,255,0.22)',
            }}
          >
            <span className="text-sm">💣</span>
            <span>Bomb</span>
            <span className="text-amber-300 tabular-nums">20★</span>
          </button>
          <button
            type="button"
            disabled={playerStars < 30 || availableBlocks.every((b) => Boolean(b.power))}
            onClick={() => { if (grantStarterPower('rainbow', 30)) vibrate(30); }}
            className="flex-1 max-w-[165px] py-2 px-4 rounded-full text-xs font-black uppercase tracking-wider text-white flex items-center justify-center gap-1.5 disabled:opacity-45 active:scale-95 transition-transform"
            style={{
              background: 'linear-gradient(180deg, #4E2278 0%, #240B40 100%)',
              border: '2px solid #F5C443',
              boxShadow: '0 3px 0 #140526, 0 6px 14px rgba(0,0,0,0.45), inset 0 1px 2px rgba(255,255,255,0.22)',
            }}
          >
            <span className="text-sm">🌈</span>
            <span>Rainbow</span>
            <span className="text-amber-300 tabular-nums">30★</span>
          </button>
        </div>
      )}

      {/* Adventure Utility Row (hidden in Classic mode for clean Block Blast-style HUD) */}
      {journeyLevel && (
        <div className="flex items-center justify-center gap-4 w-full max-w-md py-1 pb-safe z-10">
          <button
            onClick={handleUndo}
            disabled={undoCharges <= 0}
            className={cn('relative w-10 h-10 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-slate-200', undoCharges <= 0 && 'opacity-35')}
            aria-label="Undo"
          >
            <IconUndo3D size={19} />
            {undoCharges > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 rounded-full bg-amber-400 text-[#1A0B2E] text-[9px] font-black">{undoCharges}</span>
            )}
          </button>

          <button
            onClick={resetGame}
            className="w-10 h-10 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-slate-200"
            aria-label="Retry"
          >
            <IconRestart3D size={19} />
          </button>

          <button
            onClick={() => inventory.hammer > 0 && setIsHammerActive(!isHammerActive)}
            disabled={inventory.hammer <= 0}
            className={cn(
              'relative w-10 h-10 rounded-xl border flex items-center justify-center',
              isHammerActive ? 'border-amber-400 bg-amber-500/25 text-amber-300' : 'border-white/15 bg-white/5 text-slate-200',
              inventory.hammer <= 0 && 'opacity-35'
            )}
            aria-label="Hammer"
          >
            <img src="/assets/game/hammer.jpg" alt="Hammer" className="w-6 h-6 rounded-lg object-cover" />
            {inventory.hammer > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 rounded-full bg-amber-400 text-[#1A0B2E] text-[9px] font-black">{inventory.hammer}</span>
            )}
          </button>

          <button
            onClick={toggleSound}
            className="w-10 h-10 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-sky-300"
            aria-label="Toggle Sound"
          >
            <IconSound3D size={19} muted={!soundEnabled} />
          </button>
        </div>
      )}

      {/* Pause Overlay */}
      <AnimatePresence>
        {isPaused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[180] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 16 }}
              className="aztlan-card-gold w-full max-w-xs rounded-[2rem] p-6 text-center space-y-4"
            >
              <h2 className="text-2xl font-black italic text-amber-300 uppercase">GAME PAUSED</h2>
              <button
                onClick={() => setIsPaused(false)}
                className="aztlan-btn-emerald w-full py-3.5 rounded-full font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Play size={16} fill="#06281E" />
                RESUME
              </button>
              <button
                onClick={() => {
                  setIsPaused(false);
                  void handleRestartWithAd();
                }}
                className="aztlan-card-gold w-full py-3 rounded-full font-black text-sm uppercase tracking-wider text-white flex items-center justify-center gap-2"
              >
                <RotateCcw size={15} className="text-amber-300" />
                RESTART
              </button>
              <button
                onClick={toggleSound}
                className="w-full py-2.5 rounded-full border border-white/15 bg-white/5 font-bold text-xs uppercase tracking-wider text-sky-300 flex items-center justify-center gap-2"
              >
                <IconSound3D size={16} muted={!soundEnabled} />
                {soundEnabled ? 'SOUND: ON' : 'SOUND: OFF'}
              </button>
              <button
                onClick={() => {
                  setIsPaused(false);
                  leaveToHome();
                }}
                className="w-full py-3 rounded-full border border-white/15 bg-white/5 font-black text-xs uppercase tracking-wider text-slate-300 flex items-center justify-center gap-2"
              >
                <Home size={14} />
                MAIN MENU
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      <AnimatePresence>
        {isStageCleared && (journeyLevel || activePuzzle) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.8, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="aztlan-card-gold w-full max-w-sm rounded-[2.5rem] p-7 text-center relative overflow-hidden"
            >
              <SuccessModalHeader
                variant="victory"
                title={activePuzzle ? 'PUZZLE SOLVED!' : 'STAGE CLEAR!'}
                subtitle={activePuzzle ? `Puzzle #${activePuzzle.id} · ${activePuzzle.title}` : `Level ${journeyLevel!.id} Complete`}
              />

              <div className="relative z-10 aztlan-card rounded-3xl p-4 mb-6 mt-2">
                 <div className="flex flex-col items-center gap-1">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                    {activePuzzle ? 'Puzzle Reward' : 'Stage Reward'}
                  </p>
                  <div className="flex items-center gap-2 mb-4">
                    <StarCoinVector size={24} />
                    <p className="text-2xl font-black text-white">
                      +{activePuzzle ? activePuzzle.rewardStars : 10} Stars
                    </p>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden bg-black/50">
                     <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} className="h-full bg-amber-400" transition={{ delay: 0.5, duration: 1 }} />
                  </div>
               </div>
              </div>

              {(() => {
                const nextPuzzle = activePuzzle
                  ? PUZZLE_LEVELS.find((p) => p.id === activePuzzle.id + 1)
                  : undefined;
                const nextStage = journeyLevel
                  ? CAMPAIGN_LEVELS.find((l) => l.id === journeyLevel.id + 1)
                  : undefined;
                const hasNext = Boolean(nextPuzzle || nextStage);
                const claimAndExit = () => {
                  if (activePuzzle) {
                    markPuzzleSolved(activePuzzle.id, activePuzzle.rewardStars);
                  } else if (journeyLevel) {
                    addStars(10);
                    unlockLevel(journeyLevel.id + 1);
                  }
                  onHome();
                  resetGame();
                };
                const claimAndNext = () => {
                  if (activePuzzle && nextPuzzle) {
                    markPuzzleSolved(activePuzzle.id, activePuzzle.rewardStars);
                    startPuzzle(nextPuzzle);
                    return;
                  }
                  if (journeyLevel && nextStage) {
                    addStars(10);
                    unlockLevel(journeyLevel.id + 1);
                    startGame(nextStage.gridSize, nextStage.difficulty, false);
                    setJourneyLevel(nextStage);
                    return;
                  }
                  claimAndExit();
                };
                return (
                  <div className="space-y-2.5">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={claimAndNext}
                      className="aztlan-btn-gold w-full py-4 rounded-full font-black text-lg"
                    >
                      {nextPuzzle
                        ? `NEXT PUZZLE (#${nextPuzzle.id}) →`
                        : nextStage
                        ? `NEXT STAGE (${nextStage.id}) →`
                        : 'CLAIM & FINISH'}
                    </motion.button>
                    {hasNext && (
                      <button
                        type="button"
                        onClick={claimAndExit}
                        className="w-full py-2 text-[11px] font-black uppercase tracking-widest text-amber-200/75"
                      >
                        Back to Main Menu
                      </button>
                    )}
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <RewardedAdModal
        isOpen={showRewardedModal && !isGameOver}
        title={noMovesLeft ? 'OUT OF MOVES!' : 'NEED FRESH BLOCKS?'}
        subtitle="Watch a short rewarded ad to unlock a fresh playable tray of blocks and keep your run going!"
        rewardLabel="WATCH AD FOR EXTRA MOVE"
        busy={isLoadingHintAd}
        onWatchAd={() => void handleRewardedHint()}
        onDismiss={() => {
          setShowRewardedModal(false);
          if (noMovesLeft) setRewardedPromptDismissed(true);
        }}
      />
      <StarShop isOpen={showShop} onClose={() => setShowShop(false)} />
      <HammerSmash active={hammerSmashData.active} x={hammerSmashData.x} y={hammerSmashData.y} />
      <CanvasVfxLayer />
      {rowColSweeps.map((s) => (
        <RowColSweepFx key={s.id} rect={s.rect} size={s.size} rows={s.rows} cols={s.cols} />
      ))}
      {boardFx.map((f) => {
        if (f.type === 'blast') return <BlastFx key={f.id} x={f.x} y={f.y} cell={f.cell} />;
        if (f.type === 'wave') return <WaveFx key={f.id} rect={f.rect} x={f.x} y={f.y} cell={f.cell} />;
        if (f.type === 'lava') return <LavaFx key={f.id} x={f.x} y={f.y} cell={f.cell} />;
        if (f.type === 'vortex') return <VortexFx key={f.id} rect={f.rect} x={f.x} y={f.y} cell={f.cell} />;
        if (f.type === 'nova') return <NovaFx key={f.id} rect={f.rect} x={f.x} y={f.y} cell={f.cell} />;
        if (f.type === 'sweep') return <EnergySweepFx key={f.id} rect={f.rect} x={f.x} y={f.y} cell={f.cell} />;
        return <BeamFx key={f.id} rect={f.rect} x={f.x} y={f.y} cell={f.cell} />;
      })}
      </div>
    </div>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Car, ChevronLeft, Play, RotateCcw, Star, Users } from 'lucide-react';
import { TempleIconBtn, useThemeBackdropSrc } from '../components/AztlanBackdrop';
import { ThemeAtmosphere } from '../components/ThemeAtmosphere';
import { BumpEvent, ExitingVehicle, TrafficBoard, VEHICLE_PALETTE, VehicleGlyph, exitDurationSec } from '../components/TrafficBoard';
import { safeConfetti } from '../lib/safeConfetti';
import { preloadInterstitial, showArrowInterstitial, showRewardedAd } from '../lib/appServices';
import { useBackHandler } from '../lib/backHandlers';
import { usePlayerStore } from '../store/usePlayerStore';
import { useTrafficStore } from '../store/useTrafficStore';
import { GENERATOR_VERSION } from '../traffic/config';
import { grantExtraBay, newGame, tapVehicle, TrafficGameState } from '../traffic/game';
import { generateLevel } from '../traffic/generator';
import { findHint } from '../traffic/hint';
import { buildOccupancy } from '../traffic/rules';
import { DIR_STEP, Vehicle, VehicleColor } from '../traffic/types';
import hintIcon from '../assets/art/arrow_hint.jpg';
import victoryArt from '../assets/art/arrow_victory.jpg';

interface TrafficScreenProps {
  onBack: () => void;
}

type Popup = 'complete' | 'over' | null;

interface ClearStats {
  stars: number;
  mistakes: number;
  bonus: number;
  isNewBest: boolean;
  isMilestone: boolean;
}

/**
 * What the bays and queue show. It trails the game state so a dispatch plays out step by step:
 * the vehicle drives off the lot, pulls into a bay, passengers board one at a time and a full
 * vehicle drives away. The order follows resolveBoarding exactly, so it always ends equal to the game.
 */
interface BaySlot {
  vehicle: Vehicle;
  boarded: number;
  /** Arrival order: passengers board the earliest matching vehicle, like resolveBoarding */
  seq: number;
  /** Set when full: the slot frees once the drive-away has played */
  departAt: number | null;
}

interface BayView {
  slots: Array<BaySlot | null>;
  queue: VehicleColor[];
  /** Passengers boarded so far, so each waiting passenger keeps a stable key */
  base: number;
}

interface Arrival {
  vehicle: Vehicle;
  readyAt: number;
}

const BOARD_STEP_MS = 70;
const DEPART_PAUSE_S = 0.15;
const DEPART_MS = 600;

function viewFromGame(g: TrafficGameState): BayView {
  return {
    slots: g.parked.map((p, i) => ({ vehicle: p.vehicle, boarded: p.boarded, seq: i, departAt: null })),
    queue: [...g.queue],
    base: 0,
  };
}

/** One animation step, or null when there is nothing to do right now */
function stepView(v: BayView, pending: Arrival[], bays: number, nextSeq: () => number, now: number): BayView | null {
  let slots = v.slots;
  let changed = false;
  if (slots.some((x) => x && x.departAt !== null && now >= x.departAt)) {
    slots = slots.map((x) => (x && x.departAt !== null && now >= x.departAt ? null : x));
    changed = true;
  }

  const front = v.queue[0];
  if (front) {
    let best = -1;
    slots.forEach((x, i) => {
      if (x && x.departAt === null && x.vehicle.color === front && x.boarded < x.vehicle.capacity) {
        if (best === -1 || x.seq < slots[best]!.seq) best = i;
      }
    });
    if (best !== -1) {
      const cur = slots[best]!;
      const boarded = cur.boarded + 1;
      slots = slots.slice();
      slots[best] = { ...cur, boarded, departAt: boarded >= cur.vehicle.capacity ? now + DEPART_MS : null };
      return { slots, queue: v.queue.slice(1), base: v.base + 1 };
    }
  }

  const arrival = pending[0];
  if (arrival && now >= arrival.readyAt) {
    let free = -1;
    for (let i = 0; i < bays; i++) {
      if (!slots[i]) {
        free = i;
        break;
      }
    }
    if (free !== -1) {
      pending.shift();
      slots = slots.slice();
      while (slots.length <= free) slots.push(null);
      slots[free] = { vehicle: arrival.vehicle, boarded: 0, seq: nextSeq(), departAt: null };
      return { ...v, slots };
    }
  }

  return changed ? { ...v, slots } : null;
}

function isViewBusy(v: BayView, pending: Arrival[]): boolean {
  if (pending.length > 0) return true;
  if (v.slots.some((x) => x && x.departAt !== null)) return true;
  const front = v.queue[0];
  return Boolean(front && v.slots.some((x) => x && x.departAt === null && x.vehicle.color === front && x.boarded < x.vehicle.capacity));
}

/** Empty cells between a vehicle's head and the vehicle blocking it */
function gapToBlocker(v: Vehicle, lot: Vehicle[], cols: number, blockerId: number): number {
  const occ = buildOccupancy(lot, cols);
  const [dr, dc] = DIR_STEP[v.dir];
  let gap = 0;
  let r = v.row + dr;
  let c = v.col + dc;
  while (occ.get(r * cols + c) !== blockerId && gap < 64) {
    gap++;
    r += dr;
    c += dc;
  }
  return gap;
}

function loadLevelState(level: number, fresh: boolean): TrafficGameState {
  const store = useTrafficStore.getState();
  if (!fresh && store.saved && store.saved.level === level && store.saved.generatorVersion === GENERATOR_VERSION) {
    return store.saved;
  }
  const generated = generateLevel(level);
  const state = newGame(generated);
  store.setSaved(state);
  return state;
}

const PassengerPawn: React.FC<{ color: VehicleColor; isFront: boolean }> = ({ color, isFront }) => {
  const pal = VEHICLE_PALETTE[color];
  return (
    <div
      className="relative flex flex-col items-center justify-end flex-shrink-0 transition-transform duration-150"
      style={{
        width: isFront ? 28 : 22,
        height: isFront ? 40 : 34,
        transform: isFront ? 'scale(1.06)' : undefined,
      }}
    >
      {isFront && (
        <span
          className="text-[8px] leading-none font-black text-amber-300 mb-0.5 animate-bounce"
          aria-hidden="true"
        >
          ▼
        </span>
      )}
      <svg
        viewBox="0 0 32 42"
        className="w-full h-full overflow-visible"
        style={isFront ? { filter: 'drop-shadow(0 0 5px rgba(253,224,71,0.85))' } : undefined}
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <ellipse cx="16" cy="39" rx="9" ry="2.6" fill="rgba(0,0,0,0.4)" />
        {/* Legs / shoes */}
        <rect x="10.5" y="29" width="4.5" height="9" rx="2.2" fill={pal.dark} stroke="#0F172A" strokeWidth="1" />
        <rect x="17" y="29" width="4.5" height="9" rx="2.2" fill={pal.dark} stroke="#0F172A" strokeWidth="1" />
        {/* Arms */}
        <rect x="4" y="17.5" width="4.5" height="12" rx="2.2" fill={pal.main} stroke="#0F172A" strokeWidth="1" />
        <rect x="23.5" y="17.5" width="4.5" height="12" rx="2.2" fill={pal.main} stroke="#0F172A" strokeWidth="1" />
        {/* Torso / shirt */}
        <rect x="8.2" y="16" width="15.6" height="15" rx="5.5" fill={pal.main} stroke="#0F172A" strokeWidth="1.2" />
        {/* Shirt gloss highlight */}
        <rect x="10.5" y="18" width="4.5" height="9" rx="2.2" fill={pal.light} opacity="0.55" />
        {/* Cute rounded head matching the vehicle color */}
        <circle cx="16" cy="9.5" r="7.2" fill={pal.main} stroke="#0F172A" strokeWidth="1.2" />
        {/* Glossy head highlight */}
        <ellipse cx="13.5" cy="6.4" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.5" />
        {/* Friendly minimal face */}
        <circle cx="13.6" cy="10" r="1" fill="#0F172A" />
        <circle cx="18.4" cy="10" r="1" fill="#0F172A" />
        <path d="M 13.6 12.6 Q 16 14.3 18.4 12.6" stroke="#0F172A" strokeWidth="1" strokeLinecap="round" fill="none" />
      </svg>
      {isFront && (
        <span
          className="absolute bottom-0 left-1 right-1 h-1 rounded-full"
          style={{ background: '#FDE047', boxShadow: '0 0 6px #FDE047' }}
        />
      )}
    </div>
  );
};

export const TrafficScreen: React.FC<TrafficScreenProps> = ({ onBack }) => {
  const initialLevel = useTrafficStore.getState().level;
  const [level, setLevel] = useState(initialLevel);
  const [game, setGame] = useState<TrafficGameState>(() => loadLevelState(initialLevel, false));
  const [hintId, setHintId] = useState<number | null>(null);
  const [bump, setBump] = useState<BumpEvent | null>(null);
  const [exiting, setExiting] = useState<ExitingVehicle[]>([]);
  const [view, setView] = useState<BayView>(() => viewFromGame(game));
  const [animating, setAnimating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [popup, setPopup] = useState<Popup>(() => (game.status === 'over' ? 'over' : null));
  const [clearStats, setClearStats] = useState<ClearStats | null>(null);

  const gameRef = useRef<TrafficGameState>(game);
  gameRef.current = game;
  const viewRef = useRef<BayView>(view);
  const pendingRef = useRef<Arrival[]>([]);
  const seqRef = useRef(game.parked.length);
  const pendingPopupRef = useRef<Popup>(null);
  const busyRef = useRef(false);
  const noticeTimer = useRef<number | null>(null);
  const blockedTimer = useRef<number | null>(null);

  /** Vehicle whose blocked bump is still playing; more taps on it are not new mistakes */
  const bumpingRef = useRef<number | null>(null);

  // Back waits while a video is loading, so its result is not applied after leaving
  const goBack = () => {
    if (!adBusy) onBack();
  };
  useBackHandler(true, goBack);

  useEffect(() => {
    void preloadInterstitial();
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
      if (blockedTimer.current) window.clearTimeout(blockedTimer.current);
    };
  }, []);

  // Plays the bays and queue forward one step at a time until they match the game (0% CPU when idle)
  useEffect(() => {
    const nextSeq = () => seqRef.current++;
    const id = window.setInterval(() => {
      if (!busyRef.current && pendingRef.current.length === 0) return;
      const g = gameRef.current;
      const next = stepView(viewRef.current, pendingRef.current, g.bays, nextSeq, Date.now());
      if (next) {
        viewRef.current = next;
        setView(next);
      }
      const busy = isViewBusy(viewRef.current, pendingRef.current);
      if (busy !== busyRef.current) {
        busyRef.current = busy;
        setAnimating(busy);
      }
    }, BOARD_STEP_MS);
    return () => window.clearInterval(id);
  }, []);

  // Win / lot-full popups wait until the last vehicle has driven off and boarded
  useEffect(() => {
    const pop = pendingPopupRef.current;
    if (!pop || animating || exiting.length > 0) return;
    pendingPopupRef.current = null;
    setPopup(pop);
    if (pop === 'complete') void safeConfetti({ particleCount: 95, spread: 80, origin: { y: 0.45 } });
  }, [animating, exiting.length]);

  const onExitDone = useCallback((key: string) => {
    setExiting((list) => list.filter((e) => e.key !== key));
  }, []);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2200);
  }, []);

  const saveNow = useCallback((state?: TrafficGameState) => {
    useTrafficStore.getState().setSaved(state ?? gameRef.current);
  }, []);

  const startLevel = useCallback((targetLevel: number, fresh: boolean) => {
    const next = loadLevelState(targetLevel, fresh);
    setLevel(targetLevel);
    setGame(next);
    setHintId(null);
    setBump(null);
    bumpingRef.current = null;
    setExiting([]);
    pendingRef.current = [];
    pendingPopupRef.current = null;
    busyRef.current = false;
    seqRef.current = next.parked.length;
    viewRef.current = viewFromGame(next);
    setView(viewRef.current);
    setAnimating(false);
    setPopup(next.status === 'complete' ? 'complete' : next.status === 'over' ? 'over' : null);
  }, []);

  const handleTap = useCallback(
    (vehicleId: number) => {
      if (popup || adBusy) return;
      const cur = gameRef.current;
      const { state: next, outcome } = tapVehicle(cur, vehicleId);

      if (outcome.kind === 'ignored') return;

      if (outcome.kind === 'blocked') {
        if (bumpingRef.current === vehicleId) return;
        bumpingRef.current = vehicleId;
        setGame(next);
        saveNow(next);
        setBump({
          vehicleId,
          blockerId: outcome.blockerId,
          gap: gapToBlocker(outcome.vehicle, cur.lot, cur.cols, outcome.blockerId),
          dir: outcome.vehicle.dir,
          nonce: Date.now(),
        });
        if (blockedTimer.current) window.clearTimeout(blockedTimer.current);
        blockedTimer.current = window.setTimeout(() => {
          bumpingRef.current = null;
          setBump(null);
        }, 900);
        showNotice('Blocked! Clear the vehicle ahead first.');
        return;
      }

      if (outcome.kind === 'no_bay') {
        showNotice('All parking bays are full!');
        return;
      }

      // Dispatched: the game moves on now; the screen drives the vehicle out and into a bay
      setHintId(null);
      bumpingRef.current = null;
      setGame(next);
      saveNow(next);
      const v = outcome.vehicle;
      const exitKey = `${v.id}-${Date.now()}`;
      const durSec = exitDurationSec(v, cur.rows, cur.cols);
      setExiting((list) => [...list, { vehicle: v, key: exitKey }]);
      // Safety fallback: guarantee the exiting slot clears even if WebView drops onAnimationComplete
      window.setTimeout(() => onExitDone(exitKey), Math.round(durSec * 1000) + 280);
      pendingRef.current.push({
        vehicle: v,
        readyAt: Date.now() + durSec * 750,
      });
      busyRef.current = true;
      setAnimating(true);

      if (outcome.boardedNow > 0) {
        showNotice(
          outcome.departedIds.length > 0
            ? `Full! ${outcome.boardedNow} boarded & departed!`
            : `+${outcome.boardedNow} boarded!`,
        );
      }

      if (next.status === 'complete') {
        const prevBest = useTrafficStore.getState().bestLevel;
        const stars = next.mistakes === 0 ? 3 : next.mistakes <= 2 ? 2 : 1;
        const bonus = stars === 3 ? 30 : stars === 2 ? 20 : 10;
        const isNewBest = level > prevBest;
        const isMilestone = level % 5 === 0;
        setClearStats({ stars, mistakes: next.mistakes, bonus, isNewBest, isMilestone });
        usePlayerStore.getState().addStars(bonus);
        useTrafficStore.getState().advanceLevel(level);
        pendingPopupRef.current = 'complete';
      } else if (next.status === 'over') {
        pendingPopupRef.current = 'over';
      }
    },
    [adBusy, level, popup, saveNow, showNotice],
  );

  const showHint = async () => {
    const g = gameRef.current;
    if (popup || adBusy || g.status !== 'playing') return;
    if (hintId !== null) {
      showNotice('Tap the glowing vehicle first.');
      return;
    }
    // Choose the move before the video, so no one watches an ad for a board with no safe move
    const id = findHint(g);
    const match = g.lot.find((v) => v.id === id);
    if (!match) {
      showNotice('No safe move left. Try Restart.');
      return;
    }
    saveNow(g);
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_hint');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    setHintId(match.id);
    showNotice(`Tap the glowing ${match.color} ${match.kind}!`);
  };

  const watchForBay = async () => {
    const g = gameRef.current;
    if (g.status !== 'over' || g.extraBayUsed || adBusy) return;
    saveNow(g);
    setAdBusy(true);
    const { rewarded } = await showRewardedAd('arrow_life');
    setAdBusy(false);
    if (!rewarded) {
      showNotice('No video right now. Try again in a moment.');
      return;
    }
    const next = grantExtraBay(gameRef.current);
    setGame(next);
    saveNow(next);
    setPopup(null);
    showNotice('+1 Parking Bay unlocked!');
  };

  const restartLevel = async () => {
    if (adBusy || gameRef.current.status === 'complete') return;
    saveNow();
    setAdBusy(true);
    await showArrowInterstitial();
    setAdBusy(false);
    startLevel(level, true);
  };

  const nextLevel = () => {
    if (adBusy) return;
    startLevel(level + 1, true);
  };

  const visibleQueue = view.queue.slice(0, 14);
  const extraQueue = Math.max(0, view.queue.length - visibleQueue.length);

  const playBgSrc = useThemeBackdropSrc('play');

  return (
    <div className="relative h-full w-full overflow-hidden text-white" style={{ isolation: 'isolate', background: '#1A0E2E' }}>
      {/* Theme-consistent background matching Home, Classic Play & Temple Arrows */}
      <img
        src={playBgSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center z-0 select-none"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: 'radial-gradient(circle at 50% 48%, rgba(20,10,8,0.12) 0%, rgba(16,8,28,0.48) 100%)' }}
      />
      <ThemeAtmosphere />

      <div className="relative z-10 flex flex-col items-center h-full px-3 pt-safe pb-3 overflow-hidden">
        {/* Top bar: back, level plaque, queue counter */}
        <div className="w-full max-w-md flex items-center justify-between gap-2 pt-2">
          <TempleIconBtn onClick={goBack} ariaLabel="Back">
            <ChevronLeft size={22} className="text-amber-300" />
          </TempleIconBtn>
          <div
            className="rounded-2xl px-5 py-1.5 text-center"
            style={{
              background: 'linear-gradient(180deg, #4E2278 0%, #240B40 100%)',
              border: '2px solid #F5C443',
              boxShadow: '0 3px 0 #140526, 0 6px 14px rgba(0,0,0,0.45)',
            }}
          >
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300/90">Traffic Escape</p>
            <p className="text-lg font-black text-white leading-tight">Level {level}</p>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-2xl px-3 py-2"
            style={{
              background: 'rgba(20,8,38,0.78)',
              border: '2px solid rgba(245,196,67,0.6)',
              boxShadow: '0 3px 0 #140526',
            }}
            aria-label={`${view.queue.length} passengers waiting`}
          >
            <Users size={15} className="text-amber-300" />
            <span className="text-sm font-black text-white tabular-nums">{view.queue.length}</span>
          </div>
        </div>

        {/* Bus Stop Passenger Queue Strip */}
        <div
          className="w-full max-w-md mt-2.5 px-3 pt-1.5 pb-1.5 rounded-2xl flex items-end gap-1.5 overflow-hidden relative"
          style={{
            background: 'linear-gradient(180deg, rgba(226,232,240,0.92) 0%, rgba(148,163,184,0.9) 100%)',
            border: '2px solid #F5C443',
            boxShadow: 'inset 0 -3px 0 rgba(51,65,85,0.35), 0 4px 10px rgba(0,0,0,0.35)',
          }}
        >
          <div className="flex flex-col items-center justify-center mr-0.5 pb-1 flex-shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 text-[8px] font-black uppercase tracking-wider">
              Stop
            </span>
          </div>
          <div className="flex-1 flex items-end gap-0.5 overflow-hidden min-h-[40px]">
            {visibleQueue.map((color, idx) => (
              <PassengerPawn key={view.base + idx} color={color} isFront={idx === 0} />
            ))}
            {visibleQueue.length === 0 && (
              <span className="text-[11px] font-black text-emerald-800 pb-2">All boarded!</span>
            )}
          </div>
          {extraQueue > 0 && (
            <span className="text-[10px] font-black text-slate-900 bg-amber-300 px-1.5 py-0.5 rounded-full flex-shrink-0 mb-1.5 tabular-nums shadow">
              +{extraQueue}
            </span>
          )}
        </div>

        {/* Parking Bays Strip */}
        <div className="w-full max-w-md mt-2 flex items-center justify-center gap-2">
          {Array.from({ length: game.bays }, (_, idx) => {
            const slot = view.slots[idx] ?? null;
            const pal = slot ? VEHICLE_PALETTE[slot.vehicle.color] : null;
            const leaving = slot?.departAt != null;
            const pct = slot ? Math.round((slot.boarded / slot.vehicle.capacity) * 100) : 0;
            return (
              <div
                key={idx}
                className="flex-1 max-w-[82px] h-14 rounded-xl flex flex-col items-center justify-center p-1 relative overflow-hidden"
                style={{
                  background: slot ? 'rgba(30,41,59,0.92)' : 'rgba(15,23,42,0.52)',
                  border: slot ? `2px solid ${pal!.light}` : '2px dashed rgba(255,255,255,0.28)',
                  boxShadow: slot ? '0 3px 8px rgba(0,0,0,0.45)' : 'inset 0 2px 6px rgba(0,0,0,0.4)',
                }}
              >
                {slot ? (
                  <motion.div
                    key={slot.seq}
                    className="w-full flex flex-col items-center"
                    initial={{ x: '-70%', opacity: 0 }}
                    animate={leaving ? { x: '140%', opacity: 0 } : { x: '0%', opacity: 1 }}
                    transition={
                      leaving
                        ? { delay: DEPART_PAUSE_S, duration: 0.4, ease: [0.45, 0, 0.9, 0.6] }
                        : { duration: 0.24, ease: 'easeOut' }
                    }
                  >
                    <div className="w-full h-7 px-0.5">
                      <VehicleGlyph vehicle={{ ...slot.vehicle, dir: 'R' }} />
                    </div>
                    <div className="w-full flex items-center gap-1 mt-0.5 px-0.5">
                      <div className="flex-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-150"
                          style={{ width: `${pct}%`, background: pal!.main }}
                        />
                      </div>
                      <span className="text-[9px] font-black text-white tabular-nums leading-none">
                        {slot.boarded}/{slot.vehicle.capacity}
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <span className="text-xs font-black text-white/25 tracking-widest">P</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Parking Lot Board */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center py-2" style={{ containerType: 'size' }}>
          <div className="w-full max-w-[min(94vw,52dvh)]" style={{ width: 'min(100cqw, 100cqh)' }}>
            <TrafficBoard
              rows={game.rows}
              cols={game.cols}
              vehicles={game.lot}
              exiting={exiting}
              hintId={hintId}
              bump={bump}
              onTapVehicle={handleTap}
              onExitDone={onExitDone}
            />
          </div>
        </div>

        <p className="h-4 mb-1 text-[11px] font-bold text-amber-100/90 text-center" role="status">
          {notice ?? ''}
        </p>

        {/* Bottom bar: hint, restart */}
        <div className="w-full max-w-md flex items-center justify-center gap-6 pb-1">
          <button
            onClick={() => void showHint()}
            disabled={adBusy}
            className="relative flex flex-col items-center gap-1"
            aria-label="Hint, watch a video"
          >
            <img src={hintIcon} alt="" className="w-14 h-14 rounded-full shadow-[0_0_16px_rgba(94,234,212,0.35)]" />
            <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-amber-400 text-slate-900 text-[11px] font-black flex items-center justify-center border-2 border-slate-900">
              <Play size={11} fill="currentColor" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Hint</span>
          </button>
          <button
            onClick={() => void restartLevel()}
            disabled={adBusy || game.status === 'complete'}
            className="flex flex-col items-center gap-1"
            aria-label="Restart level"
          >
            <span className="w-14 h-14 rounded-full aztlan-card-gold flex items-center justify-center">
              <RotateCcw size={24} className="text-amber-300" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Restart</span>
          </button>
        </div>
      </div>

      {/* Level complete / Lot full modal — exact same celebration style as Temple Arrows */}
      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="aztlan-card-gold w-full max-w-xs rounded-[2rem] p-6 text-center"
            >
              {popup === 'complete' ? (
                <>
                  <div className="relative w-28 h-28 mx-auto -mt-10 mb-1">
                    <motion.img
                      src={victoryArt}
                      alt=""
                      initial={{ scale: 0.5, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                      className="w-full h-full rounded-full border-2 border-amber-300 shadow-[0_0_28px_rgba(245,196,67,0.55)]"
                    />
                    {(clearStats?.isMilestone || clearStats?.isNewBest) && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 text-[#052E26] text-[9px] font-black uppercase tracking-[0.14em] shadow">
                        {clearStats.isMilestone ? `★ MILESTONE LV ${level}` : '🏆 NEW BEST'}
                      </span>
                    )}
                  </div>

                  {/* Animated 1–3 Star Rating */}
                  <div className="flex items-center justify-center gap-2 mt-3 mb-1">
                    {[1, 2, 3].map((i) => {
                      const earned = (clearStats?.stars ?? 3) >= i;
                      return (
                        <motion.div
                          key={i}
                          initial={{ scale: 0, rotate: -25 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ delay: 0.12 * i, type: 'spring', stiffness: 320, damping: 14 }}
                          className={i === 2 ? '-mt-2' : undefined}
                        >
                          <Star
                            size={i === 2 ? 36 : 28}
                            className={earned ? 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]' : 'text-slate-600'}
                            fill={earned ? '#FCD34D' : 'none'}
                            strokeWidth={2}
                          />
                        </motion.div>
                      );
                    })}
                  </div>

                  <h2 className="text-3xl font-black text-amber-300 tracking-tight leading-tight">
                    {(clearStats?.stars ?? 3) === 3 ? 'FLAWLESS!' : clearStats?.stars === 2 ? 'AWESOME!' : 'CLUTCH CLEAR!'}
                  </h2>
                  <p className="text-xs font-semibold text-teal-100/90 mt-0.5">
                    {(clearStats?.stars ?? 3) === 3
                      ? 'Smooth traffic flow — zero mistakes!'
                      : clearStats?.stars === 2
                        ? 'Sharp driving, traffic master!'
                        : 'You cleared the jam!'}
                  </p>

                  {/* Challenge Stats & Star Reward Strip */}
                  <div className="grid grid-cols-3 gap-2 my-4">
                    <div className="rounded-xl bg-black/35 border border-amber-300/25 py-2 px-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Level</p>
                      <p className="text-sm font-black text-white tabular-nums">{level}</p>
                    </div>
                    <div className="rounded-xl bg-black/35 border border-amber-300/25 py-2 px-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Mistakes</p>
                      <p className="text-sm font-black text-rose-300 tabular-nums">{clearStats?.mistakes ?? 0}</p>
                    </div>
                    <div className="rounded-xl bg-amber-400/15 border border-amber-300/50 py-2 px-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">Reward</p>
                      <p className="text-sm font-black text-amber-200 tabular-nums">+{clearStats?.bonus ?? 30} ★</p>
                    </div>
                  </div>

                  <button
                    onClick={nextLevel}
                    disabled={adBusy}
                    className="aztlan-btn-gold w-full py-3.5 rounded-full font-black text-base shadow-[0_6px_20px_rgba(245,196,67,0.4)]"
                  >
                    NEXT LEVEL →
                  </button>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 mx-auto mb-3 rounded-full bg-rose-500/20 border-2 border-rose-400/60 flex items-center justify-center">
                    <Car size={38} className="text-rose-300" />
                  </div>
                  <h2 className="text-3xl font-black text-white tracking-tight">Lot Full</h2>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-300 mt-1 mb-5">Level {level}</p>
                  {!game.extraBayUsed && (
                    <button
                      onClick={() => void watchForBay()}
                      disabled={adBusy}
                      className="aztlan-btn-gold w-full py-3.5 mb-2 rounded-full font-black text-base flex items-center justify-center gap-2"
                    >
                      <Play size={16} fill="currentColor" /> +1 PARKING BAY
                    </button>
                  )}
                  <button
                    onClick={() => void restartLevel()}
                    disabled={adBusy}
                    className="w-full py-3 rounded-full bg-white/10 border border-white/20 text-white font-black text-sm hover:bg-white/15"
                  >
                    TRY AGAIN
                  </button>
                  <p className="h-4 mt-2 text-[11px] font-bold text-amber-100/90" role="status">{notice ?? ''}</p>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

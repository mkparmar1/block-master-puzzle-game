/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { motion, useAnimate } from 'motion/react';
import { DIR_STEP, Dir, Vehicle, VehicleColor } from '../traffic/types';

export const VEHICLE_PALETTE: Record<VehicleColor, { main: string; light: string; dark: string; glass: string }> = {
  red:    { main: '#EF4444', light: '#FCA5A5', dark: '#991B1B', glass: '#38BDF8' },
  blue:   { main: '#3B82F6', light: '#93C5FD', dark: '#1E40AF', glass: '#BAE6FD' },
  green:  { main: '#22C55E', light: '#86EFAC', dark: '#166534', glass: '#BAE6FD' },
  yellow: { main: '#FACC15', light: '#FEF08A', dark: '#A16207', glass: '#7DD3FC' },
  purple: { main: '#A855F7', light: '#E9D5FF', dark: '#6B21A8', glass: '#BAE6FD' },
  orange: { main: '#F97316', light: '#FDBA74', dark: '#9A3412', glass: '#BAE6FD' },
};

/** A tapped vehicle that is leaving the lot (it is no longer part of the game state) */
export interface ExitingVehicle {
  vehicle: Vehicle;
  key: string;
}

/** A blocked tap: the vehicle rolls `gap` empty cells forward, bumps the blocker and backs up */
export interface BumpEvent {
  vehicleId: number;
  blockerId: number;
  gap: number;
  /** Direction the bumping vehicle drives, so the blocker is jolted the same way */
  dir: Dir;
  nonce: number;
}

interface TrafficBoardProps {
  rows: number;
  cols: number;
  vehicles: Vehicle[];
  exiting: ExitingVehicle[];
  hintId: number | null;
  bump: BumpEvent | null;
  onTapVehicle: (vehicleId: number) => void;
  onExitDone: (key: string) => void;
}

/** Cells between the vehicle's head and the far edge of the board, plus its own length */
function cellsToLeave(v: Vehicle, rows: number, cols: number): number {
  const len = v.cells.length;
  switch (v.dir) {
    case 'R': return cols - v.col - 1 + len;
    case 'L': return v.col + len;
    case 'D': return rows - v.row - 1 + len;
    case 'U': return v.row + len;
  }
}

/** Drive-out time: short hop for cars at the edge, a little longer across the lot */
export function exitDurationSec(v: Vehicle, rows: number, cols: number): number {
  return 0.22 + cellsToLeave(v, rows, cols) * 0.045;
}

/** CSS translate (as a % of the vehicle's own box) that moves it `cells` cells along `dir` */
function forwardOffset(v: Vehicle, cells: number, dir: Dir = v.dir): { x: string; y: string } {
  const [dr, dc] = DIR_STEP[dir];
  const axisCells = new Set(v.cells.map(([r, c]) => (dr !== 0 ? r : c))).size;
  const pct = (cells / axisCells) * 100;
  return { x: `${dc * pct}%`, y: `${dr * pct}%` };
}

function boxOf(v: Vehicle, rows: number, cols: number): React.CSSProperties {
  let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
  for (const [r, c] of v.cells) {
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  }
  return {
    left: `${(minC / cols) * 100}%`,
    top: `${(minR / rows) * 100}%`,
    width: `${((maxC - minC + 1) / cols) * 100}%`,
    height: `${((maxR - minR + 1) / rows) * 100}%`,
  };
}

/** SVG rotation that turns the right-facing drawing to face `dir`, inside a box of the right shape */
function orient(dir: Dir, w: number, h: number): { viewBox: string; transform: string | undefined } {
  switch (dir) {
    case 'R': return { viewBox: `0 0 ${w} ${h}`, transform: undefined };
    case 'L': return { viewBox: `0 0 ${w} ${h}`, transform: `translate(${w} ${h}) rotate(180)` };
    case 'D': return { viewBox: `0 0 ${h} ${w}`, transform: `translate(${h} 0) rotate(90)` };
    case 'U': return { viewBox: `0 0 ${h} ${w}`, transform: `translate(0 ${w}) rotate(-90)` };
  }
}

/** Crisp top-down 3D-shaded car / van / bus in pure SVG with a bold white exit arrow, facing `vehicle.dir` */
export const VehicleGlyph: React.FC<{ vehicle: Vehicle; isHint?: boolean; isBlocked?: boolean }> = ({
  vehicle,
  isHint = false,
  isBlocked = false,
}) => {
  const pal = VEHICLE_PALETTE[vehicle.color];
  const isBus = vehicle.kind === 'bus';
  const isVan = vehicle.kind === 'van';
  const gid = `${vehicle.color}-${vehicle.kind}`;
  const w = isBus ? 300 : 200;
  const h = 100;
  const r = isBus ? 18 : isVan ? 22 : 28;
  const padX = 8;
  const padY = 12;
  const bw = w - padX * 2;
  const bh = h - padY * 2;
  const arrowX = isBus ? 156 : isVan ? 100 : 94;
  const arrowLen = isBus ? 46 : 28;
  const { viewBox, transform } = orient(vehicle.dir, w, h);

  return (
    <svg viewBox={viewBox} className="w-full h-full overflow-visible select-none" aria-hidden="true">
      <defs>
        <linearGradient id={`body-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.light} />
          <stop offset="22%" stopColor={pal.main} />
          <stop offset="100%" stopColor={pal.dark} />
        </linearGradient>
        <linearGradient id={`roof-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="28%" stopColor={pal.light} />
          <stop offset="100%" stopColor={pal.main} />
        </linearGradient>
        <linearGradient id={`glass-${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="55%" stopColor="#1E3A5F" />
          <stop offset="100%" stopColor="#0B1120" />
        </linearGradient>
      </defs>
      <g transform={transform}>
        {/* Ambient ground shadow */}
        <rect x={padX + 2} y={padY + 6} width={bw} height={bh} rx={r} fill="rgba(0,0,0,0.48)" />
        {/* Protruding rubber tires */}
        {isBus ? (
          <>
            <rect x={44} y={5} width={34} height={11} rx={4} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={44} y={h - 16} width={34} height={11} rx={4} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={86} y={5} width={30} height={11} rx={4} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={86} y={h - 16} width={30} height={11} rx={4} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={w - 72} y={5} width={34} height={11} rx={4} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={w - 72} y={h - 16} width={34} height={11} rx={4} fill="#111827" stroke="#374151" strokeWidth="1" />
          </>
        ) : (
          <>
            <rect x={32} y={5} width={32} height={12} rx={4.5} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={32} y={h - 17} width={32} height={12} rx={4.5} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={w - 64} y={5} width={32} height={12} rx={4.5} fill="#111827" stroke="#374151" strokeWidth="1" />
            <rect x={w - 64} y={h - 17} width={32} height={12} rx={4.5} fill="#111827" stroke="#374151" strokeWidth="1" />
          </>
        )}
        {/* Side mirrors */}
        <path
          d={isBus
            ? `M ${w - 30} ${padY + 1} L ${w - 20} ${padY - 5} Q ${w - 16} ${padY - 6} ${w - 17} ${padY} L ${w - 22} ${padY + 3} Z`
            : `M ${w - 58} ${padY + 1} L ${w - 53} ${padY - 6} Q ${w - 49} ${padY - 7} ${w - 48} ${padY - 1} L ${w - 50} ${padY + 3} Z`}
          fill={pal.dark}
        />
        <path
          d={isBus
            ? `M ${w - 30} ${h - padY - 1} L ${w - 20} ${h - padY + 5} Q ${w - 16} ${h - padY + 6} ${w - 17} ${h - padY} L ${w - 22} ${h - padY - 3} Z`
            : `M ${w - 58} ${h - padY - 1} L ${w - 53} ${h - padY + 6} Q ${w - 49} ${h - padY + 7} ${w - 48} ${h - padY + 1} L ${w - 50} ${h - padY - 3} Z`}
          fill={pal.dark}
        />
        {/* 3D chassis thickness rim */}
        <rect
          x={padX}
          y={padY + 2}
          width={bw}
          height={bh}
          rx={r}
          fill={pal.dark}
          stroke={isBlocked ? '#FCA5A5' : isHint ? '#5EEAD4' : 'rgba(0,0,0,0.45)'}
          strokeWidth={isHint || isBlocked ? 5.5 : 2}
        />
        {/* Main metallic painted body */}
        <rect
          x={padX}
          y={padY - 1}
          width={bw}
          height={bh}
          rx={r}
          fill={`url(#body-${gid})`}
          stroke={isHint ? '#5EEAD4' : isBlocked ? '#FECACA' : '#0F172A'}
          strokeWidth={isHint || isBlocked ? 3 : 1.4}
          strokeOpacity={isHint || isBlocked ? 1 : 0.4}
        />
        {/* Front dark grille */}
        <rect x={w - padX - 3} y={37} width={3.5} height={26} rx={1.5} fill="#0F172A" opacity="0.8" />
        {/* Windows & roof contour by vehicle kind */}
        {isBus ? (
          <>
            <rect x={28} y={padY + 3} width={226} height={8} rx={3} fill={`url(#glass-${gid})`} />
            <rect x={28} y={h - padY - 11} width={226} height={8} rx={3} fill={`url(#glass-${gid})`} />
            {[72, 118, 164, 210].map((px) => (
              <React.Fragment key={px}>
                <rect x={px} y={padY + 2} width={5} height={10} fill={pal.main} />
                <rect x={px} y={h - padY - 12} width={5} height={10} fill={pal.main} />
              </React.Fragment>
            ))}
            <path d={`M ${w - 18} ${padY + 7} Q ${w - 6} 50 ${w - 18} ${h - padY - 7} L ${w - 34} ${h - padY - 8} Q ${w - 25} 50 ${w - 34} ${padY + 8} Z`} fill={`url(#glass-${gid})`} stroke="#020617" strokeWidth="1.5" />
            <rect x={14} y={padY + 10} width={10} height={bh - 20} rx={4} fill={`url(#glass-${gid})`} />
            <rect x={26} y={padY + 10} width={230} height={bh - 20} rx={11} fill={`url(#roof-${gid})`} />
            <rect x={54} y={29} width={34} height={42} rx={6} fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x={212} y={32} width={24} height={36} rx={5} fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
          </>
        ) : isVan ? (
          <>
            <rect x={30} y={padY + 4} width={112} height={8} rx={3} fill={`url(#glass-${gid})`} />
            <rect x={30} y={h - padY - 12} width={112} height={8} rx={3} fill={`url(#glass-${gid})`} />
            <rect x={78} y={padY + 3} width={6} height={10} fill={pal.main} />
            <rect x={78} y={h - padY - 13} width={6} height={10} fill={pal.main} />
            <path d={`M ${w - 38} ${padY + 7} Q ${w - 22} 50 ${w - 38} ${h - padY - 7} L ${w - 58} ${h - padY - 10} Q ${w - 46} 50 ${w - 58} ${padY + 10} Z`} fill={`url(#glass-${gid})`} stroke="#020617" strokeWidth="1.5" />
            <rect x={16} y={padY + 11} width={12} height={bh - 22} rx={4} fill={`url(#glass-${gid})`} />
            <rect x={30} y={padY + 11} width={112} height={bh - 22} rx={10} fill={`url(#roof-${gid})`} />
            <rect x={38} y={padY + 14} width={96} height={3} rx={1.5} fill="#334155" opacity="0.7" />
            <rect x={38} y={h - padY - 17} width={96} height={3} rx={1.5} fill="#334155" opacity="0.7" />
          </>
        ) : (
          <>
            <path d={`M 48 ${padY + 5} L 136 ${padY + 5} L 128 ${padY + 13} L 56 ${padY + 13} Z`} fill={`url(#glass-${gid})`} />
            <path d={`M 48 ${h - padY - 5} L 136 ${h - padY - 5} L 128 ${h - padY - 13} L 56 ${h - padY - 13} Z`} fill={`url(#glass-${gid})`} />
            <rect x={90} y={padY + 4} width={5} height={10} fill={pal.main} />
            <rect x={90} y={h - padY - 14} width={5} height={10} fill={pal.main} />
            <path d={`M 150 ${padY + 7} Q 168 50 150 ${h - padY - 7} L 127 ${h - padY - 13} Q 140 50 127 ${padY + 13} Z`} fill={`url(#glass-${gid})`} stroke="#020617" strokeWidth="1.5" />
            <path d={`M 36 ${padY + 11} Q 25 50 36 ${h - padY - 11} L 55 ${h - padY - 15} Q 46 50 55 ${padY + 15} Z`} fill={`url(#glass-${gid})`} stroke="#020617" strokeWidth="1.2" />
            <rect x={55} y={padY + 14} width={74} height={bh - 28} rx={12} fill={`url(#roof-${gid})`} />
            <rect x={63} y={padY + 18} width={58} height={9} rx={4.5} fill="#FFFFFF" opacity="0.28" />
          </>
        )}
        {/* Headlights & taillights */}
        <path d={`M ${w - 13} 22 Q ${w - 7} 26 ${w - 9} 33 L ${w - 15} 31 Z`} fill="#FEF9C3" />
        <path d={`M ${w - 13} ${h - 22} Q ${w - 7} ${h - 26} ${w - 9} ${h - 33} L ${w - 15} ${h - 31} Z`} fill="#FEF9C3" />
        <rect x={padX + 1} y={20} width={5} height={15} rx={2.5} fill="#FF3B30" />
        <rect x={padX + 1} y={h - 35} width={5} height={15} rx={2.5} fill="#FF3B30" />
        {/* Embossed bold white exit arrow */}
        <g transform={`translate(${arrowX}, 49)`}>
          <g transform="translate(0, 2)" opacity="0.45">
            <line x1={-arrowLen} y1={0} x2={arrowLen - 12} y2={0} stroke="#0F172A" strokeWidth={11} strokeLinecap="round" />
            <polygon points={`${arrowLen + 4},0 ${arrowLen - 16},-15 ${arrowLen - 16},15`} fill="#0F172A" />
          </g>
          <line x1={-arrowLen} y1={0} x2={arrowLen - 12} y2={0} stroke="#FFFFFF" strokeWidth={10.5} strokeLinecap="round" />
          <polygon
            points={`${arrowLen + 4},0 ${arrowLen - 16},-15 ${arrowLen - 16},15`}
            fill="#FFFFFF"
            stroke={pal.dark}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </svg>
  );
};

const ParkedVehicle: React.FC<{
  vehicle: Vehicle;
  rows: number;
  cols: number;
  isHint: boolean;
  bump: BumpEvent | null;
  onTap: (id: number) => void;
}> = React.memo(({ vehicle, rows, cols, isHint, bump, onTap }) => {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const isBumping = bump?.vehicleId === vehicle.id;
  const isBlocker = bump?.blockerId === vehicle.id;

  // Roll forward to the blocker, knock into it, roll back
  useEffect(() => {
    if (!isBumping || !bump || !scope.current) return;
    const hit = forwardOffset(vehicle, bump.gap + 0.12);
    const dur = 0.24 + bump.gap * 0.05;
    void animate(
      scope.current,
      { x: ['0%', hit.x, '0%'], y: ['0%', hit.y, '0%'] },
      { duration: dur * 2, times: [0, 0.45, 1], ease: ['easeIn', 'easeOut'] },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bump?.nonce]);

  // The blocker gets a small jolt when it is hit
  useEffect(() => {
    if (!isBlocker || !bump || !scope.current) return;
    const delay = (0.24 + bump.gap * 0.05) * 0.9;
    const jolt = forwardOffset(vehicle, 0.08, bump.dir);
    void animate(
      scope.current,
      { x: ['0%', jolt.x, '0%'], y: ['0%', jolt.y, '0%'] },
      { duration: 0.22, delay },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bump?.nonce]);

  return (
    <motion.button
      type="button"
      onClick={() => onTap(vehicle.id)}
      initial={{ scale: 0.85, opacity: 0 }}
      animate={isHint ? { scale: [1, 1.06, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
      transition={isHint ? { duration: 0.9, repeat: Infinity } : { duration: 0.2 }}
      aria-label={`${vehicle.color} ${vehicle.kind} pointing ${vehicle.dir}`}
      className={`absolute cursor-pointer ${rows >= 14 || cols >= 14 ? 'p-[0.5px]' : 'p-[3px]'}`}
      style={{ ...boxOf(vehicle, rows, cols), zIndex: isHint || isBumping ? 20 : 10 }}
    >
      <div
        ref={scope}
        className="w-full h-full"
        style={{ filter: isHint ? 'drop-shadow(0 0 8px rgba(94,234,212,0.95))' : undefined }}
      >
        <VehicleGlyph vehicle={vehicle} isHint={isHint} isBlocked={isBumping || isBlocker} />
      </div>
    </motion.button>
  );
});

/** A vehicle driving off the board: accelerates out along its arrow and is clipped by the lot edge */
const LeavingVehicle: React.FC<{
  item: ExitingVehicle;
  rows: number;
  cols: number;
  onDone: (key: string) => void;
}> = ({ item, rows, cols, onDone }) => {
  const v = item.vehicle;
  const out = forwardOffset(v, cellsToLeave(v, rows, cols) + 0.3);
  return (
    <motion.div
      className={`absolute pointer-events-none ${rows >= 14 || cols >= 14 ? 'p-[0.5px]' : 'p-[3px]'}`}
      style={{ ...boxOf(v, rows, cols), zIndex: 30, filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.45))' }}
      initial={{ x: '0%', y: '0%' }}
      animate={{ x: out.x, y: out.y }}
      transition={{ duration: exitDurationSec(v, rows, cols), ease: [0.45, 0, 0.9, 0.6] }}
      onAnimationComplete={() => onDone(item.key)}
    >
      <VehicleGlyph vehicle={v} />
    </motion.div>
  );
};

export const TrafficBoard: React.FC<TrafficBoardProps> = ({
  rows,
  cols,
  vehicles,
  exiting,
  hintId,
  bump,
  onTapVehicle,
  onExitDone,
}) => {
  return (
    /* Outer yellow/black parking curb hazard border */
    <div
      className="relative w-full aspect-square rounded-[18px] p-[7px] select-none"
      style={{
        background:
          'repeating-linear-gradient(135deg, #F5B82E 0px, #F5B82E 10px, #1F242D 10px, #1F242D 20px)',
        border: '2px solid #D4A14E',
        boxShadow: '0 10px 28px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.25)',
      }}
    >
      {/* Concrete sidewalk rim */}
      <div
        className="relative w-full h-full rounded-[12px] p-[4px] overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #9CA3AF 0%, #6B7280 100%)',
          boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.45)',
        }}
      >
        <div className="pointer-events-none absolute top-[1px] left-1/2 -translate-x-1/2 text-[7px] font-black tracking-[0.35em] text-amber-300/85 z-20">
          ▲ EXIT ▲
        </div>
        <div className="pointer-events-none absolute bottom-[1px] left-1/2 -translate-x-1/2 text-[7px] font-black tracking-[0.35em] text-amber-300/85 z-20">
          ▼ EXIT ▼
        </div>
        {/* Asphalt parking lot deck; overflow-hidden clips vehicles as they drive off */}
        <div
          className="relative w-full h-full rounded-[9px] overflow-hidden"
          style={{
            backgroundColor: '#2D333D',
            backgroundImage: [
              'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.24) 100%)',
              'repeating-linear-gradient(45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 2px, transparent 2px, transparent 4px)',
              'linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px)',
              'linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)',
            ].join(', '),
            backgroundSize: `100% 100%, 100% 100%, ${100 / cols}% ${100 / rows}%, ${100 / cols}% ${100 / rows}%`,
            boxShadow: 'inset 0 4px 16px rgba(0,0,0,0.55)',
          }}
        >
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span
              className="font-black tracking-tighter select-none"
              style={{ fontSize: '42%', color: 'rgba(255,255,255,0.045)', lineHeight: 1 }}
            >
              P
            </span>
          </div>
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2"
            style={{ width: 0, borderLeft: '1.5px dashed rgba(250,204,21,0.28)' }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2"
            style={{ height: 0, borderTop: '1.5px dashed rgba(250,204,21,0.28)' }}
          />
          {vehicles.map((v) => (
            <ParkedVehicle
              key={v.id}
              vehicle={v}
              rows={rows}
              cols={cols}
              isHint={hintId === v.id}
              bump={bump && (bump.vehicleId === v.id || bump.blockerId === v.id) ? bump : null}
              onTap={onTapVehicle}
            />
          ))}
          {exiting.map((item) => (
            <LeavingVehicle key={item.key} item={item} rows={rows} cols={cols} onDone={onExitDone} />
          ))}
        </div>
      </div>
    </div>
  );
};

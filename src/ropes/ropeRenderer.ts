/**
 * Pure Canvas 2D 3D Rope Rendering & Elastic Cubic Bezier Physics Engine.
 * Decoupled from React state so dragging and snapping run at 60 FPS with zero re-renders.
 */

import { isRopeClear, isRopePinned, Rope, RopeMove } from './game';

export interface RopePalette {
  main: string;
  light: string;
  dark: string;
  sheen: string;
}

export const ROPE_PALETTES: RopePalette[] = [
  { main: '#E53935', light: '#FF8A80', dark: '#8E0000', sheen: '#FFCDD2' }, // Ruby Red
  { main: '#3B82F6', light: '#93C5FD', dark: '#1D4ED8', sheen: '#DBEAFE' }, // Sapphire Blue
  { main: '#22C55E', light: '#86EFAC', dark: '#15803D', sheen: '#DCFCE7' }, // Emerald Green
  { main: '#F97316', light: '#FDBA74', dark: '#C2410C', sheen: '#FFEDD5' }, // Tangerine
  { main: '#A855F7', light: '#D8B4FE', dark: '#6B21A8', sheen: '#F3E8FF' }, // Amethyst
  { main: '#06B6D4', light: '#67E8F9', dark: '#0E7490', sheen: '#CFFAFE' }, // Turquoise
  { main: '#EAB308', light: '#FEF08A', dark: '#A16207', sheen: '#FEF9C3' }, // Gold
];

/** Cached offscreen 3D braided rope pattern tiles keyed by palette index */
const braidTileCache = new Map<number, HTMLCanvasElement>();

/**
 * Procedurally generates a seamless, high-DPI 3D braided rope tile.
 * Draws interlocking diagonal woven fiber pods with pillowed 3D shading,
 * micro-fiber striations, and cylindrical top-to-bottom lighting.
 */
function getBraidedRopeTile(palIndex: number, palette: RopePalette): HTMLCanvasElement {
  const cached = braidTileCache.get(palIndex);
  if (cached) return cached;

  const tileW = 128;
  const tileH = 64;
  const off = document.createElement('canvas');
  off.width = tileW;
  off.height = tileH;
  const c = off.getContext('2d')!;

  // 1. Base cylindrical cord under-fill (ensures zero transparent gaps between pods)
  const baseGrad = c.createLinearGradient(0, 0, 0, tileH);
  baseGrad.addColorStop(0, palette.light);
  baseGrad.addColorStop(0.28, palette.main);
  baseGrad.addColorStop(0.75, palette.dark);
  baseGrad.addColorStop(1, '#1A0E14');
  c.fillStyle = baseGrad;
  c.fillRect(0, 0, tileW, tileH);

  // 2. Interlocking diagonal woven braid pods (tiled seamlessly across X)
  const period = 32;
  const podLen = 22;
  const podThick = 15;

  const drawPod = (cx: number, cy: number, angle: number, rowShade: number) => {
    c.save();
    c.translate(cx, cy);
    c.rotate(angle);

    // Shadow crease underneath each overlapping strand pod
    c.beginPath();
    c.ellipse(0, 0, podLen * 0.54, podThick * 0.56, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(10, 5, 12, 0.42)';
    c.fill();

    // 3D pillowed pod body
    const pg = c.createLinearGradient(-podLen * 0.4, -podThick * 0.5, podLen * 0.4, podThick * 0.5);
    pg.addColorStop(0, palette.dark);
    pg.addColorStop(0.28, palette.main);
    pg.addColorStop(0.52, rowShade > 0.7 ? palette.sheen : palette.light);
    pg.addColorStop(0.82, palette.main);
    pg.addColorStop(1, palette.dark);

    c.beginPath();
    c.ellipse(0, 0, podLen * 0.48, podThick * 0.46, 0, 0, Math.PI * 2);
    c.fillStyle = pg;
    c.fill();

    // Fine twisted fiber striations inside the pod
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    c.lineWidth = 1.1;
    for (let f = -4; f <= 4; f += 2.6) {
      c.beginPath();
      c.moveTo(-podLen * 0.5, f);
      c.lineTo(podLen * 0.5, f * 0.85);
      c.stroke();
    }
    c.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    for (let f = -2.7; f <= 3; f += 2.6) {
      c.beginPath();
      c.moveTo(-podLen * 0.5, f);
      c.lineTo(podLen * 0.5, f * 0.85);
      c.stroke();
    }
    c.restore();

    c.restore();
  };

  // Draw interleaved diagonal strands across 3 rows (top, middle, bottom)
  for (let x = -period; x <= tileW + period; x += period) {
    drawPod(x, tileH * 0.24, 0.58, 0.95);
    drawPod(x + period * 0.5, tileH * 0.24, -0.58, 0.95);
    drawPod(x + period * 0.5, tileH * 0.5, 0.58, 0.82);
    drawPod(x, tileH * 0.5, -0.58, 0.82);
    drawPod(x, tileH * 0.76, 0.58, 0.45);
    drawPod(x + period * 0.5, tileH * 0.76, -0.58, 0.45);
  }

  // 3. Cylindrical directional lighting pass (bright upper crest, shaded lower belly)
  const cyl = c.createLinearGradient(0, 0, 0, tileH);
  cyl.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  cyl.addColorStop(0.22, 'rgba(255, 255, 255, 0.12)');
  cyl.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  cyl.addColorStop(0.85, 'rgba(0, 0, 0, 0.34)');
  cyl.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
  c.fillStyle = cyl;
  c.fillRect(0, 0, tileW, tileH);

  braidTileCache.set(palIndex, off);
  return off;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface RopeSpringState {
  end0: Vec2;
  end1: Vec2;
  vel0: Vec2;
  vel1: Vec2;
  sagOffset: number;
  sagVel: number;
}

export interface DragState {
  ropeId: number;
  end: 0 | 1;
  pos: Vec2;
  hoveredHole: number | null;
}

export interface RenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  rows: number;
  cols: number;
  ropes: Rope[];
  springs: Map<number, RopeSpringState>;
  drag: DragState | null;
  held: { rope: number; end: 0 | 1 } | null;
  hint: RopeMove | null;
  shake: { ropeId: number; until: number } | null;
  now: number;
}

export interface BoardMetrics {
  boardX: number;
  boardY: number;
  boardW: number;
  boardH: number;
  cell: number;
  pad: number;
  holeRadius: number;
  ropeWidth: number;
}

export function computeBoardMetrics(width: number, height: number, rows: number, cols: number): BoardMetrics {
  const outerPad = Math.min(width, height) * 0.03;
  const availW = Math.max(120, width - outerPad * 2);
  const availH = Math.max(120, height - outerPad * 2);
  const cell = Math.min(availW / (cols + 0.35), availH / (rows + 0.35));
  const pad = cell * 0.175;
  const boardW = cols * cell + pad * 2;
  const boardH = rows * cell + pad * 2;
  const boardX = (width - boardW) / 2;
  const boardY = (height - boardH) / 2;
  return {
    boardX,
    boardY,
    boardW,
    boardH,
    cell,
    pad,
    holeRadius: cell * 0.27,
    ropeWidth: Math.max(13, cell * 0.22),
  };
}

export function holeCenter(hole: number, cols: number, m: BoardMetrics): Vec2 {
  const col = hole % cols;
  const row = Math.floor(hole / cols);
  return {
    x: m.boardX + m.pad + col * m.cell + m.cell / 2,
    y: m.boardY + m.pad + row * m.cell + m.cell / 2,
  };
}

/** Line-segment intersection point in 2D for crossing shadow rendering */
function segmentIntersection(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 | null {
  const dax = a2.x - a1.x;
  const day = a2.y - a1.y;
  const dbx = b2.x - b1.x;
  const dby = b2.y - b1.y;
  const denom = dax * dby - day * dbx;
  if (Math.abs(denom) < 1e-4) return null;
  const t = ((b1.x - a1.x) * dby - (b1.y - a1.y) * dbx) / denom;
  const u = ((b1.x - a1.x) * day - (b1.y - a1.y) * dax) / denom;
  if (t >= 0.04 && t <= 0.96 && u >= 0.04 && u <= 0.96) {
    return { x: a1.x + t * dax, y: a1.y + t * day };
  }
  return null;
}

/** Step damped springs toward target hole positions; returns true if still moving */
export function stepRopeSprings(
  ropes: Rope[],
  cols: number,
  m: BoardMetrics,
  springs: Map<number, RopeSpringState>,
  drag: DragState | null,
  dtSec: number,
): boolean {
  const dt = Math.min(0.033, Math.max(0.004, dtSec));
  const stiffness = 260;
  const damping = 22;
  let active = false;

  const liveIds = new Set(ropes.map((r) => r.id));
  for (const id of springs.keys()) {
    if (!liveIds.has(id)) springs.delete(id);
  }

  for (const rope of ropes) {
    const t0 = drag && drag.ropeId === rope.id && drag.end === 0 ? drag.pos : holeCenter(rope.ends[0], cols, m);
    const t1 = drag && drag.ropeId === rope.id && drag.end === 1 ? drag.pos : holeCenter(rope.ends[1], cols, m);

    let s = springs.get(rope.id);
    if (!s) {
      s = {
        end0: { ...t0 },
        end1: { ...t1 },
        vel0: { x: 0, y: 0 },
        vel1: { x: 0, y: 0 },
        sagOffset: 0,
        sagVel: 0,
      };
      springs.set(rope.id, s);
      continue;
    }

    const stepAxis = (pos: number, vel: number, target: number): [number, number, boolean] => {
      const disp = target - pos;
      const accel = disp * stiffness - vel * damping;
      const nextVel = vel + accel * dt;
      const nextPos = pos + nextVel * dt;
      if (Math.abs(disp) < 0.35 && Math.abs(nextVel) < 1.5) {
        return [target, 0, false];
      }
      return [nextPos, nextVel, true];
    };

    const [x0, vx0, m0x] = stepAxis(s.end0.x, s.vel0.x, t0.x);
    const [y0, vy0, m0y] = stepAxis(s.end0.y, s.vel0.y, t0.y);
    const [x1, vx1, m1x] = stepAxis(s.end1.x, s.vel1.x, t1.x);
    const [y1, vy1, m1y] = stepAxis(s.end1.y, s.vel1.y, t1.y);

    s.end0.x = x0;
    s.end0.y = y0;
    s.vel0.x = vx0;
    s.vel0.y = vy0;
    s.end1.x = x1;
    s.end1.y = y1;
    s.vel1.x = vx1;
    s.vel1.y = vy1;

    const targetSag = drag && drag.ropeId === rope.id ? -m.cell * 0.08 : 0;
    const [nextSag, nextSagVel, mSag] = stepAxis(s.sagOffset, s.sagVel, targetSag);
    s.sagOffset = nextSag;
    s.sagVel = nextSagVel;

    if (m0x || m0y || m1x || m1y || mSag) active = true;
  }

  return active;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Warm neutral tactile puzzle board with recessed circular peg holes */
function drawBoard(
  ctx: CanvasRenderingContext2D,
  rows: number,
  cols: number,
  m: BoardMetrics,
  ropes: Rope[],
  held: { rope: number; end: 0 | 1 } | null,
  drag: DragState | null,
  hint: RopeMove | null,
  now: number,
): void {
  const { boardX, boardY, boardW, boardH, holeRadius } = m;
  const radius = Math.min(28, m.cell * 0.34);

  // Outer board drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, boardX, boardY, boardW, boardH, radius);
  ctx.fillStyle = '#C9BBA8';
  ctx.fill();
  ctx.restore();

  // Warm neutral board surface gradient (soft stone/sandstone)
  const boardGrad = ctx.createLinearGradient(boardX, boardY, boardX, boardY + boardH);
  boardGrad.addColorStop(0, '#EFE6D8');
  boardGrad.addColorStop(0.5, '#E4D8C6');
  boardGrad.addColorStop(1, '#D1C1AA');
  drawRoundedRect(ctx, boardX, boardY, boardW, boardH, radius);
  ctx.fillStyle = boardGrad;
  ctx.fill();

  // Subtle top bevel highlight & bottom lip
  ctx.save();
  drawRoundedRect(ctx, boardX + 1.5, boardY + 1.5, boardW - 3, boardH - 3, radius - 1.5);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(ctx, boardX, boardY, boardW, boardH, radius);
  ctx.strokeStyle = '#9E8B73';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Subtle dot/grain texture across board
  ctx.save();
  drawRoundedRect(ctx, boardX, boardY, boardW, boardH, radius);
  ctx.clip();
  ctx.fillStyle = 'rgba(110, 88, 62, 0.045)';
  const step = Math.max(12, m.cell * 0.22);
  for (let gx = boardX + step * 0.5; gx < boardX + boardW; gx += step) {
    for (let gy = boardY + step * 0.5; gy < boardY + boardH; gy += step) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }
  ctx.restore();

  const used = new Set(ropes.flatMap((r) => r.ends));
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

  // Peg holes with deep inner shadow
  for (let hole = 0; hole < rows * cols; hole++) {
    const c = holeCenter(hole, cols, m);
    const free = !used.has(hole);
    const isHintTarget = hint?.to === hole;
    const isHovered = drag?.hoveredHole === hole && free;

    // Outer recessed rim
    ctx.beginPath();
    ctx.arc(c.x, c.y, holeRadius + 3, 0, Math.PI * 2);
    ctx.fillStyle = isHintTarget
      ? `rgba(20, 184, 166, ${0.45 + pulse * 0.45})`
      : isHovered
      ? 'rgba(245, 158, 11, 0.75)'
      : held && free
      ? 'rgba(217, 119, 6, 0.35)'
      : 'rgba(140, 120, 96, 0.45)';
    ctx.fill();

    // Inner hole cavity gradient
    const holeGrad = ctx.createRadialGradient(c.x, c.y - holeRadius * 0.25, holeRadius * 0.15, c.x, c.y, holeRadius);
    holeGrad.addColorStop(0, '#29211B');
    holeGrad.addColorStop(0.7, '#3D3229');
    holeGrad.addColorStop(1, '#58493C');
    ctx.beginPath();
    ctx.arc(c.x, c.y, holeRadius, 0, Math.PI * 2);
    ctx.fillStyle = holeGrad;
    ctx.fill();

    // Bottom inner lip highlight (light catching lower rim of socket)
    ctx.beginPath();
    ctx.arc(c.x, c.y, holeRadius - 0.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.48)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (isHovered || isHintTarget) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, holeRadius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = isHintTarget ? '#14B8A6' : '#F59E0B';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

/** Cubic Bezier control points matching game.ts canonical centerline */
function ropeCubicPoints(p0: Vec2, p1: Vec2, m: BoardMetrics, sagOffset: number): [Vec2, Vec2] {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const dist = Math.hypot(dx, dy);
  const sag = Math.max(m.cell * 0.04, Math.min(m.cell * 0.34, dist * 0.1)) + sagOffset;
  return [
    { x: p0.x + dx * 0.32, y: p0.y + dy * 0.32 + sag },
    { x: p0.x + dx * 0.68, y: p0.y + dy * 0.68 + sag },
  ];
}

function evalCubic(p0: Vec2, c1: Vec2, c2: Vec2, p1: Vec2, t: number): { x: number; y: number; tx: number; ty: number } {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const x = mt2 * mt * p0.x + 3 * mt2 * t * c1.x + 3 * mt * t2 * c2.x + t2 * t * p1.x;
  const y = mt2 * mt * p0.y + 3 * mt2 * t * c1.y + 3 * mt * t2 * c2.y + t2 * t * p1.y;
  const tx = 3 * mt2 * (c1.x - p0.x) + 6 * mt * t * (c2.x - c1.x) + 3 * t2 * (p1.x - c2.x);
  const ty = 3 * mt2 * (c1.y - p0.y) + 6 * mt * t * (c2.y - c1.y) + 3 * t2 * (p1.y - c2.y);
  return { x, y, tx, ty };
}

/** Draws a single 3D braided rope with glossy grommet connectors and crossing shadows */
function drawSingleRope(
  ctx: CanvasRenderingContext2D,
  rope: Rope,
  p0: Vec2,
  p1: Vec2,
  c1: Vec2,
  c2: Vec2,
  palIndex: number,
  palette: RopePalette,
  m: BoardMetrics,
  isPinned: boolean,
  isClear: boolean,
  heldEnd: 0 | 1 | null,
  hintEnd: 0 | 1 | null,
  aboveCrossings: Vec2[],
  shakeOffsetX: number,
  now: number,
): void {
  const rw = m.ropeWidth;
  const isLifted = heldEnd !== null;
  const liftY = isLifted ? -4 : 0;

  ctx.save();
  if (shakeOffsetX !== 0) ctx.translate(shakeOffsetX, 0);

  // 1. Draw glossy circular end connectors FIRST so the rope emerges from their center holes
  const endpoints: [Vec2, 0 | 1][] = [
    [{ x: p0.x, y: p0.y + liftY }, 0],
    [{ x: p1.x, y: p1.y + liftY }, 1],
  ];
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);

  for (const [ep, endIdx] of endpoints) {
    const active = heldEnd === endIdx;
    const hinted = hintEnd === endIdx;
    const pinR = active ? m.holeRadius * 1.12 : m.holeRadius * 0.94;

    // Soft outer contact shadow
    ctx.beginPath();
    ctx.arc(ep.x, ep.y + (active ? 8 : 3.5), pinR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fill();

    // Status ring (hint / active / untangled)
    if (hinted || active || isClear) {
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, pinR + (hinted ? 4 + pulse * 3 : 3.5), 0, Math.PI * 2);
      ctx.fillStyle = hinted ? '#2DD4BF' : active ? '#FFFFFF' : '#4ADE80';
      ctx.fill();
    }

    // Polished 3D colored grommet disc
    const capGrad = ctx.createRadialGradient(ep.x - pinR * 0.28, ep.y - pinR * 0.3, pinR * 0.12, ep.x, ep.y, pinR);
    capGrad.addColorStop(0, palette.light);
    capGrad.addColorStop(0.55, palette.main);
    capGrad.addColorStop(1, palette.dark);
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, pinR, 0, Math.PI * 2);
    ctx.fillStyle = capGrad;
    ctx.fill();

    // Glossy specular crescent arcs on the grommet rim
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, pinR * 0.82, Math.PI * 1.08, Math.PI * 1.48);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = Math.max(2, pinR * 0.12);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ep.x, ep.y, pinR * 0.82, Math.PI * 0.16, Math.PI * 0.36);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = Math.max(1.5, pinR * 0.09);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Inner recessed socket hole where the rope threads into the connector
    const holeR = rw * 0.56;
    const innerGrad = ctx.createRadialGradient(ep.x, ep.y - holeR * 0.2, holeR * 0.1, ep.x, ep.y, holeR);
    innerGrad.addColorStop(0, '#0D080A');
    innerGrad.addColorStop(0.75, palette.dark);
    innerGrad.addColorStop(1, palette.main);
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, holeR, 0, Math.PI * 2);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    // Subtle red lock dot on pinned endpoints
    if (isPinned) {
      ctx.beginPath();
      ctx.arc(ep.x + pinR * 0.58, ep.y - pinR * 0.58, Math.max(3, pinR * 0.18), 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // 2. Soft ambient shadow beneath the curved rope
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y + (isLifted ? 11 : 6));
  ctx.bezierCurveTo(c1.x, c1.y + (isLifted ? 14 : 8), c2.x, c2.y + (isLifted ? 14 : 8), p1.x, p1.y + (isLifted ? 11 : 6));
  ctx.strokeStyle = isLifted ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.24)';
  ctx.lineWidth = rw * 1.02;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // 3. Stamp procedural 3D braided rope slices along the cubic Bezier curve
  const tile = getBraidedRopeTile(palIndex, palette);
  const approxDist = Math.hypot(p1.x - p0.x, p1.y - p0.y) * 1.08;
  const sliceStep = 3.2;
  const totalSamples = Math.max(16, Math.min(180, Math.ceil(approxDist / sliceStep)));
  const tileScale = rw / tile.height;
  const worldTileW = tile.width * tileScale;

  let prevPt = evalCubic(p0, c1, c2, p1, 0);
  let arcLen = 0;

  for (let i = 0; i < totalSamples; i++) {
    const tMid = (i + 0.5) / totalSamples;
    const tNext = (i + 1) / totalSamples;
    const curPt = evalCubic(p0, c1, c2, p1, tMid);
    const nextPt = evalCubic(p0, c1, c2, p1, tNext);
    const segLen = Math.hypot(nextPt.x - prevPt.x, nextPt.y - prevPt.y);
    const angle = Math.atan2(curPt.ty, curPt.tx);

    // Source X wraps seamlessly across the procedural braid tile (split draw if wrapping past tileW)
    const needW = Math.max(2, (segLen / worldTileW) * tile.width + 1.5);
    const u = ((arcLen % worldTileW) / worldTileW) * tile.width;

    ctx.save();
    ctx.translate(curPt.x, curPt.y + liftY);
    ctx.rotate(angle);
    if (u + needW <= tile.width) {
      ctx.drawImage(tile, u, 0, needW, tile.height, -segLen * 0.6, -rw * 0.5, segLen * 1.25, rw);
    } else {
      const part1 = tile.width - u;
      const part2 = needW - part1;
      const frac1 = part1 / needW;
      const drawW = segLen * 1.25;
      ctx.drawImage(tile, u, 0, part1, tile.height, -segLen * 0.6, -rw * 0.5, drawW * frac1 + 0.5, rw);
      ctx.drawImage(tile, 0, 0, part2, tile.height, -segLen * 0.6 + drawW * frac1, -rw * 0.5, drawW * (1 - frac1) + 0.5, rw);
    }
    ctx.restore();

    arcLen += segLen;
    prevPt = nextPt;
  }

  // Rounded rope end-tucks inside both connector sockets
  for (const [ep] of endpoints) {
    ctx.beginPath();
    ctx.arc(ep.x, ep.y + liftY * 0.25, rw * 0.44, 0, Math.PI * 2);
    const endShade = ctx.createRadialGradient(ep.x, ep.y, rw * 0.08, ep.x, ep.y, rw * 0.48);
    endShade.addColorStop(0, 'rgba(0,0,0,0)');
    endShade.addColorStop(1, 'rgba(10,5,12,0.52)');
    ctx.fillStyle = endShade;
    ctx.fill();
  }

  // 4. Localized crossing contact shadows from ropes passing ABOVE this rope
  if (aboveCrossings.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y + liftY);
    ctx.bezierCurveTo(c1.x, c1.y + liftY, c2.x, c2.y + liftY, p1.x, p1.y + liftY);
    ctx.lineWidth = rw;
    ctx.lineCap = 'round';
    for (const cross of aboveCrossings) {
      const sh = ctx.createRadialGradient(cross.x, cross.y + liftY, rw * 0.12, cross.x, cross.y + liftY, rw * 1.45);
      sh.addColorStop(0, 'rgba(8, 3, 14, 0.72)');
      sh.addColorStop(0.55, 'rgba(8, 3, 14, 0.34)');
      sh.addColorStop(1, 'rgba(8, 3, 14, 0)');
      ctx.strokeStyle = sh;
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function renderRopeScene(params: RenderParams): void {
  const { ctx, width, height, rows, cols, ropes, springs, drag, held, hint, shake, now } = params;
  ctx.clearRect(0, 0, width, height);

  const m = computeBoardMetrics(width, height, rows, cols);
  drawBoard(ctx, rows, cols, m, ropes, held, drag, hint, now);

  // Precompute current endpoints & cubic control points for all ropes in layer order (bottom -> top)
  const ropeGeoms = ropes.map((rope) => {
    const s = springs.get(rope.id);
    const p0 = s ? s.end0 : holeCenter(rope.ends[0], cols, m);
    const p1 = s ? s.end1 : holeCenter(rope.ends[1], cols, m);
    const [c1, c2] = ropeCubicPoints(p0, p1, m, s?.sagOffset ?? 0);
    return { rope, p0, p1, c1, c2 };
  });

  for (let i = 0; i < ropeGeoms.length; i++) {
    const g = ropeGeoms[i];
    const aboveCrossings: Vec2[] = [];
    for (let j = i + 1; j < ropeGeoms.length; j++) {
      const upper = ropeGeoms[j];
      // Sample 6 segments along both cubic curves so crossing shadows align to the visible curved paths
      const SAMPLES = 6;
      for (let a = 0; a < SAMPLES; a++) {
        const a0 = evalCubic(g.p0, g.c1, g.c2, g.p1, a / SAMPLES);
        const a1 = evalCubic(g.p0, g.c1, g.c2, g.p1, (a + 1) / SAMPLES);
        for (let b = 0; b < SAMPLES; b++) {
          const b0 = evalCubic(upper.p0, upper.c1, upper.c2, upper.p1, b / SAMPLES);
          const b1 = evalCubic(upper.p0, upper.c1, upper.c2, upper.p1, (b + 1) / SAMPLES);
          const hit = segmentIntersection(a0, a1, b0, b1);
          if (hit) aboveCrossings.push(hit);
        }
      }
    }

    const palIndex = g.rope.id % ROPE_PALETTES.length;
    const pal = ROPE_PALETTES[palIndex];
    const pinned = isRopePinned(ropes, g.rope.id, cols);
    const clear = isRopeClear(ropes, g.rope.id, cols);
    const heldEnd = held?.rope === g.rope.id ? held.end : null;
    const hintEnd = hint?.rope === g.rope.id ? hint.end : null;

    let shakeX = 0;
    if (shake && shake.ropeId === g.rope.id && now < shake.until) {
      const rem = (shake.until - now) / 280;
      shakeX = Math.sin(rem * Math.PI * 5) * 6 * rem;
    }

    drawSingleRope(ctx, g.rope, g.p0, g.p1, g.c1, g.c2, palIndex, pal, m, pinned, clear, heldEnd, hintEnd, aboveCrossings, shakeX, now);
  }
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Ropes rules & geometry.
 * Both ends of every rope sit in holes of a grid. A rope's centerline follows a smooth
 * cubic Bezier curve matching the visible rendered rope. Moving a free (unpinned) rope end
 * to an empty hole updates layering (moved rope goes on top) and recalculates intersections.
 * The puzzle is won when every rope has zero intersections.
 */

export interface GridPoint {
  x: number;
  y: number;
}

export interface Rope {
  id: number;
  /** Hole indexes (row * cols + col) for [start, end] */
  ends: [number, number];
}

export interface RopeIntersection {
  otherRopeId: number;
  /** Intersection point in normalized grid coordinates */
  point: GridPoint;
}

export interface RopeAnalysis {
  id: number;
  ends: [number, number];
  coords: [GridPoint, GridPoint];
  /** Flattened centerline points in grid coordinates matching the visible cubic Bezier */
  path: GridPoint[];
  tangled: boolean;
  pinned: boolean;
  intersections: RopeIntersection[];
}

export interface BoardAnalysis {
  ropes: RopeAnalysis[];
  totalCrossings: number;
  tangledCount: number;
  untangledCount: number;
}

export interface RopeMove {
  rope: number;
  end: 0 | 1;
  to: number;
}

export interface RopeBoard {
  rows: number;
  cols: number;
  ropes: Rope[];
}

export type RopeStatus = 'playing' | 'complete' | 'over';

export interface RopeGameState extends RopeBoard {
  level: number;
  /** Total ropes at the start */
  total: number;
  par: number;
  movesLeft: number;
  movesUsed: number;
  status: RopeStatus;
  generatorVersion: number;
}

const EPS = 1e-6;
export const CURVE_SEGMENTS = 6;
const centerlineCache = new Map<number, GridPoint[]>();

export const holeToPoint = (hole: number, cols: number): GridPoint => ({
  x: hole % cols,
  y: Math.floor(hole / cols),
});

/** Canonical cubic Bezier control points in grid coordinates (matches renderer sag) */
export function ropeControlPoints(p0: GridPoint, p1: GridPoint): [GridPoint, GridPoint] {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const dist = Math.hypot(dx, dy);
  const sag = Math.max(0.04, Math.min(0.34, dist * 0.1));
  return [
    { x: p0.x + dx * 0.32, y: p0.y + dy * 0.32 + sag },
    { x: p0.x + dx * 0.68, y: p0.y + dy * 0.68 + sag },
  ];
}

/** Flattens a rope's cubic Bezier centerline into line segments in grid space (cached) */
export function buildRopeCenterline(ends: [number, number], cols: number, segments = CURVE_SEGMENTS): GridPoint[] {
  const cacheKey = segments === CURVE_SEGMENTS ? (ends[0] * 64 + ends[1]) * 16 + cols : -1;
  if (cacheKey >= 0) {
    const cached = centerlineCache.get(cacheKey);
    if (cached) return cached;
  }
  const p0 = holeToPoint(ends[0], cols);
  const p1 = holeToPoint(ends[1], cols);
  const [c1, c2] = ropeControlPoints(p0, p1);
  const pts: GridPoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    pts.push({
      x: mt2 * mt * p0.x + 3 * mt2 * t * c1.x + 3 * mt * t2 * c2.x + t2 * t * p1.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * c1.y + 3 * mt * t2 * c2.y + t2 * t * p1.y,
    });
  }
  if (cacheKey >= 0 && centerlineCache.size < 4096) {
    centerlineCache.set(cacheKey, pts);
  }
  return pts;
}

function pointOnSegment(a: GridPoint, b: GridPoint, p: GridPoint): boolean {
  return (
    p.x >= Math.min(a.x, b.x) - EPS &&
    p.x <= Math.max(a.x, b.x) + EPS &&
    p.y >= Math.min(a.y, b.y) - EPS &&
    p.y <= Math.max(a.y, b.y) + EPS
  );
}

/** Segment-segment intersection with collinear/near-parallel handling */
function intersectSegments(a1: GridPoint, a2: GridPoint, b1: GridPoint, b2: GridPoint): GridPoint | null {
  const dax = a2.x - a1.x;
  const day = a2.y - a1.y;
  const dbx = b2.x - b1.x;
  const dby = b2.y - b1.y;
  const denom = dax * dby - day * dbx;

  if (Math.abs(denom) <= 1e-7) {
    // Near-parallel / collinear: check if a midpoint or endpoint overlaps strictly inside
    const cross = (b1.x - a1.x) * day - (b1.y - a1.y) * dax;
    if (Math.abs(cross) > EPS * Math.max(1, Math.hypot(dax, day))) return null;
    if (pointOnSegment(a1, a2, b1) && pointOnSegment(a1, a2, b2)) {
      return { x: (b1.x + b2.x) / 2, y: (b1.y + b2.y) / 2 };
    }
    return null;
  }

  const t = ((b1.x - a1.x) * dby - (b1.y - a1.y) * dbx) / denom;
  const u = ((b1.x - a1.x) * day - (b1.y - a1.y) * dax) / denom;
  if (t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS) {
    return { x: a1.x + t * dax, y: a1.y + t * day };
  }
  return null;
}

function isNearEndpoint(p: GridPoint, ends: readonly [GridPoint, GridPoint]): boolean {
  return (
    Math.hypot(p.x - ends[0].x, p.y - ends[0].y) <= 0.02 ||
    Math.hypot(p.x - ends[1].x, p.y - ends[1].y) <= 0.02
  );
}

/** Finds all geometric intersections between two curved ropes, excluding shared endpoints */
export function findRopeIntersections(a: Rope, b: Rope, cols: number): GridPoint[] {
  if (a.id === b.id) return [];
  const a0 = holeToPoint(a.ends[0], cols);
  const a1 = holeToPoint(a.ends[1], cols);
  const b0 = holeToPoint(b.ends[0], cols);
  const b1 = holeToPoint(b.ends[1], cols);
  // Fast AABB rejection (accounting for max sag = 0.34)
  if (
    Math.max(a0.x, a1.x) < Math.min(b0.x, b1.x) - 0.05 ||
    Math.min(a0.x, a1.x) > Math.max(b0.x, b1.x) + 0.05 ||
    Math.max(a0.y, a1.y) + 0.35 < Math.min(b0.y, b1.y) - 0.05 ||
    Math.min(a0.y, a1.y) - 0.05 > Math.max(b0.y, b1.y) + 0.35
  ) {
    return [];
  }
  const pathA = buildRopeCenterline(a.ends, cols);
  const pathB = buildRopeCenterline(b.ends, cols);
  const endsA: [GridPoint, GridPoint] = [pathA[0], pathA[pathA.length - 1]];
  const endsB: [GridPoint, GridPoint] = [pathB[0], pathB[pathB.length - 1]];
  const sharedA = new Set(a.ends);
  const sharesHole = sharedA.has(b.ends[0]) || sharedA.has(b.ends[1]);

  const hits: GridPoint[] = [];
  for (let i = 0; i < pathA.length - 1; i++) {
    for (let j = 0; j < pathB.length - 1; j++) {
      const hit = intersectSegments(pathA[i], pathA[i + 1], pathB[j], pathB[j + 1]);
      if (!hit) continue;
      if (sharesHole && (isNearEndpoint(hit, endsA) || isNearEndpoint(hit, endsB))) continue;
      // Deduplicate hits found near shared polyline vertices
      if (!hits.some((h) => Math.hypot(h.x - hit.x, h.y - hit.y) < 0.03)) {
        hits.push(hit);
      }
    }
  }
  return hits;
}

/** True if the two curved ropes cross */
export function ropesCross(a: Rope, b: Rope, cols: number): boolean {
  return findRopeIntersections(a, b, cols).length > 0;
}

/** Full analysis of all ropes, crossing counts, tangled/untangled counts, and pinning */
export function analyzeBoard(ropes: Rope[], cols: number): BoardAnalysis {
  const paths = ropes.map((r) => buildRopeCenterline(r.ends, cols));
  const intersectionsByIdx: RopeIntersection[][] = ropes.map(() => []);
  let totalCrossings = 0;

  for (let i = 0; i < ropes.length; i++) {
    for (let j = i + 1; j < ropes.length; j++) {
      const hits = findRopeIntersections(ropes[i], ropes[j], cols);
      if (hits.length > 0) {
        totalCrossings += hits.length;
        for (const pt of hits) {
          intersectionsByIdx[i].push({ otherRopeId: ropes[j].id, point: pt });
          intersectionsByIdx[j].push({ otherRopeId: ropes[i].id, point: pt });
        }
      }
    }
  }

  const analyzed: RopeAnalysis[] = ropes.map((r, idx) => {
    const ints = intersectionsByIdx[idx];
    const tangled = ints.length > 0;
    const pinned = ints.some((it) => {
      const otherIdx = ropes.findIndex((o) => o.id === it.otherRopeId);
      return otherIdx > idx;
    });
    return {
      id: r.id,
      ends: [...r.ends],
      coords: [holeToPoint(r.ends[0], cols), holeToPoint(r.ends[1], cols)],
      path: paths[idx],
      tangled,
      pinned,
      intersections: ints,
    };
  });

  const tangledCount = analyzed.filter((r) => r.tangled).length;
  const untangledCount = analyzed.length - tangledCount;

  return {
    ropes: analyzed,
    totalCrossings,
    tangledCount,
    untangledCount,
  };
}

export function emptyHoles(board: RopeBoard): number[] {
  const used = new Set(board.ropes.flatMap((r) => r.ends));
  return Array.from({ length: board.rows * board.cols }, (_, i) => i).filter((i) => !used.has(i));
}

/** True when another rope drawn above this rope crosses it, trapping it underneath */
export function isRopePinned(ropes: Rope[], ropeId: number, cols: number): boolean {
  const idx = ropes.findIndex((r) => r.id === ropeId);
  if (idx < 0) return false;
  const target = ropes[idx];
  for (let i = idx + 1; i < ropes.length; i++) {
    if (ropesCross(target, ropes[i], cols)) return true;
  }
  return false;
}

/** True if at least two ropes on the board still cross */
export function hasAnyCrossing(ropes: Rope[], cols: number): boolean {
  for (let i = 0; i < ropes.length; i++) {
    for (let j = i + 1; j < ropes.length; j++) {
      if (ropesCross(ropes[i], ropes[j], cols)) return true;
    }
  }
  return false;
}

/** True if this rope currently has zero intersections with any other rope */
export function isRopeClear(ropes: Rope[], ropeId: number, cols: number): boolean {
  const target = ropes.find((r) => r.id === ropeId);
  if (!target) return true;
  return !ropes.some((other) => other !== target && ropesCross(target, other, cols));
}

/** Moves one end (the moved rope goes on top); all ropes stay on the board */
export function applyMove(ropes: Rope[], move: RopeMove): Rope[] {
  const moved = ropes.find((r) => r.id === move.rope)!;
  const ends: [number, number] = [...moved.ends];
  ends[move.end] = move.to;
  return [...ropes.filter((r) => r.id !== move.rope), { id: moved.id, ends }];
}

export function newGame(level: number, board: RopeBoard, par: number, spare: number, generatorVersion: number): RopeGameState {
  return {
    level,
    rows: board.rows,
    cols: board.cols,
    ropes: board.ropes.map((r) => ({ id: r.id, ends: [...r.ends] })),
    total: board.ropes.length,
    par,
    movesLeft: par + spare,
    movesUsed: 0,
    status: 'playing',
    generatorVersion,
  };
}

/** Returns the same state if the move is invalid, target hole is occupied, or rope is pinned */
export function moveEnd(state: RopeGameState, move: RopeMove): RopeGameState {
  if (
    state.status !== 'playing' ||
    move.to < 0 ||
    move.to >= state.rows * state.cols ||
    !state.ropes.some((r) => r.id === move.rope) ||
    isRopePinned(state.ropes, move.rope, state.cols) ||
    !emptyHoles(state).includes(move.to)
  ) {
    return state;
  }
  const ropes = applyMove(state.ropes, move);
  const movesLeft = state.movesLeft - 1;
  const status: RopeStatus = !hasAnyCrossing(ropes, state.cols) ? 'complete' : movesLeft <= 0 ? 'over' : 'playing';
  return { ...state, ropes, movesLeft, movesUsed: state.movesUsed + 1, status };
}

export function grantMoves(state: RopeGameState, amount = 5): RopeGameState {
  if (state.status !== 'over') return state;
  return { ...state, movesLeft: amount, status: 'playing' };
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Drawing geometry for Temple Arrows (cell units, cell centres at .5). An arrow leaving the
 * board moves like a snake: its body follows its own path, then the exit path, head first.
 * That motion is drawn as a window of the arrow's length sliding along one "track":
 * body points, then the exit path, then far enough past the edge for the tail to leave.
 */

import { Arrow, DIR_STEP } from './types';
import { exitPath, headOf } from './rules';

export interface Point { x: number; y: number }

export const centre = (r: number, c: number): Point => ({ x: c + 0.5, y: r + 0.5 });

/** Points of the arrow's body, tail first */
export const bodyPoints = (a: Arrow): Point[] => a.cells.map(([r, c]) => centre(r, c));

/** Length of the body line, in cells */
export const bodyLength = (a: Arrow) => a.cells.length - 1;

export interface Track {
  /** Body points, then a straight run from the head out past the board edge */
  points: Point[];
  /** Total track length in cells */
  length: number;
  /** How far the head travels until the whole arrow is off the board */
  travel: number;
}

export function leaveTrack(a: Arrow, size: number): Track {
  const body = bodyPoints(a);
  const head = headOf(a);
  const [dr, dc] = DIR_STEP[a.dir];
  const travel = exitPath(a, size).length + bodyLength(a) + 1.5;
  const end = centre(head[0] + dr * travel, head[1] + dc * travel);
  return { points: [...body, end], length: bodyLength(a) + travel, travel };
}

export const toPath = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' ');

/** A small chevron at the head, pointing in the arrow's direction */
export function chevron(a: Arrow, offset = 0, size = 0.26): string {
  const [r, c] = headOf(a);
  const [dr, dc] = DIR_STEP[a.dir];
  const tip = { x: c + 0.5 + dc * (0.18 + offset), y: r + 0.5 + dr * (0.18 + offset) };
  // the two back corners, perpendicular to the direction
  const back = { x: tip.x - dc * size, y: tip.y - dr * size };
  const px = -dr;
  const py = dc;
  const w = size * 0.95;
  const left = { x: back.x + px * w, y: back.y + py * w };
  const right = { x: back.x - px * w, y: back.y - py * w };
  return `M${left.x.toFixed(3)} ${left.y.toFixed(3)} L${tip.x.toFixed(3)} ${tip.y.toFixed(3)} L${right.x.toFixed(3)} ${right.y.toFixed(3)}`;
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Temple Orbs rules: sort the orbs until every tube holds one colour. */

export const TUBE_CAPACITY = 4;

/** Colour indexes, bottom of the tube first */
export type Tube = number[];
export type Move = readonly [from: number, to: number];
export type OrbStatus = 'playing' | 'complete' | 'stuck';

export interface OrbGameState {
  level: number;
  tubes: Tube[];
  /** Moves made, newest last (used by Undo) */
  history: Move[];
  undos: number;
  extraTubeUsed: boolean;
  status: OrbStatus;
  generatorVersion: number;
}

export function canMove(tubes: Tube[], from: number, to: number): boolean {
  if (from === to) return false;
  const a = tubes[from];
  const b = tubes[to];
  if (!a || !b || a.length === 0 || b.length >= TUBE_CAPACITY) return false;
  return b.length === 0 || b[b.length - 1] === a[a.length - 1];
}

/** A full tube of one colour */
export const isTubeDone = (t: Tube): boolean => t.length === TUBE_CAPACITY && t.every((c) => c === t[0]);

export const isSolved = (tubes: Tube[]): boolean => tubes.every((t) => t.length === 0 || isTubeDone(t));

export function hasAnyMove(tubes: Tube[]): boolean {
  return tubes.some((_, from) => tubes.some((__, to) => canMove(tubes, from, to)));
}

function statusOf(tubes: Tube[]): OrbStatus {
  if (isSolved(tubes)) return 'complete';
  return hasAnyMove(tubes) ? 'playing' : 'stuck';
}

function shift(tubes: Tube[], from: number, to: number): Tube[] {
  const next = tubes.map((t) => t.slice());
  next[to].push(next[from].pop()!);
  return next;
}

export function newGame(level: number, tubes: Tube[], generatorVersion: number): OrbGameState {
  return {
    level,
    tubes: tubes.map((t) => t.slice()),
    history: [],
    undos: 0,
    extraTubeUsed: false,
    status: statusOf(tubes),
    generatorVersion,
  };
}

/** Moves the top orb; returns the same state if the move is not allowed */
export function moveOrb(state: OrbGameState, from: number, to: number): OrbGameState {
  if (state.status !== 'playing' || !canMove(state.tubes, from, to)) return state;
  const tubes = shift(state.tubes, from, to);
  return { ...state, tubes, history: [...state.history, [from, to]], status: statusOf(tubes) };
}

export function undoMove(state: OrbGameState): OrbGameState {
  if (state.status === 'complete' || state.history.length === 0) return state;
  const [from, to] = state.history[state.history.length - 1];
  const tubes = shift(state.tubes, to, from);
  return { ...state, tubes, history: state.history.slice(0, -1), undos: state.undos + 1, status: statusOf(tubes) };
}

export function addExtraTube(state: OrbGameState): OrbGameState {
  if (state.extraTubeUsed || state.status === 'complete') return state;
  const tubes = [...state.tubes.map((t) => t.slice()), []];
  return { ...state, tubes, extraTubeUsed: true, status: statusOf(tubes) };
}

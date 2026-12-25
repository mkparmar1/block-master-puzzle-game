/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Temple Arrows tests. Run: npm test  (Node's built-in test runner through tsx; no extra packages)

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLevel } from './generator';
import { bandForLevel, GENERATOR_VERSION } from './config';
import { arrowShapeProblem, blockedCount, cellKey, firstBlocker, hasOverlap, isFree, occupancy } from './rules';
import { solve } from './solver';
import { createRng, hashSeed } from './rng';
import { ARROW_SAVE_VERSION, START_LIVES, fromSave, grantExtraLife, newGame, tapArrow, toSave } from './game';
import { Arrow, ArrowLevel } from './types';

const LEVELS = 500;

test('levels 1-500: valid shapes, no overlaps, solvable, at least one blocked arrow', () => {
  for (let lv = 1; lv <= LEVELS; lv++) {
    const L = generateLevel(lv);
    assert.equal(L.size, bandForLevel(lv).size, `level ${lv} size`);
    assert.ok(L.arrows.length >= 2, `level ${lv} has ${L.arrows.length} arrows`);
    for (const a of L.arrows) assert.equal(arrowShapeProblem(a, L.size), null, `level ${lv} arrow ${a.id}`);
    assert.equal(hasOverlap(L.arrows, L.size), false, `level ${lv} overlaps`);
    assert.ok(solve(L.arrows, L.size), `level ${lv} not solvable`);
    assert.ok(blockedCount(L.arrows, L.size) >= 1, `level ${lv} has no blocked arrow`);
  }
});

test('big boards (levels 501-1200, every 7th level): valid, solvable, enough blocked, saves restore', () => {
  for (let lv = 501; lv <= 1200; lv += 7) {
    const L = generateLevel(lv);
    const band = bandForLevel(lv);
    assert.equal(L.size, band.size, `level ${lv} size`);
    assert.ok(L.size >= 18, `level ${lv} is an Extreme board`);
    for (const a of L.arrows) assert.equal(arrowShapeProblem(a, L.size), null, `level ${lv} arrow ${a.id}`);
    assert.equal(hasOverlap(L.arrows, L.size), false, `level ${lv} overlaps`);
    assert.ok(solve(L.arrows, L.size), `level ${lv} not solvable`);
    assert.ok(blockedCount(L.arrows, L.size) >= 1, `level ${lv} has no blocked arrow`);
    const back = fromSave(JSON.parse(JSON.stringify(toSave(newGame(L)))));
    assert.ok(back && back.size === L.size && back.arrows.length === L.arrows.length, `level ${lv} save restores`);
  }
  assert.equal(bandForLevel(1001).size, 24);
});

test('levels 1-300 keep their boards (bands after 300 changed nothing before)', () => {
  assert.equal(bandForLevel(300).size, 12);
  assert.equal(bandForLevel(301).size, 14);
});

test('levels 1-500: reverse placement order always clears the board', () => {
  for (let lv = 1; lv <= LEVELS; lv++) {
    const L = generateLevel(lv);
    const left = [...L.arrows];
    while (left.length) {
      const a = left.pop()!;
      assert.ok(isFree(a, occupancy(left.concat(a), L.size), L.size), `level ${lv}: arrow ${a.id} blocked in reverse order`);
    }
  }
});

test('levels 1-500: identical when generated twice', () => {
  for (let lv = 1; lv <= LEVELS; lv++) {
    assert.equal(JSON.stringify(generateLevel(lv)), JSON.stringify(generateLevel(lv)), `level ${lv} differs`);
  }
});

test('seeded random numbers repeat for the same seed', () => {
  const a = createRng(hashSeed('x')), b = createRng(hashSeed('x'));
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

// A small hand-made 5x5 board:
//   row 0:  .  .  .  .  .
//   row 1:  a  a> .  B^ .     arrow 0 (a): cells (1,0)->(1,1), head (1,1) points right
//   row 2:  .  .  .  B  .     arrow 1 (B): cells (3,3)->(2,3)->(1,3), head (1,3) points up
//   row 3:  .  .  .  B  .
// Arrow 1 sits on arrow 0's exit path, so arrow 0 is blocked and arrow 1 is free.
const SMALL: ArrowLevel = {
  level: 1,
  size: 5,
  generatorVersion: GENERATOR_VERSION,
  arrows: [
    { id: 0, cells: [[1, 0], [1, 1]], dir: 'R' },
    { id: 1, cells: [[3, 3], [2, 3], [1, 3]], dir: 'U' },
  ],
};

test('blocked tap: flashes the blocker, costs a life, board unchanged', () => {
  const s = newGame(SMALL);
  assert.equal(firstBlocker(s.arrows[0], occupancy(s.arrows, 5), 5), 1);
  const { state, outcome } = tapArrow(s, 0);
  assert.equal(outcome.kind, 'blocked');
  assert.equal(outcome.kind === 'blocked' && outcome.blockerId, 1);
  assert.equal(state.lives, START_LIVES - 1);
  assert.equal(state.arrows.length, 2);
  assert.equal(state.status, 'playing');
});

test('clear tap: the arrow is removed at once; a repeat tap on it is ignored', () => {
  const s = newGame(SMALL);
  const first = tapArrow(s, 1);
  assert.equal(first.outcome.kind, 'cleared');
  assert.deepEqual(first.state.arrows.map((a) => a.id), [0]);
  assert.equal(first.state.lives, START_LIVES);
  const again = tapArrow(first.state, 1);
  assert.equal(again.outcome.kind, 'ignored');
  assert.equal(again.state, first.state);
});

test('level complete when the last arrow leaves; later taps are ignored', () => {
  let s = newGame(SMALL);
  s = tapArrow(s, 1).state;
  s = tapArrow(s, 0).state;
  assert.equal(s.status, 'complete');
  assert.equal(s.arrows.length, 0);
  assert.equal(tapArrow(s, 0).outcome.kind, 'ignored');
});

test('last life: the third blocked tap ends the level; one rewarded extra life per level', () => {
  let s = newGame(SMALL);
  for (let i = 0; i < START_LIVES; i++) s = tapArrow(s, 0).state;
  assert.equal(s.lives, 0);
  assert.equal(s.status, 'over');
  assert.equal(tapArrow(s, 1).outcome.kind, 'ignored');
  s = grantExtraLife(s);
  assert.equal(s.status, 'playing');
  assert.equal(s.lives, 1);
  s = tapArrow(s, 0).state;
  assert.equal(s.status, 'over');
  assert.equal(grantExtraLife(s).status, 'over', 'second extra life refused');
});

test('save and restore keep the exact board in progress', () => {
  let s = newGame(generateLevel(37));
  const free = s.arrows.find((a) => isFree(a, occupancy(s.arrows, s.size), s.size))!;
  s = tapArrow(s, free.id).state;
  const blocked = s.arrows.find((a) => !isFree(a, occupancy(s.arrows, s.size), s.size))!;
  s = tapArrow(s, blocked.id).state;
  const restored = fromSave(JSON.parse(JSON.stringify(toSave(s))));
  assert.ok(restored);
  assert.deepEqual(restored, s);
  assert.equal(toSave(s).saveVersion, ARROW_SAVE_VERSION);
});

test('restore uses the saved board, not the generator (a later difficulty change cannot break it)', () => {
  const s = newGame(SMALL); // not what generateLevel(1) builds
  const restored = fromSave(JSON.parse(JSON.stringify(toSave(s))))!;
  assert.deepEqual(restored.arrows, s.arrows);
  assert.notDeepEqual(restored.arrows, generateLevel(1).arrows);
});

test('broken or foreign saves are rejected, so the level just starts fresh', () => {
  const good = toSave(newGame(SMALL));
  assert.equal(fromSave(null), null);
  assert.equal(fromSave({ ...good, saveVersion: 99 }), null);
  assert.equal(fromSave({ ...good, status: 'weird' }), null);
  const overlapping = { ...good, arrows: [good.arrows[0], { ...good.arrows[0], id: 5 }] };
  assert.equal(fromSave(overlapping), null);
  const badShape = { ...good, arrows: [{ id: 0, cells: [[0, 0], [2, 2]] as [number, number][], dir: 'R' as const }] };
  assert.equal(fromSave(badShape), null);
});

test('shape rules: the head must point straight out of the body', () => {
  const bent: Arrow = { id: 0, cells: [[2, 1], [2, 2]], dir: 'U' }; // body is left of the head, head points up
  assert.notEqual(arrowShapeProblem(bent, 5), null);
  assert.equal(cellKey(2, 3, 5), 13);
});

// ---- Tap picking (small screens: nearest arrow, ignore near-ties) ----
import { PICK_MAX_DISTANCE, pickArrow } from './pick';

test('tap: a touch on any part of an arrow picks it, a touch on empty space picks nothing', () => {
  // arrow 1 runs down column 3 from row 3 to row 1; tap on its middle cell (2,3) -> centre x=3.5, y=2.5
  assert.deepEqual(pickArrow(SMALL.arrows, 3.5, 2.5), { kind: 'arrow', id: 1 });
  // tap between the two cells of arrow 0 (row 1, cols 0-1)
  assert.deepEqual(pickArrow(SMALL.arrows, 1.0, 1.5), { kind: 'arrow', id: 0 });
  // far bottom-left corner: nothing near
  assert.equal(pickArrow(SMALL.arrows, 0.3, 4.7).kind, 'none');
  assert.ok(PICK_MAX_DISTANCE < 1);
});

test('tap: two arrows almost equally near -> ignored instead of guessing', () => {
  const side: Arrow[] = [
    { id: 0, cells: [[0, 0], [1, 0]], dir: 'D' },
    { id: 1, cells: [[0, 1], [1, 1]], dir: 'D' },
  ];
  // exactly between the two vertical arrows (x = 1.0)
  assert.equal(pickArrow(side, 1.0, 0.8).kind, 'ambiguous');
  // clearly nearer the left one
  assert.deepEqual(pickArrow(side, 0.6, 0.8), { kind: 'arrow', id: 0 });
});

// ---- Resuming a session (step 3) ----
import { resumeOrStart } from './session';
import { useArrowStore } from '../store/useArrowStore';

test('resume: the saved board of the current level comes back exactly', () => {
  let s = newGame(generateLevel(12));
  s = tapArrow(s, s.arrows.find((a) => isFree(a, occupancy(s.arrows, s.size), s.size))!.id).state;
  const saved = JSON.parse(JSON.stringify(toSave(s)));
  const { state, resumed } = resumeOrStart(saved, 12, generateLevel);
  assert.equal(resumed, true);
  assert.deepEqual(state, s);
});

test('resume: a save from an older generator version still restores its own board', () => {
  const old = { ...toSave(newGame(SMALL)), generatorVersion: 1, level: 7 };
  const { state, resumed } = resumeOrStart(old, 7, generateLevel);
  assert.equal(resumed, true);
  assert.deepEqual(state.arrows, newGame(SMALL).arrows);
  assert.equal(state.generatorVersion, 1);
});

test('resume: a save for another level, a lost level or a broken save starts the level fresh', () => {
  const s = newGame(generateLevel(5));
  assert.equal(resumeOrStart(toSave(s), 6, generateLevel).resumed, false);
  assert.equal(resumeOrStart(toSave(s), 6, generateLevel).state.level, 6);
  const lost = { ...toSave(s), lives: 0, status: 'over' as const };
  const fresh = resumeOrStart(lost, 5, generateLevel);
  assert.equal(fresh.resumed, false);
  assert.equal(fresh.state.lives, START_LIVES);
  assert.equal(resumeOrStart({ junk: true }, 5, generateLevel).resumed, false);
  assert.equal(resumeOrStart(null, 5, generateLevel).resumed, false);
});

test('store: completing a level moves to the next one and drops the finished board', () => {
  const st = useArrowStore.getState();
  st.setLevel(9);
  st.saveBoard(toSave(newGame(generateLevel(9))));
  assert.ok(useArrowStore.getState().save);
  useArrowStore.getState().completeLevel();
  const after = useArrowStore.getState();
  assert.equal(after.level, 10);
  assert.ok(after.bestLevel >= 10);
  assert.equal(after.save, null);
});

test('tutorial boards: valid; step 1 clears in one tap; step 2 is blocked until the upward arrow leaves', async () => {
  const { TUTORIAL_FREE, TUTORIAL_BLOCKED } = await import('./tutorial');
  for (const L of [TUTORIAL_FREE, TUTORIAL_BLOCKED]) {
    for (const a of L.arrows) assert.equal(arrowShapeProblem(a, L.size), null, `arrow ${a.id}`);
    assert.equal(hasOverlap(L.arrows, L.size), false);
    assert.ok(solve(L.arrows, L.size));
  }
  const one = tapArrow(newGame(TUTORIAL_FREE), 0);
  assert.equal(one.state.status, 'complete');

  let g = newGame(TUTORIAL_BLOCKED);
  const blocked = tapArrow(g, 0);
  assert.equal(blocked.outcome.kind, 'blocked');
  g = tapArrow(g, 1).state;
  g = tapArrow(g, 0).state;
  assert.equal(g.status, 'complete');
});

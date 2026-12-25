/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Where a Temple Arrows session picks up. Pure function so it can be tested without React.
 * A saved board always wins over the generator, so a change to the difficulty table (or a
 * new generator version) never changes a level someone is in the middle of.
 */

import { ArrowGameState, fromSave, newGame } from './game';
import { ArrowLevel } from './types';

export function resumeOrStart(
  savedRaw: unknown,
  currentLevel: number,
  buildLevel: (level: number) => ArrowLevel,
): { state: ArrowGameState; resumed: boolean } {
  const saved = fromSave(savedRaw);
  // Only resume the level the player is on, and only while it is still being played
  // (a finished level moves on; a lost level is offered again from the start)
  if (saved && saved.level === currentLevel && saved.status === 'playing' && saved.arrows.length > 0) {
    return { state: saved, resumed: true };
  }
  return { state: newGame(buildLevel(currentLevel)), resumed: false };
}

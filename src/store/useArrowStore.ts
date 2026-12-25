/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Temple Arrows progress, saved under its own key ("block-master-arrow"), separate from the block
 * game's saves. Uses plain localStorage (written at once, not debounced), so the board in progress
 * is already saved before an ad opens or the app is closed.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ArrowSave } from '../arrow/game';

export const ARROW_FREE_HINTS = 3;

interface ArrowStoreState {
  /** Level the player is on (1-based) */
  level: number;
  /** Highest level reached */
  bestLevel: number;
  /** Not used any more (every hint is a rewarded ad); kept so older saves still load */
  hintsLeft: number;
  /** The board in progress, or null between levels */
  save: ArrowSave | null;
  tutorialSeen: boolean;
  /** Levels completed since the last interstitial (step 4) */
  levelsSinceInterstitial: number;

  saveBoard: (save: ArrowSave | null) => void;
  /** The current level was cleared: move on and drop the finished board */
  completeLevel: () => void;
  /** Jump to a level (debug builds only) */
  setLevel: (level: number) => void;
  setHintsLeft: (n: number) => void;
  markTutorialSeen: () => void;
  setLevelsSinceInterstitial: (n: number) => void;
}

export const useArrowStore = create<ArrowStoreState>()(
  persist(
    (set, get) => ({
      level: 1,
      bestLevel: 1,
      hintsLeft: ARROW_FREE_HINTS,
      save: null,
      tutorialSeen: false,
      levelsSinceInterstitial: 0,

      saveBoard: (save) => set({ save }),
      completeLevel: () => {
        const next = get().level + 1;
        set({ level: next, bestLevel: Math.max(get().bestLevel, next), save: null });
      },
      setLevel: (level) => set({ level: Math.max(1, Math.round(level)), save: null }),
      setHintsLeft: (n) => set({ hintsLeft: Math.max(0, n) }),
      markTutorialSeen: () => set({ tutorialSeen: true }),
      setLevelsSinceInterstitial: (n) => set({ levelsSinceInterstitial: Math.max(0, n) }),
    }),
    {
      name: 'block-master-arrow',
      version: 1,
      partialize: (s) => ({
        level: s.level,
        bestLevel: s.bestLevel,
        hintsLeft: s.hintsLeft,
        save: s.save,
        tutorialSeen: s.tutorialSeen,
        levelsSinceInterstitial: s.levelsSinceInterstitial,
      }),
    },
  ),
);

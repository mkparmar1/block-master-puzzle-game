/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedLocalStorage } from '../lib/debouncedStorage';
import { OrbGameState } from '../orbs/game';

interface OrbStoreState {
  level: number;
  bestLevel: number;
  saved: OrbGameState | null;
  setSaved: (state: OrbGameState | null) => void;
  advanceLevel: (clearedLevel: number) => void;
}

export const useOrbStore = create<OrbStoreState>()(
  persist(
    (set) => ({
      level: 1,
      bestLevel: 0,
      saved: null,
      setSaved: (saved) => set({ saved }),
      advanceLevel: (clearedLevel) =>
        set((s) => ({
          level: Math.max(s.level, clearedLevel + 1),
          bestLevel: Math.max(s.bestLevel, clearedLevel),
          saved: null,
        })),
    }),
    {
      name: 'block-master-orbs',
      version: 1,
      storage: createJSONStorage(() => debouncedLocalStorage),
    },
  ),
);

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedLocalStorage } from '../lib/debouncedStorage';
import { RopeGameState } from '../ropes/game';

interface RopeStoreState {
  level: number;
  bestLevel: number;
  saved: RopeGameState | null;
  setSaved: (state: RopeGameState | null) => void;
  advanceLevel: (clearedLevel: number) => void;
}

export const useRopeStore = create<RopeStoreState>()(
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
      name: 'block-master-ropes',
      version: 1,
      storage: createJSONStorage(() => debouncedLocalStorage),
    },
  ),
);

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedLocalStorage } from '../lib/debouncedStorage';
import { TrafficGameState } from '../traffic/game';

interface TrafficStoreState {
  level: number;
  bestLevel: number;
  saved: TrafficGameState | null;
  setSaved: (state: TrafficGameState | null) => void;
  advanceLevel: (clearedLevel: number) => void;
  setLevel: (level: number) => void;
}

export const useTrafficStore = create<TrafficStoreState>()(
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
      setLevel: (level) => set({ level: Math.max(1, level), saved: null }),
    }),
    {
      name: 'block-master-traffic',
      version: 1,
      storage: createJSONStorage(() => debouncedLocalStorage),
    },
  ),
);

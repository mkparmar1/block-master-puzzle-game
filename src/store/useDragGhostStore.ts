import { create } from 'zustand';

export interface GhostBlockState {
  row: number;
  col: number;
  shape: number[][];
  color: string;
  isValid: boolean;
}

interface DragGhostStore {
  ghostBlock: GhostBlockState | null;
  setGhostBlock: (ghostBlock: GhostBlockState | null) => void;
}

/**
 * Lightweight, non-persisted store for the active drag ghost preview.
 * Isolates pointer-move ghost updates so only Grid re-renders during drag
 * instead of the entire GameScreen tree.
 */
export const useDragGhostStore = create<DragGhostStore>((set) => ({
  ghostBlock: null,
  setGhostBlock: (ghostBlock) => set({ ghostBlock }),
}));

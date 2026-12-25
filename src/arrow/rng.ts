/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Seeded random numbers for Temple Arrows. The same seed always gives the same sequence,
 * on every device, so level N is the same board for everyone.
 */

/** 32-bit FNV-1a hash of a string, used to turn a seed text into a number */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export interface Rng {
  /** Float in [0, 1) */
  next(): number;
  /** Integer in [min, max], both included */
  int(min: number, max: number): number;
  /** One element of a non-empty array */
  pick<T>(items: readonly T[]): T;
  /** A shuffled copy */
  shuffle<T>(items: readonly T[]): T[];
}

/** Mulberry32: small, fast and well distributed for game use */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
    shuffle: (items) => {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

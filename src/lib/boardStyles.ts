/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CSSProperties } from 'react';

/**
 * Board styles: the frame around the grid and the look of empty cells.
 * Drawn with gradients plus small inline SVG textures (no image files, so no download size).
 */

export type BoardStyleId = 'temple' | 'stone' | 'wood' | 'ice' | 'lava' | 'neon' | 'jade' | 'royal';

export interface BoardStyle {
  id: BoardStyleId;
  title: string;
  subtitle: string;
  /** Stars to unlock; 0 = free */
  cost: number;
  frame: CSSProperties;
  emptyCell: CSSProperties;
  /** Small dot drawn in the middle of empty cells */
  dot: string;
  /** Two colours for the Themes preview chip */
  swatch: [string, string];
}

const svg = (body: string, size = 40) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>${body}</svg>`,
  )}")`;

const TEXTURES = {
  stone: svg("<path d='M0 12 L14 9 L22 16 L40 11 M6 40 L12 27 L27 30 L33 40 M27 30 L31 20' stroke='rgba(0,0,0,0.28)' stroke-width='1' fill='none'/><circle cx='8' cy='22' r='1' fill='rgba(255,255,255,0.08)'/>"),
  wood: svg("<path d='M0 6 Q20 2 40 7 M0 17 Q22 13 40 18 M0 28 Q18 24 40 29 M0 37 Q24 33 40 38' stroke='rgba(60,25,5,0.35)' stroke-width='1.2' fill='none'/><ellipse cx='26' cy='22' rx='4' ry='1.6' fill='none' stroke='rgba(60,25,5,0.35)'/>"),
  ice: svg("<path d='M4 4 L16 16 M16 4 L4 16 M10 2 V18 M2 10 H18' stroke='rgba(255,255,255,0.18)' stroke-width='0.8'/><path d='M24 26 L38 36 M30 22 L28 38' stroke='rgba(255,255,255,0.12)' stroke-width='0.8'/>"),
  lava: svg("<path d='M0 14 L10 18 L16 12 L28 20 L40 15 M6 40 L14 30 L24 34 L32 26 L40 30' stroke='rgba(251,146,60,0.55)' stroke-width='1.3' fill='none'/>"),
  neon: svg("<path d='M0 0.5 H20 M0.5 0 V20' stroke='rgba(34,211,238,0.22)' stroke-width='1'/>", 20),
  jade: svg("<path d='M0 20 Q10 10 20 20 T40 20' stroke='rgba(255,255,255,0.1)' stroke-width='1' fill='none'/><path d='M0 32 Q10 24 20 32 T40 32' stroke='rgba(0,0,0,0.15)' stroke-width='1' fill='none'/>"),
  royal: svg("<path d='M20 4 L24 16 L36 20 L24 24 L20 36 L16 24 L4 20 L16 16 Z' fill='rgba(250,204,21,0.07)'/>"),
};

const frame = (gradient: string, texture: string | null, border: string, glow: string): CSSProperties => ({
  background: texture ? `${texture}, ${gradient}` : gradient,
  border: `4px solid ${border}`,
  boxShadow: `0 6px 0 rgba(0,0,0,0.65), 0 0 0 2px ${glow}, 0 22px 60px rgba(0,0,0,0.72), inset 0 3px 6px rgba(255,255,255,0.22), inset 0 -8px 18px rgba(0,0,0,0.72)`,
});

export const BOARD_STYLES: BoardStyle[] = [
  {
    id: 'temple', title: 'Temple Night', subtitle: 'PURPLE & GOLD', cost: 0,
    frame: frame('radial-gradient(ellipse at 50% 0%, rgba(245,196,67,0.12) 0%, transparent 62%), linear-gradient(180deg, rgba(22,10,44,0.98) 0%, rgba(12,5,24,0.99) 100%)', null, 'rgba(245,196,67,0.36)', 'rgba(245,196,67,0.12)'),
    emptyCell: { background: 'linear-gradient(180deg, rgba(31,15,56,0.88) 0%, rgba(21,9,40,0.94) 100%)', boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.72), inset 0 0 0 1px rgba(245,196,67,0.07)' },
    dot: 'rgba(252,211,77,0.1)', swatch: ['#1E1136', '#F5C443'],
  },
  {
    id: 'stone', title: 'Carved Stone', subtitle: 'ANCIENT GREY ROCK', cost: 0,
    frame: frame('linear-gradient(160deg, #6B7280 0%, #4B5563 45%, #1F2937 100%)', TEXTURES.stone, '#9CA3AF', 'rgba(156,163,175,0.25)'),
    emptyCell: { background: 'linear-gradient(180deg, #374151 0%, #1F2937 100%)', boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.65), inset 0 -1px 0 rgba(255,255,255,0.08)' },
    dot: 'rgba(209,213,219,0.12)', swatch: ['#4B5563', '#D1D5DB'],
  },
  {
    id: 'wood', title: 'Jungle Wood', subtitle: 'WARM TIMBER PLANKS', cost: 80,
    frame: frame('linear-gradient(160deg, #A16207 0%, #78350F 55%, #431407 100%)', TEXTURES.wood, '#D97706', 'rgba(217,119,6,0.25)'),
    emptyCell: { background: 'linear-gradient(180deg, #57280A 0%, #3B1A06 100%)', boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.6), inset 0 -1px 0 rgba(253,186,116,0.12)' },
    dot: 'rgba(253,186,116,0.15)', swatch: ['#78350F', '#FDBA74'],
  },
  {
    id: 'ice', title: 'Frozen Glass', subtitle: 'FROSTED BLUE ICE', cost: 120,
    frame: frame('linear-gradient(160deg, #BAE6FD 0%, #38BDF8 40%, #0C4A6E 100%)', TEXTURES.ice, '#E0F2FE', 'rgba(125,211,252,0.35)'),
    emptyCell: { background: 'linear-gradient(180deg, rgba(12,74,110,0.85) 0%, rgba(8,47,73,0.92) 100%)', boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(186,230,253,0.25)' },
    dot: 'rgba(224,242,254,0.25)', swatch: ['#0C4A6E', '#BAE6FD'],
  },
  {
    id: 'lava', title: 'Volcano Core', subtitle: 'OBSIDIAN & MAGMA', cost: 150,
    frame: frame('radial-gradient(ellipse at 50% 100%, rgba(234,88,12,0.45) 0%, transparent 60%), linear-gradient(160deg, #292524 0%, #1C1917 55%, #0C0A09 100%)', TEXTURES.lava, '#F97316', 'rgba(249,115,22,0.3)'),
    emptyCell: { background: 'linear-gradient(180deg, #1C1917 0%, #0C0A09 100%)', boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(249,115,22,0.22), inset 0 -3px 6px rgba(234,88,12,0.18)' },
    dot: 'rgba(251,146,60,0.3)', swatch: ['#1C1917', '#F97316'],
  },
  {
    id: 'neon', title: 'Neon Grid', subtitle: 'CYBER GLOW', cost: 150,
    frame: frame('linear-gradient(160deg, #0F172A 0%, #020617 100%)', TEXTURES.neon, '#22D3EE', 'rgba(217,70,239,0.35)'),
    emptyCell: { background: 'rgba(2,6,23,0.92)', boxShadow: 'inset 0 0 0 1px rgba(34,211,238,0.35), inset 0 0 8px rgba(217,70,239,0.18)' },
    dot: 'rgba(34,211,238,0.35)', swatch: ['#020617', '#22D3EE'],
  },
  {
    id: 'jade', title: 'Jade Temple', subtitle: 'GREEN JADE & GOLD', cost: 200,
    frame: frame('linear-gradient(160deg, #34D399 0%, #047857 50%, #022C22 100%)', TEXTURES.jade, '#FACC15', 'rgba(250,204,21,0.25)'),
    emptyCell: { background: 'linear-gradient(180deg, #064E3B 0%, #022C22 100%)', boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(250,204,21,0.15)' },
    dot: 'rgba(250,204,21,0.18)', swatch: ['#047857', '#FACC15'],
  },
  {
    id: 'royal', title: 'Royal Velvet', subtitle: 'VELVET & SOLID GOLD', cost: 250,
    frame: frame('linear-gradient(160deg, #FEF08A 0%, #CA8A04 18%, #581C87 32%, #3B0764 70%, #1E0336 100%)', TEXTURES.royal, '#FDE047', 'rgba(253,224,71,0.35)'),
    emptyCell: { background: 'linear-gradient(180deg, #4C1D95 0%, #2E1065 100%)', boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(253,224,71,0.2)' },
    dot: 'rgba(253,224,71,0.2)', swatch: ['#3B0764', '#FDE047'],
  },
];

export const DEFAULT_BOARD_STYLE: BoardStyleId = 'temple';
export const FREE_BOARD_STYLES: BoardStyleId[] = BOARD_STYLES.filter((b) => b.cost === 0).map((b) => b.id);

export function getBoardStyle(id: string | undefined): BoardStyle {
  return BOARD_STYLES.find((b) => b.id === id) ?? BOARD_STYLES[0];
}

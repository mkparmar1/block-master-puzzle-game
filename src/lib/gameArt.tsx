/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/**
 * Art slots: drop an image into src/assets/art/ with one of the names below (png, webp or jpg)
 * and the game uses it on the next build. Until a file exists, the built-in vector art shows,
 * so a missing image never breaks a screen. The list of slots and sizes is in
 * src/assets/art/README.md.
 */

export type ArtName =
  // special cells and power pieces (square, shown at cell size)
  | 'tile_gold' | 'tile_chest' | 'tile_mystery' | 'tile_stone' | 'tile_bomb' | 'tile_bomb_piece' | 'tile_rainbow'
  // 3D glossy default cubes, one per block colour
  | 'cube3d_red' | 'cube3d_blue' | 'cube3d_yellow' | 'cube3d_green' | 'cube3d_purple' | 'cube3d_orange' | 'cube3d_cyan'
  // regular blocks for the "Gem Art" skin, one per block colour
  | 'block_red' | 'block_blue' | 'block_yellow' | 'block_green' | 'block_purple' | 'block_orange' | 'block_cyan'
  // board styles: texture shown inside the board frame
  | 'board_temple' | 'board_stone' | 'board_wood' | 'board_ice' | 'board_lava' | 'board_neon' | 'board_jade' | 'board_royal'
  // More Modes cards
  | 'mode_tide' | 'mode_sudoku' | 'mode_bomb_rush' | 'mode_zen' | 'mode_custom' | 'mode_puzzles' | 'mode_arrows' | 'mode_traffic' | 'mode_orbs' | 'mode_rings' | 'mode_ropes'
  // surprise banner icons
  | 'surge_gold' | 'surge_bombPiece' | 'surge_tickingBomb' | 'surge_rainbow' | 'surge_fever' | 'surge_chest' | 'surge_mystery'
  | 'surge_combo' | 'surge_lucky' | 'surge_rescue' | 'surge_perfect' | 'surge_tide' | 'surge_defused' | 'surge_boom';

const files = import.meta.glob('../assets/art/*.{png,webp,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const ART: Partial<Record<string, string>> = {};
for (const [path, url] of Object.entries(files)) {
  const name = path.split('/').pop()!.replace(/\.(png|webp|jpe?g)$/i, '');
  ART[name] = url;
}

/** URL of an art slot, or undefined while the image has not been added */
export const artUrl = (name: ArtName): string | undefined => ART[name];
export const hasArt = (name: ArtName): boolean => Boolean(ART[name]);

/** Every block colour has its 3D glossy default cube image */
export const CUBE3D_ART_BY_COLOR: Record<string, ArtName> = {
  '#FF5252': 'cube3d_red',
  '#448AFF': 'cube3d_blue',
  '#FFD740': 'cube3d_yellow',
  '#69F0AE': 'cube3d_green',
  '#E040FB': 'cube3d_purple',
  '#FFAB40': 'cube3d_orange',
  '#40C4FF': 'cube3d_cyan',
};

/** Every block colour has its Gem Art image */
export const BLOCK_ART_BY_COLOR: Record<string, ArtName> = {
  '#FF5252': 'block_red',
  '#448AFF': 'block_blue',
  '#FFD740': 'block_yellow',
  '#69F0AE': 'block_green',
  '#E040FB': 'block_purple',
  '#FFAB40': 'block_orange',
  '#40C4FF': 'block_cyan',
};
export const hasGemArtSkin = (): boolean => Object.values(BLOCK_ART_BY_COLOR).every(hasArt);

/** Shows the art slot if its image exists, otherwise the fallback */
export const GameArt: React.FC<{
  name: ArtName;
  fallback: React.ReactNode;
  className?: string;
  alt?: string;
}> = ({ name, fallback, className = 'w-full h-full object-contain', alt = '' }) => {
  const url = artUrl(name);
  if (!url) return <>{fallback}</>;
  return <img src={url} alt={alt} className={className} draggable={false} />;
};

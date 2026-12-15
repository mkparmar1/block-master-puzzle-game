/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RelicItem {
  id: string;
  setId: string;
  name: string;
  icon: string;
}

export interface RelicSet {
  id: string;
  title: string;
  rewardStars: number;
  items: RelicItem[];
}

export const RELIC_SETS: RelicSet[] = [
  {
    id: 'sun_temple',
    title: 'Sun Temple',
    rewardStars: 100,
    items: [
      { id: 'sun_idol', setId: 'sun_temple', name: 'Sun Idol', icon: '☀️' },
      { id: 'jade_mask', setId: 'sun_temple', name: 'Jade Mask', icon: '🎭' },
      { id: 'jaguar_fang', setId: 'sun_temple', name: 'Jaguar Seal', icon: '🐆' },
      { id: 'golden_chalice', setId: 'sun_temple', name: 'Gold Chalice', icon: '🏆' },
    ],
  },
  {
    id: 'crystal_cavern',
    title: 'Crystal Caverns',
    rewardStars: 150,
    items: [
      { id: 'sapphire_core', setId: 'crystal_cavern', name: 'Sapphire Core', icon: '💎' },
      { id: 'frost_crown', setId: 'crystal_cavern', name: 'Frost Crown', icon: '❄️' },
      { id: 'prism_shard', setId: 'crystal_cavern', name: 'Prism Shard', icon: '🔮' },
      { id: 'star_compass', setId: 'crystal_cavern', name: 'Star Compass', icon: '🧭' },
    ],
  },
  {
    id: 'obsidian_vault',
    title: 'Obsidian Vault',
    rewardStars: 200,
    items: [
      { id: 'magma_orb', setId: 'obsidian_vault', name: 'Magma Orb', icon: '🔥' },
      { id: 'obsidian_key', setId: 'obsidian_vault', name: 'Vault Key', icon: '🗝️' },
      { id: 'thunder_seal', setId: 'obsidian_vault', name: 'Thunder Seal', icon: '⚡' },
      { id: 'crown_jewel', setId: 'obsidian_vault', name: 'Royal Crown', icon: '👑' },
    ],
  },
];

export const ALL_RELICS: RelicItem[] = RELIC_SETS.flatMap((s) => s.items);

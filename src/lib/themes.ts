/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Theme {
  id: string;
  name: string;
  emoji: string;
  description: string;
  unlockCondition: string;
  // CSS variable values
  vars: {
    '--color-primary': string;
    '--color-primary-dark': string;
    '--color-accent': string;
    '--color-bg': string;
    '--color-bg-dark': string;
    '--color-surface': string;
    '--color-surface-dark': string;
    '--color-border': string;
    '--color-border-dark': string;
    '--color-glow': string;
    '--gradient-bg': string;
    '--gradient-bg-dark': string;
    '--gradient-button': string;
    '--gradient-header': string;
  };
  // Block color overrides (null = use defaults)
  blockColors: string[] | null;
}

export const THEMES: Theme[] = [
  {
    id: 'aztlan_classic',
    name: 'Classic Temple',
    emoji: '🏛️',
    description: 'Deep Cosmic-Purple & Gold',
    unlockCondition: 'Default theme',
    vars: {
      '--color-primary': '245 196 67',
      '--color-primary-dark': '217 119 6',
      '--color-accent': '168 85 247',
      '--color-bg': '12 5 24',
      '--color-bg-dark': '12 5 24',
      '--color-surface': '22 10 42',
      '--color-surface-dark': '22 10 42',
      '--color-border': '229 184 66',
      '--color-border-dark': '229 184 66',
      '--color-glow': '245 196 67',
      '--gradient-bg': 'linear-gradient(170deg, #0C0518 0%, #17092E 48%, #0C0519 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #0C0518 0%, #17092E 48%, #0C0519 100%)',
      '--gradient-button': 'linear-gradient(180deg, #F59E0B, #D97706)',
      '--gradient-header': 'linear-gradient(135deg, #E5B842, #F59E0B)',
    },
    blockColors: null,
  },
  {
    id: 'emerald_jungle',
    name: 'Emerald Jungle',
    emoji: '🌿',
    description: 'Lush Moss Forest Emerald',
    unlockCondition: 'Unlocked for Explorers',
    vars: {
      '--color-primary': '52 211 153',
      '--color-primary-dark': '16 185 129',
      '--color-accent': '245 196 67',
      '--color-bg': '7 25 18',
      '--color-bg-dark': '7 25 18',
      '--color-surface': '13 45 32',
      '--color-surface-dark': '13 45 32',
      '--color-border': '52 211 153',
      '--color-border-dark': '52 211 153',
      '--color-glow': '52 211 153',
      '--gradient-bg': 'linear-gradient(170deg, #071912 0%, #0D2D20 48%, #071A13 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #071912 0%, #0D2D20 48%, #071A13 100%)',
      '--gradient-button': 'linear-gradient(180deg, #34D399, #10B981)',
      '--gradient-header': 'linear-gradient(135deg, #34D399, #059669)',
    },
    blockColors: ['#34D399', '#FBBF24', '#60A5FA', '#F472B6', '#A78BFA', '#FB923C', '#2DD4BF'],
  },
  {
    id: 'volcano_caldera',
    name: 'Volcano Caldera',
    emoji: '🌋',
    description: 'Deep Molten Obsidian Magma',
    unlockCondition: 'Unlock in Shop (200 Stars)',
    vars: {
      '--color-primary': '248 113 113',
      '--color-primary-dark': '220 38 38',
      '--color-accent': '251 191 36',
      '--color-bg': '22 7 10',
      '--color-bg-dark': '22 7 10',
      '--color-surface': '44 11 16',
      '--color-surface-dark': '44 11 16',
      '--color-border': '245 158 11',
      '--color-border-dark': '245 158 11',
      '--color-glow': '239 68 68',
      '--gradient-bg': 'linear-gradient(170deg, #16070A 0%, #2C0B10 48%, #150609 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #16070A 0%, #2C0B10 48%, #150609 100%)',
      '--gradient-button': 'linear-gradient(180deg, #EF4444, #D97706)',
      '--gradient-header': 'linear-gradient(135deg, #EF4444, #F59E0B)',
    },
    blockColors: ['#EF4444', '#F59E0B', '#FBBF24', '#FB7185', '#F97316', '#E11D48', '#FCD34D'],
  },
  {
    id: 'ocean',
    name: 'Ocean Deep',
    emoji: '🌊',
    description: 'Cool teal waves',
    unlockCondition: 'Default theme',
    vars: {
      '--color-primary': '59 130 246',        // blue-500
      '--color-primary-dark': '37 99 235',    // blue-600
      '--color-accent': '99 102 241',         // indigo-500
      '--color-bg': '248 250 252',            // slate-50
      '--color-bg-dark': '2 6 23',            // slate-950
      '--color-surface': '255 255 255',
      '--color-surface-dark': '15 23 42',     // slate-900
      '--color-border': '226 232 240',        // slate-200
      '--color-border-dark': '30 41 59',      // slate-800
      '--color-glow': '59 130 246',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(99,102,241,0.15) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(59,130,246,0.15) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(147,51,234,0.1) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(99,102,241,0.1) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(59,130,246,0.1) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #3b82f6, #6366f1)',
      '--gradient-header': 'linear-gradient(135deg, #3b82f6, #6366f1)',
    },
    blockColors: null,
  },
  {
    id: 'sunset',
    name: 'Sunset Blaze',
    emoji: '🌅',
    description: 'Fiery orange & crimson',
    unlockCondition: 'Score 500+ points',
    vars: {
      '--color-primary': '249 115 22',        // orange-500
      '--color-primary-dark': '234 88 12',    // orange-600
      '--color-accent': '239 68 68',          // red-500
      '--color-bg': '255 251 235',            // amber-50
      '--color-bg-dark': '28 5 0',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '30 10 0',
      '--color-border': '254 215 170',        // orange-200
      '--color-border-dark': '67 20 7',
      '--color-glow': '249 115 22',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(251,146,60,0.2) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(239,68,68,0.15) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(249,115,22,0.12) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(239,68,68,0.1) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #f97316, #ef4444)',
      '--gradient-header': 'linear-gradient(135deg, #f97316, #dc2626)',
    },
    blockColors: ['#FF5252', '#FF9100', '#FFD740', '#FF6D00', '#E040FB', '#FF6B35', '#FFB300'],
  },
  {
    id: 'forest',
    name: 'Forest Zen',
    emoji: '🌲',
    description: 'Sage greens & earth',
    unlockCondition: '7-day daily streak',
    vars: {
      '--color-primary': '34 197 94',         // green-500
      '--color-primary-dark': '22 163 74',    // green-600
      '--color-accent': '16 185 129',         // emerald-500
      '--color-bg': '240 253 244',            // green-50
      '--color-bg-dark': '2 15 5',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '5 30 10',
      '--color-border': '187 247 208',        // green-200
      '--color-border-dark': '20 60 25',
      '--color-glow': '34 197 94',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(34,197,94,0.15) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(16,185,129,0.15) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(34,197,94,0.1) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(16,185,129,0.08) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #22c55e, #10b981)',
      '--gradient-header': 'linear-gradient(135deg, #16a34a, #059669)',
    },
    blockColors: ['#22c55e', '#16a34a', '#86efac', '#10b981', '#6ee7b7', '#34d399', '#a7f3d0'],
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    emoji: '🌌',
    description: 'Deep space & nebula',
    unlockCondition: 'Reach combo x10',
    vars: {
      '--color-primary': '168 85 247',        // purple-500
      '--color-primary-dark': '147 51 234',   // purple-600
      '--color-accent': '236 72 153',         // pink-500
      '--color-bg': '250 245 255',            // purple-50
      '--color-bg-dark': '5 0 20',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '15 5 40',
      '--color-border': '233 213 255',        // purple-200
      '--color-border-dark': '40 15 80',
      '--color-glow': '168 85 247',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(168,85,247,0.2) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(236,72,153,0.15) 0px, transparent 50%), radial-gradient(at 50% 100%, rgba(99,102,241,0.15) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(168,85,247,0.15) 0px, transparent 50%), radial-gradient(at 100% 30%, rgba(236,72,153,0.1) 0px, transparent 50%), radial-gradient(at 50% 100%, rgba(99,102,241,0.12) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #a855f7, #ec4899)',
      '--gradient-header': 'linear-gradient(135deg, #9333ea, #db2777)',
    },
    blockColors: ['#a855f7', '#ec4899', '#8b5cf6', '#6366f1', '#c084fc', '#f472b6', '#818cf8'],
  },
  {
    id: 'arctic',
    name: 'Arctic',
    emoji: '❄️',
    description: 'Ice blue & pearl white',
    unlockCondition: 'Hard mode 3,000+ pts',
    vars: {
      '--color-primary': '6 182 212',         // cyan-500
      '--color-primary-dark': '8 145 178',    // cyan-600
      '--color-accent': '148 163 184',        // slate-400
      '--color-bg': '240 249 255',            // sky-50
      '--color-bg-dark': '0 10 20',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '5 20 35',
      '--color-border': '186 230 253',        // sky-200
      '--color-border-dark': '15 50 80',
      '--color-glow': '6 182 212',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(6,182,212,0.15) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(148,163,184,0.15) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(6,182,212,0.1) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(56,189,248,0.08) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #06b6d4, #0284c7)',
      '--gradient-header': 'linear-gradient(135deg, #0891b2, #0369a1)',
    },
    blockColors: ['#06b6d4', '#0ea5e9', '#38bdf8', '#67e8f9', '#a5f3fc', '#7dd3fc', '#bae6fd'],
  },
  {
    id: 'inferno',
    name: 'Inferno',
    emoji: '🔥',
    description: 'Red hot & molten gold',
    unlockCondition: 'Board clear x3',
    vars: {
      '--color-primary': '239 68 68',         // red-500
      '--color-primary-dark': '220 38 38',    // red-600
      '--color-accent': '245 158 11',         // amber-500
      '--color-bg': '255 241 242',
      '--color-bg-dark': '25 0 0',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '40 5 5',
      '--color-border': '254 202 202',        // red-200
      '--color-border-dark': '80 15 15',
      '--color-glow': '239 68 68',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(239,68,68,0.2) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(245,158,11,0.15) 0px, transparent 50%), radial-gradient(at 50% 100%, rgba(220,38,38,0.1) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(239,68,68,0.15) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(245,158,11,0.12) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #ef4444, #f59e0b)',
      '--gradient-header': 'linear-gradient(135deg, #dc2626, #d97706)',
    },
    blockColors: ['#ef4444', '#f59e0b', '#dc2626', '#b45309', '#fbbf24', '#f97316', '#fcd34d'],
  },
  {
    id: 'liquid_glass',
    name: 'Liquid Glass',
    emoji: '💎',
    description: 'Translucent & refractive',
    unlockCondition: 'Reach Journey Level 15',
    vars: {
      '--color-primary': '186 230 253',       // sky-200 (light blue)
      '--color-primary-dark': '125 211 252',   // sky-300
      '--color-accent': '255 255 255',
      '--color-bg': '240 249 255',
      '--color-bg-dark': '2 15 30',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '10 30 50',
      '--color-border': '224 242 254',
      '--color-border-dark': '20 60 100',
      '--color-glow': '186 230 253',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(186,230,253,0.3) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(255,255,255,0.2) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(186,230,253,0.15) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(255,255,255,0.05) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #bae6fd, #7dd3fc)',
      '--gradient-header': 'linear-gradient(135deg, #bae6fd, #7dd3fc)',
    },
    blockColors: ['#f0f9ff', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9', '#0284c7'],
  },
  {
    id: 'cyber_matrix',
    name: 'Cyber Matrix',
    emoji: '📟',
    description: 'Digital grid & neon green',
    unlockCondition: 'Reach Journey Level 30',
    vars: {
      '--color-primary': '34 197 94',         // green-500
      '--color-primary-dark': '21 128 61',    // green-700
      '--color-accent': '0 0 0',
      '--color-bg': '240 253 244',
      '--color-bg-dark': '5 10 5',
      '--color-surface': '255 255 255',
      '--color-surface-dark': '0 5 0',
      '--color-border': '34 197 94',
      '--color-border-dark': '21 128 61',
      '--color-glow': '34 197 94',
      '--gradient-bg': 'radial-gradient(at 0% 0%, rgba(34,197,94,0.15) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(0,0,0,0.05) 0px, transparent 50%)',
      '--gradient-bg-dark': 'radial-gradient(at 0% 0%, rgba(34,197,94,0.2) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(0,0,0,0.3) 0px, transparent 50%)',
      '--gradient-button': 'linear-gradient(135deg, #22c55e, #15803d)',
      '--gradient-header': 'linear-gradient(135deg, #16a34a, #14532d)',
    },
    blockColors: ['#4ade80', '#22c55e', '#16a34a', '#15803d', '#166534', '#14532d', '#052e16'],
  },
  {
    id: 'sakura_zen',
    name: 'Sakura Zen',
    emoji: '🌸',
    description: 'Twilight cherry blossom garden',
    unlockCondition: 'Unlock in Themes (150 Stars)',
    vars: {
      '--color-primary': '244 114 182',
      '--color-primary-dark': '219 39 119',
      '--color-accent': '253 224 71',
      '--color-bg': '34 10 28',
      '--color-bg-dark': '24 6 20',
      '--color-surface': '52 16 42',
      '--color-surface-dark': '40 12 34',
      '--color-border': '249 168 212',
      '--color-border-dark': '190 24 93',
      '--color-glow': '244 114 182',
      '--gradient-bg': 'linear-gradient(170deg, #220A1C 0%, #3B1230 50%, #1C0717 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #180614 0%, #2D0C24 50%, #140410 100%)',
      '--gradient-button': 'linear-gradient(180deg, #F472B6, #DB2777)',
      '--gradient-header': 'linear-gradient(135deg, #F9A8D4, #EC4899)',
    },
    blockColors: null,
  },
  {
    id: 'desert_gold',
    name: 'Desert Pharaoh',
    emoji: '🏜️',
    description: 'Golden sandstone pyramid',
    unlockCondition: 'Unlock in Themes (180 Stars)',
    vars: {
      '--color-primary': '251 191 36',
      '--color-primary-dark': '217 119 6',
      '--color-accent': '249 115 22',
      '--color-bg': '36 18 6',
      '--color-bg-dark': '26 12 4',
      '--color-surface': '56 28 10',
      '--color-surface-dark': '42 20 8',
      '--color-border': '252 211 77',
      '--color-border-dark': '180 83 9',
      '--color-glow': '245 158 11',
      '--gradient-bg': 'linear-gradient(170deg, #241206 0%, #45210A 50%, #1B0D04 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #1A0C04 0%, #331807 50%, #120802 100%)',
      '--gradient-button': 'linear-gradient(180deg, #FBBF24, #D97706)',
      '--gradient-header': 'linear-gradient(135deg, #FDE047, #F59E0B)',
    },
    blockColors: null,
  },
  {
    id: 'aurora_night',
    name: 'Aurora Borealis',
    emoji: '🌌',
    description: 'Northern lights & frost',
    unlockCondition: 'Unlock in Themes (220 Stars)',
    vars: {
      '--color-primary': '52 211 153',
      '--color-primary-dark': '6 182 212',
      '--color-accent': '168 85 247',
      '--color-bg': '6 24 32',
      '--color-bg-dark': '4 16 24',
      '--color-surface': '10 38 48',
      '--color-surface-dark': '8 28 38',
      '--color-border': '110 231 183',
      '--color-border-dark': '14 116 144',
      '--color-glow': '45 212 191',
      '--gradient-bg': 'linear-gradient(170deg, #061820 0%, #0E313E 50%, #05131B 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #041018 0%, #0A2530 50%, #030C12 100%)',
      '--gradient-button': 'linear-gradient(180deg, #34D399, #0891B2)',
      '--gradient-header': 'linear-gradient(135deg, #6EE7B7, #22D3EE)',
    },
    blockColors: null,
  },
  {
    id: 'royal_amethyst',
    name: 'Royal Amethyst',
    emoji: '👑',
    description: 'Velvet crystal palace',
    unlockCondition: 'Unlock in Themes (250 Stars)',
    vars: {
      '--color-primary': '192 132 252',
      '--color-primary-dark': '147 51 234',
      '--color-accent': '250 204 21',
      '--color-bg': '24 8 44',
      '--color-bg-dark': '16 4 32',
      '--color-surface': '40 14 70',
      '--color-surface-dark': '30 10 54',
      '--color-border': '216 180 254',
      '--color-border-dark': '126 34 206',
      '--color-glow': '192 132 252',
      '--gradient-bg': 'linear-gradient(170deg, #18082C 0%, #2E1054 50%, #140524 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #100420 0%, #220A40 50%, #0C0318 100%)',
      '--gradient-button': 'linear-gradient(180deg, #C084FC, #7E22CE)',
      '--gradient-header': 'linear-gradient(135deg, #E9D5FF, #A855F7)',
    },
    blockColors: null,
  },
  {
    id: 'storm_thunder',
    name: 'Thunder Storm',
    emoji: '⚡',
    description: 'Electric cobalt storm',
    unlockCondition: 'Unlock in Themes (280 Stars)',
    vars: {
      '--color-primary': '56 189 248',
      '--color-primary-dark': '37 99 235',
      '--color-accent': '250 204 21',
      '--color-bg': '8 16 38',
      '--color-bg-dark': '5 10 26',
      '--color-surface': '15 28 64',
      '--color-surface-dark': '10 20 48',
      '--color-border': '125 211 252',
      '--color-border-dark': '29 78 216',
      '--color-glow': '56 189 248',
      '--gradient-bg': 'linear-gradient(170deg, #081026 0%, #112252 50%, #060C1E 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #050A1A 0%, #0C183C 50%, #040814 100%)',
      '--gradient-button': 'linear-gradient(180deg, #38BDF8, #2563EB)',
      '--gradient-header': 'linear-gradient(135deg, #7DD3FC, #3B82F6)',
    },
    blockColors: null,
  },
  {
    id: 'atlantis_coral',
    name: 'Crystal Atlantis',
    emoji: '🔱',
    description: 'Sunken glowing coral ruins',
    unlockCondition: 'Unlock in Themes (320 Stars)',
    vars: {
      '--color-primary': '45 212 191',
      '--color-primary-dark': '13 148 136',
      '--color-accent': '56 189 248',
      '--color-bg': '4 28 36',
      '--color-bg-dark': '2 18 24',
      '--color-surface': '8 44 56',
      '--color-surface-dark': '5 32 42',
      '--color-border': '94 234 212',
      '--color-border-dark': '15 118 110',
      '--color-glow': '45 212 191',
      '--gradient-bg': 'linear-gradient(170deg, #041C24 0%, #0A3846 50%, #03141A 100%)',
      '--gradient-bg-dark': 'linear-gradient(170deg, #021218 0%, #062834 50%, #010D12 100%)',
      '--gradient-button': 'linear-gradient(180deg, #2DD4BF, #0D9488)',
      '--gradient-header': 'linear-gradient(135deg, #5EEAD4, #14B8A6)',
    },
    blockColors: null,
  },
];

export const DEFAULT_THEME_ID = 'aztlan_classic';

export function applyTheme(theme: Theme, isDark: boolean): void {
  const root = document.documentElement;
  Object.entries(theme.vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  // Apply dark/light body gradient
  document.body.style.backgroundImage = isDark
    ? theme.vars['--gradient-bg-dark']
    : theme.vars['--gradient-bg'];
}

export function getThemeById(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

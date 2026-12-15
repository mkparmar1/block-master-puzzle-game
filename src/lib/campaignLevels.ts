/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Difficulty } from '../game/blockShapes';

export interface LevelObstacle {
  row: number;
  col: number;
  kind: 'sp:gem' | 'sp:ice2' | 'sp:stone';
}

export interface CampaignLevel {
  id: number;
  chapter: string;
  difficulty: Difficulty;
  gridSize: number;
  targetScore?: number;
  targetLines?: number;
  targetBlocks?: number;
  targetGems?: number;
  maxMoves?: number;
  obstacles?: LevelObstacle[];
}

export const CHAPTER_NAMES = [
  'Temple Gate',
  'Crystal Caverns',
  'Stone Ruins',
  'Obsidian Vault',
  'Sun Sanctuary',
] as const;

export function getChapterForLevel(levelNum: number): string {
  const idx = Math.min(CHAPTER_NAMES.length - 1, Math.floor((levelNum - 1) / 10));
  return CHAPTER_NAMES[idx];
}

function buildObstacles(
  levelNum: number,
  gridSize: number,
  gemCount: number,
  iceCount: number,
  stoneCount: number
): LevelObstacle[] {
  const out: LevelObstacle[] = [];
  const used = new Set<string>();
  const add = (r: number, c: number, kind: LevelObstacle['kind']) => {
    const key = `${r}-${c}`;
    if (r >= 0 && r < gridSize && c >= 0 && c < gridSize && !used.has(key)) {
      used.add(key);
      out.push({ row: r, col: c, kind });
    }
  };

  // Place collectible gems near center-ish bands so rows/cols are satisfying to clear
  for (let i = 0; i < gemCount; i++) {
    const r = (1 + ((levelNum * 3 + i * 2) % (gridSize - 2)));
    const c = (1 + ((levelNum * 5 + i * 3) % (gridSize - 2)));
    add(r, c, 'sp:gem');
  }

  // Place 2-hit ice blocks
  for (let i = 0; i < iceCount; i++) {
    const r = (levelNum + i * 2) % gridSize;
    const c = (levelNum * 2 + i * 3) % gridSize;
    add(r, c, 'sp:ice2');
  }

  // Place stone blockers
  for (let i = 0; i < stoneCount; i++) {
    const r = (levelNum * 2 + i * 3 + 1) % gridSize;
    const c = (levelNum + i * 2 + 2) % gridSize;
    add(r, c, 'sp:stone');
  }

  return out;
}

export const CAMPAIGN_LEVELS: CampaignLevel[] = Array.from({ length: 50 }, (_, i) => {
  const levelNum = i + 1;
  const chapter = getChapterForLevel(levelNum);
  const isBossLevel = levelNum % 10 === 0;
  const isHard = levelNum % 5 === 0 && !isBossLevel;
  const gridSize = levelNum < 5 ? 8 : 10;

  let difficulty: Difficulty = 'easy';
  if (levelNum > 10) difficulty = 'medium';
  if (levelNum > 30) difficulty = 'hard';
  if (isHard || isBossLevel) difficulty = 'hard';

  let targetScore: number | undefined;
  let targetLines: number | undefined;
  let targetBlocks: number | undefined;
  let targetGems: number | undefined;
  let maxMoves: number | undefined;
  let iceCount = 0;
  let stoneCount = 0;

  if (levelNum === 1) {
    targetScore = 500;
    difficulty = 'easy';
  } else if (levelNum === 2) {
    targetLines = 3;
    difficulty = 'easy';
  } else if (levelNum === 3) {
    targetGems = 2;
    difficulty = 'easy';
  } else if (levelNum === 4) {
    targetBlocks = 15;
    iceCount = 2;
    difficulty = 'easy';
  } else {
    const roll = levelNum % 4;
    if (roll === 0) {
      targetGems = Math.min(8, 2 + Math.floor(levelNum / 6) + (isBossLevel ? 2 : 0));
    } else if (roll === 1) {
      targetScore = levelNum * 450 + (isBossLevel ? 4000 : 0);
    } else if (roll === 2) {
      targetLines = Math.min(28, 3 + Math.floor(levelNum / 2) + (isBossLevel ? 4 : 0));
    } else {
      targetBlocks = levelNum * 8 + (isBossLevel ? 24 : 0);
    }

    if (levelNum >= 6) {
      iceCount = Math.min(6, Math.floor((levelNum - 4) / 5) + 1);
    }
    if (levelNum >= 8) {
      stoneCount = Math.min(5, Math.floor((levelNum - 6) / 6) + 1);
      maxMoves = isBossLevel ? 28 : Math.max(18, 26 - Math.floor(levelNum / 12));
    }
  }

  const obstacles = buildObstacles(
    levelNum,
    gridSize,
    targetGems ?? 0,
    iceCount,
    stoneCount
  );

  return {
    id: levelNum,
    chapter,
    difficulty,
    gridSize,
    targetScore,
    targetLines,
    targetBlocks,
    targetGems,
    maxMoves,
    obstacles: obstacles.length > 0 ? obstacles : undefined,
  };
});

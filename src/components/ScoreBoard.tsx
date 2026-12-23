/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useGameStore } from '../store/useGameStore';
import { IconCrown3D, IconStarCoin3D } from '../assets/GameIconsPack';

export const ScoreBoard: React.FC = () => {
  const { score, highScore } = useGameStore();

  return (
    <div className="aztlan-card-gold gs-scoreboard flex justify-between items-center w-full max-w-md px-5 py-2.5 mx-auto mb-2 rounded-[1.4rem]">
      {/* Score */}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <IconStarCoin3D size={15} />
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-200/85">Score</span>
        </div>
        <span className="gs-score-value tabular-nums">
          {score.toLocaleString()}
        </span>
      </div>

      {/* Gold Divider */}
      <div className="w-px h-10 bg-gradient-to-b from-transparent via-amber-400/45 to-transparent" />

      {/* Best */}
      <div className="flex flex-col items-end gap-0.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-200/85">Best</span>
          <IconCrown3D size={16} />
        </div>
        <span className="gs-best-value tabular-nums">
          {highScore.toLocaleString()}
        </span>
      </div>
    </div>
  );
};

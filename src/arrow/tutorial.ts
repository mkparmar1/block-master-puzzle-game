/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** The tiny hand-made boards of the 3-step Temple Arrows tutorial */

import { ArrowLevel } from './types';
import { GENERATOR_VERSION } from './config';

/** Step 1: one arrow with a clear path */
export const TUTORIAL_FREE: ArrowLevel = {
  level: 0,
  size: 4,
  generatorVersion: GENERATOR_VERSION,
  arrows: [{ id: 0, cells: [[1, 0], [1, 1]], dir: 'R' }],
};

/** Step 2: the right-pointing arrow is blocked until the upward arrow leaves */
export const TUTORIAL_BLOCKED: ArrowLevel = {
  level: 0,
  size: 4,
  generatorVersion: GENERATOR_VERSION,
  arrows: [
    { id: 0, cells: [[2, 0], [2, 1]], dir: 'R' },
    { id: 1, cells: [[3, 2], [2, 2]], dir: 'U' },
  ],
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';

/**
 * Android Back button stack. Open panels (modals, pause menu) register a handler;
 * App's backButton listener runs only the most recent one, so Back closes the
 * top panel instead of leaving the screen or exiting the app.
 */
const handlers: Array<() => void> = [];

export function runTopBackHandler(): boolean {
  const top = handlers[handlers.length - 1];
  if (!top) return false;
  top();
  return true;
}

/** While `active` is true, Android Back calls `onBack` instead of the default navigation. */
export function useBackHandler(active: boolean, onBack: () => void): void {
  const ref = useRef(onBack);
  ref.current = onBack;

  useEffect(() => {
    if (!active) return;
    const handler = () => ref.current();
    handlers.push(handler);
    return () => {
      const i = handlers.lastIndexOf(handler);
      if (i !== -1) handlers.splice(i, 1);
    };
  }, [active]);
}

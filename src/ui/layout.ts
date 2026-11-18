import { useSyncExternalStore } from 'react';

/** Desktop web layout kicks in at this width: sidebar, main column, Nahl panel. */
export const WIDE = 1024;
const q = () => (typeof window !== 'undefined' ? window.matchMedia(`(min-width: ${WIDE}px)`) : null);

function subscribe(cb: () => void) {
  const m = q();
  m?.addEventListener('change', cb);
  return () => m?.removeEventListener('change', cb);
}

export const isWide = () => !!q()?.matches;
export const useWide = () => useSyncExternalStore(subscribe, isWide, () => false);

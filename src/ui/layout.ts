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

// Desktop Nahl drawer: closed by default, opened from the header or any "Ask Nahl" action.
let nahlOpen = false;
const subs = new Set<() => void>();
export const setNahlOpen = (v: boolean) => { nahlOpen = v; subs.forEach((f) => f()); };
export const useNahlOpen = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => nahlOpen, () => false);

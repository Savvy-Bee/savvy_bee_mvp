import { useSyncExternalStore } from 'react';
import type { State } from './model';
import { fresh, demo, STATE_VERSION } from './seed';
import { chaos } from './rails/mock';

const KEY = 'savvybee.mvp.v3';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw) as State; if (s.v === STATE_VERSION) return s; }
  } catch { /* storage blocked: run in memory */ }
  return fresh();
}

let state: State = load();
chaos.on = state.chaos;
const subs = new Set<() => void>();

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } }

export const store = {
  get: () => state,
  set(fn: (draft: State) => void) {
    const next = structuredClone(state);
    fn(next);
    state = next;
    chaos.on = state.chaos;
    save();
    subs.forEach((f) => f());
  },
  replace(s: State) { state = s; chaos.on = s.chaos; save(); subs.forEach((f) => f()); },
  reset() { store.replace(fresh()); },
  loadDemo() { store.replace({ ...demo(), dark: state.dark, chaos: state.chaos }); },
  subscribe(f: () => void) { subs.add(f); return () => subs.delete(f); },
};

export function useApp(): State {
  return useSyncExternalStore(store.subscribe, store.get);
}

export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

import { createContext, useContext } from 'react';

export type Tab = 'home' | 'spend' | 'save' | 'invest' | 'nahl' | 'hive';
export interface Route { name: string; params?: Record<string, any> }
export interface Nav {
  tab: Tab; stack: Route[];
  go: (t: Tab) => void; push: (name: string, params?: Record<string, any>) => void; back: () => void; replace: (name: string, params?: Record<string, any>) => void; root: () => void;
}
export const NavCtx = createContext<Nav>(null as any);
export const useNav = () => useContext(NavCtx);

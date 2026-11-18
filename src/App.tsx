import { useEffect, useState, type ReactNode } from 'react';
import { store, useApp } from './store';
import { NavCtx, type Nav, type Route, type Tab } from './nav';
import { Icon } from './ui/icons';
import { Toaster } from './ui/kit';
import { Welcome, Intro, Phone as PhoneStep, Otp, Unlock, Setup, Armed } from './screens/onboarding';
import { Home } from './screens/home';
import { Spend } from './screens/spend2';
import { Save } from './screens/save2';
import { Invest } from './screens/invest2';
import { Nahl, Hive } from './screens/nahl2';
import { routeEl, ROUTES } from './routes';

const TABS: [Tab, string, string][] = [['home', 'Home', 'home'], ['spend', 'Spend', 'card'], ['save', 'Save', 'saveTab'], ['invest', 'Invest', 'invest'], ['nahl', 'Nahl', 'nahl'], ['hive', 'Hive', 'hive']];

const tabEl = (t: Tab) => ({ home: <Home />, spend: <Spend />, save: <Save />, invest: <Invest />, nahl: <Nahl />, hive: <Hive /> }[t]);

// Shared so the test harness can drive navigation.
let navRef: Nav | null = null;

function AppShell() {
  const [tab, setTab] = useState<Tab>('home');
  const [stack, setStack] = useState<Route[]>([]);
  const nav: Nav = {
    tab, stack,
    go: (t) => { setStack([]); setTab(t); },
    push: (name, params) => setStack((s) => [...s, { name, params }]),
    back: () => setStack((s) => s.slice(0, -1)),
    replace: (name, params) => setStack((s) => [...s.slice(0, -1), { name, params }]),
    root: () => setStack([]),
  };
  navRef = nav;
  const top = stack[stack.length - 1];
  return (
    <NavCtx.Provider value={nav}>
      <div key={top ? stack.length + top.name : tab} style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }} className="screen-in">
        {top ? routeEl(top) : tabEl(tab)}
      </div>
      {!top && (
        <div style={{ display: 'flex', borderTop: '1px solid var(--border)', padding: '8px 6px 18px', flex: 'none', background: 'var(--bg)' }}>
          {TABS.map(([k, label, icon]) => (
            <button key={k} onClick={() => nav.go(k)} style={{ flex: 1, border: 'none', background: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: tab === k ? 'var(--ink)' : 'var(--ink3)', cursor: 'pointer', padding: 0 }}>
              <Icon n={icon} s={23} w={tab === k ? 1.7 : 1.5} />
              <span style={{ fontSize: 12.5, fontWeight: tab === k ? 500 : 400 }}>{label}</span>
              <span style={{ width: 18, height: 2, borderRadius: 1, background: tab === k ? 'var(--gold-line)' : 'transparent' }} />
            </button>
          ))}
        </div>
      )}
    </NavCtx.Provider>
  );
}

function Stage() {
  const s = useApp();
  const stageEl = { welcome: <Welcome />, intro: <Intro />, phone: <PhoneStep />, otp: <Otp />, unlock: <Unlock />, setup: <Setup />, armed: <Armed />, floor: <Setup />, app: <AppShell /> }[s.stage];
  return <div key={s.stage} style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }} className="screen-in">{stageEl}</div>;
}

// QA hook: lets the test harness open any route.
(window as any).__sb = { nav: () => navRef, routes: Object.keys(ROUTES), store };

export default function App() {
  const s = useApp();
  return (
    <div className={s.dark ? 'dark' : ''} style={{ width: '100%', height: '100dvh', background: 'var(--bg)', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 520, height: '100%', background: 'var(--bg)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', fontFamily: 'var(--sans)', paddingTop: 'env(safe-area-inset-top)' }}>
        <Stage />
        <Toaster />
      </div>
    </div>
  );
}

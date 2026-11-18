import { useEffect, useState, type ReactNode } from 'react';
import { store, useApp } from './store';
import { NavCtx, type Nav, type Route, type Tab } from './nav';
import { Icon, BeeMark } from './ui/icons';
import { useWide } from './ui/layout';
import { initials, tierOf } from './engine';
import { TIERS } from './config';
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
  const wide = useWide();
  const body = (
    <div key={top ? stack.length + top.name : tab} style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }} className="screen-in">
      {top ? routeEl(top) : tabEl(tab)}
    </div>
  );
  if (wide) return <NavCtx.Provider value={nav}><Desktop nav={nav} top={top}>{body}</Desktop></NavCtx.Provider>;
  return (
    <NavCtx.Provider value={nav}>
      {body}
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

// ---------- desktop web shell (>= 1024px): sidebar, main column, Nahl panel ----------
const SHORTCUTS: [string, string, string, Tab][] = [
  ['activity', 'Activity', 'list', 'home'], ['moneyGraph', 'Money graph', 'grid', 'home'], ['bills', 'Bills', 'bolt', 'spend'],
  ['budgets', 'Budgets', 'target', 'spend'], ['scenarios', 'Scenarios', 'bulb', 'home'], ['forecast', 'Forecast', 'calendar', 'home'],
];

function SideItem({ icon, label, active, onClick, badge }: { icon: string; label: string; active?: boolean; onClick: () => void; badge?: boolean }) {
  return (
    <button onClick={onClick} className="side-item" style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', border: 'none', borderRadius: 10, padding: '9px 12px', background: active ? 'var(--input)' : 'transparent', color: active ? 'var(--ink)' : 'var(--ink2)', fontSize: 14, fontWeight: active ? 500 : 400, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', position: 'relative' }}>
      {active && <span style={{ position: 'absolute', left: 0, top: 9, bottom: 9, width: 2.5, borderRadius: 2, background: 'var(--gold-line)' }} />}
      <Icon n={icon} s={18} w={active ? 1.7 : 1.5} />
      <span style={{ flex: 1 }}>{label}</span>
      {badge && <span style={{ width: 7, height: 7, borderRadius: 4, background: 'var(--amber2)' }} />}
    </button>
  );
}

function Desktop({ nav, top, children }: { nav: Nav; top?: Route; children: ReactNode }) {
  const s = useApp();
  const unread = s.notes.some((n) => !n.read);
  const tier = tierOf(s.user);
  const shortcut = (r: string, t: Tab) => { nav.go(t); nav.push(r); };
  const showPanel = nav.tab !== 'nahl' && !(top && /^(nahl|briefing|nahlHistory)$/.test(top.name));
  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <aside style={{ width: 248, flex: 'none', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '20px 14px 14px', background: 'var(--bg)' }}>
        <button onClick={() => nav.go('home')} style={{ display: 'flex', alignItems: 'center', gap: 9, border: 'none', background: 'none', padding: '0 10px 22px', cursor: 'pointer', color: 'var(--ink)' }}>
          <BeeMark s={22} /><span style={{ fontSize: 19, fontWeight: 500, letterSpacing: '-0.01em' }}>savvy bee</span>
        </button>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {TABS.map(([k, label, icon]) => <SideItem key={k} icon={icon} label={label} active={nav.tab === k && !top} onClick={() => nav.go(k)} />)}
        </nav>
        <div className="label" style={{ padding: '22px 12px 8px' }}>Shortcuts</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {SHORTCUTS.map(([r, label, icon, t]) => <SideItem key={r} icon={icon} label={label} active={top?.name === r} onClick={() => shortcut(r, t)} />)}
        </nav>
        <div style={{ flex: 1 }} />
        <SideItem icon="bell" label="Notifications" badge={unread} active={top?.name === 'notifications'} onClick={() => shortcut('notifications', 'home')} />
        <SideItem icon="settings" label="Settings" active={top?.name === 'settings'} onClick={() => shortcut('settings', 'home')} />
        <button onClick={() => shortcut('settings', 'home')} style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, border: 'none', borderRadius: 12, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', padding: 10, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: 'var(--ink)' }}>
          <span style={{ width: 34, height: 34, borderRadius: 17, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontSize: 12.5, fontWeight: 500 }}>{initials(s.user.name || 'Savvy Bee')}</span>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 13.5, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.user.name || 'Your account'}</span><span style={{ display: 'block', fontSize: 11.5, color: 'var(--ink3)' }}>{TIERS[tier].name}</span></span>
        </button>
      </aside>
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 28px', borderBottom: '1px solid var(--border)', flex: 'none' }}>
          <button onClick={() => nav.push('search')} style={{ flex: 1, maxWidth: 420, height: 40, borderRadius: 20, border: 'none', background: 'var(--input)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', color: 'var(--ink3)', fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', overflow: 'hidden' }}>
            <Icon n="search" s={16} c="var(--ink3)" />Search transactions, goals, stocks
          </button>
          <div style={{ flex: 1 }} />
          <button onClick={() => nav.push('fund')} className="press" style={{ height: 38, borderRadius: 19, border: 'none', background: 'var(--ink)', color: 'var(--bg)', padding: '0 16px', fontSize: 13.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Add money</button>
          <button onClick={() => nav.push('transfer')} className="press" style={{ height: 38, borderRadius: 19, border: 'none', background: 'var(--input)', color: 'var(--ink)', padding: '0 16px', fontSize: 13.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Send</button>
          <button onClick={() => store.set((d) => { d.dark = !d.dark; })} aria-label="Theme" style={{ width: 38, height: 38, borderRadius: 19, border: 'none', background: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--ink)' }}><Icon n={s.dark ? 'sun' : 'moon'} s={19} /></button>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', justifyContent: 'center' }} className="noscroll">
          <div style={{ width: '100%', maxWidth: 780, display: 'flex', flexDirection: 'column', padding: '18px 12px 0', position: 'relative' }}>{children}</div>
        </div>
      </main>
      {showPanel && (
        <aside style={{ width: 380, flex: 'none', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', paddingTop: 14, minHeight: 0 }}>
          <Nahl />
        </aside>
      )}
    </div>
  );
}

function Onboard({ children }: { children: ReactNode }) {
  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <div style={{ flex: '0 0 44%', background: '#1C1917', color: '#F8F6F1', display: 'flex', flexDirection: 'column', padding: '40px 56px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><BeeMark s={24} c="#EF9F27" /><span style={{ fontSize: 20, fontWeight: 500 }}>savvy bee</span></div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', maxWidth: 460 }}>
          <div style={{ fontSize: 46, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.06 }}>Money that<br />thinks with you.</div>
          <div style={{ fontSize: 16, color: '#C9C6BF', lineHeight: 1.6, marginTop: 18 }}>Every account, goal and naira in one calm cockpit, with Nahl keeping a floor under every decision.</div>
          <div style={{ marginTop: 36, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {[['grid', 'One view of all your money', 'Your Savvy Bee Wallet plus every bank you link.'], ['robot', 'Nahl, on your side', 'Plans with you and flags the risky move first.'], ['hive', 'Money with people', 'Pooled goals and circles in regulated custody.']].map(([i, t, b]) => (
              <div key={t} style={{ display: 'flex', gap: 14 }}>
                <span style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, background: 'rgba(255,255,255,.08)', display: 'grid', placeItems: 'center' }}><Icon n={i} s={17} c="#EF9F27" /></span>
                <span><span style={{ display: 'block', fontSize: 15, fontWeight: 500 }}>{t}</span><span style={{ display: 'block', fontSize: 13.5, color: '#9C9A95', marginTop: 2 }}>{b}</span></span>
              </div>
            ))}
          </div>
        </div>
        <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.12em', color: '#6E6B66' }}>CBN-LICENSED CUSTODY · NDIC-INSURED · LAGOS, NG</div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, minHeight: 0 }}>
        <div style={{ width: 440, height: 'min(100%, 820px)', display: 'flex', flexDirection: 'column', position: 'relative' }}>{children}</div>
      </div>
    </div>
  );
}

function Stage() {
  const s = useApp();
  const stageEl = { welcome: <Welcome />, intro: <Intro />, phone: <PhoneStep />, otp: <Otp />, unlock: <Unlock />, setup: <Setup />, armed: <Armed />, floor: <Setup />, app: <AppShell /> }[s.stage];
  const wide = useWide();
  const el = <div key={s.stage} style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }} className="screen-in">{stageEl}</div>;
  return wide && s.stage !== 'app' ? <Onboard>{el}</Onboard> : el;
}

// QA hook: lets the test harness open any route.
(window as any).__sb = { nav: () => navRef, routes: Object.keys(ROUTES), store };

export default function App() {
  const s = useApp();
  const wide = useWide();
  return (
    <div className={s.dark ? 'dark' : ''} style={{ width: '100%', height: '100dvh', background: 'var(--bg)', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: wide ? 'none' : 520, height: '100%', background: 'var(--bg)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', fontFamily: 'var(--sans)', paddingTop: 'env(safe-area-inset-top)' }}>
        <Stage />
        <Toaster />
      </div>
    </div>
  );
}

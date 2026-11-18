import { useEffect, useState, type ReactNode } from 'react';
import { store, useApp } from './store';
import { NavCtx, type Nav, type Route, type Tab } from './nav';
import { Icon, BeeMark } from './ui/icons';
import { useWide, useNahlOpen, setNahlOpen } from './ui/layout';
import { initials } from './engine';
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

// ---------- desktop web shell (>= 1024px): sidebar, header, main, Nahl drawer ----------
const TOOLS: [string, string, string][] = [['moneyGraph', 'Money graph', 'grid'], ['scenarios', 'Scenarios', 'bulb'], ['forecast', 'Forecast', 'calendar']];

function SideItem({ icon, label, active, onClick, badge }: { icon: string; label: string; active?: boolean; onClick: () => void; badge?: boolean }) {
  return (
    <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', border: 'none', borderRadius: 10, padding: '10px 14px', background: active ? 'var(--input)' : 'transparent', color: 'var(--ink)', fontSize: 15.5, fontWeight: active ? 500 : 400, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
      <Icon n={icon} s={17} w={1.5} c={active ? 'var(--ink)' : 'var(--ink3)'} />
      <span style={{ flex: 1 }}>{label}</span>
      {badge && <span style={{ width: 7, height: 7, borderRadius: 4, background: 'var(--amber2)' }} />}
    </button>
  );
}

const HeadBtn = ({ icon, onClick, label, dot, active }: { icon: string; onClick: () => void; label: string; dot?: boolean; active?: boolean }) => (
  <button onClick={onClick} aria-label={label} title={label} style={{ position: 'relative', width: 40, height: 40, borderRadius: 20, border: 'none', background: active ? 'var(--input)' : 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--ink)' }}>
    <Icon n={icon} s={21} w={1.5} />{dot && <span style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, background: 'var(--coral)', boxShadow: '0 0 0 2px var(--bg)' }} />}
  </button>
);

function Desktop({ nav, top, children }: { nav: Nav; top?: Route; children: ReactNode }) {
  const s = useApp();
  const nahl = useNahlOpen();
  const unread = s.notes.some((n) => !n.read);
  const shortcut = (r: string) => { nav.go('home'); nav.push(r); };
  const onNahl = nav.tab === 'nahl' && !top;
  const showDrawer = nahl && !onNahl && !(top && /^(briefing|nahlHistory)$/.test(top.name));
  // Tabs with a desktop dashboard layout (wide column, title in the header). Others keep their phone layout, centred.
  const dashboard = (nav.tab === 'home' || nav.tab === 'spend') && !top && (!!s.wallet || s.accounts.length > 0);
  const hr = new Date().getHours();
  const first = (s.user.name || 'there').split(' ')[0];
  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <aside style={{ width: 264, flex: 'none', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '28px 16px 16px' }}>
        <button onClick={() => nav.go('home')} style={{ display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'none', padding: '0 12px 30px', cursor: 'pointer', color: 'var(--ink)' }}>
          <BeeMark s={26} /><span style={{ fontSize: 22, fontWeight: 500, letterSpacing: '-0.02em' }}>savvy bee</span>
        </button>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {TABS.map(([k, label, icon]) => <SideItem key={k} icon={icon} label={label} active={nav.tab === k && !top} onClick={() => nav.go(k)} />)}
        </nav>
        <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.14em', color: 'var(--ink3)', padding: '28px 14px 8px' }}>TOOLS</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {TOOLS.map(([r, label, icon]) => <SideItem key={r} icon={icon} label={label} active={top?.name === r} onClick={() => shortcut(r)} />)}
        </nav>
        <div style={{ flex: 1 }} />
        <SideItem icon="settings" label="Settings" active={top?.name === 'settings'} onClick={() => shortcut('settings')} />
      </aside>

      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '26px 36px 18px', flex: 'none' }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{top ? '' : nav.tab === 'home' ? `Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}, ${first}` : nav.tab === 'spend' && dashboard ? 'Spending' : ''}</div>
          <button onClick={() => nav.push('fund')} className="press" style={{ height: 38, borderRadius: 19, border: 'none', background: 'var(--ink)', color: 'var(--bg)', padding: '0 16px', fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap', flex: 'none' }}><Icon n="plus" s={15} c="var(--bg)" />Add money</button>
          <button onClick={() => nav.push('transfer')} className="press mono" style={{ height: 38, borderRadius: 19, border: '1px solid var(--ink)', background: 'none', color: 'var(--ink)', padding: '0 16px', fontSize: 12, letterSpacing: '.14em', cursor: 'pointer', marginRight: 8, display: 'flex', alignItems: 'center', gap: 7 }}><Icon n="arrowUp" s={14} />SEND</button>
          <HeadBtn icon="search" label="Search" onClick={() => nav.push('search')} />
          <HeadBtn icon="nahl" label="Ask Nahl" active={showDrawer} onClick={() => setNahlOpen(!nahl)} />
          <HeadBtn icon={s.dark ? 'sun' : 'moon'} label="Theme" onClick={() => store.set((d) => { d.dark = !d.dark; })} />
          <HeadBtn icon="bell" label="Notifications" dot={unread} onClick={() => shortcut('notifications')} />
          <button onClick={() => shortcut('settings')} aria-label="Account" style={{ marginLeft: 6, width: 42, height: 42, borderRadius: 21, border: '1px solid var(--ink)', background: 'none', color: 'var(--ink)', fontSize: 13.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>{initials(s.user.name || 'Savvy Bee')}</button>
        </header>
        <div style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'center', padding: dashboard ? '4px 36px 0' : '0 24px' }}>
          <div style={{ width: '100%', maxWidth: dashboard ? 1240 : 780, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>{children}</div>
        </div>
      </main>

      {showDrawer && (
        <aside style={{ position: 'fixed', top: 12, right: 12, bottom: 12, width: 400, zIndex: 40, borderRadius: 20, boxShadow: '0 24px 64px rgba(15,15,13,.22), inset 0 0 0 1px var(--border)', display: 'flex', flexDirection: 'column', paddingTop: 12, minHeight: 0, background: 'var(--bg)', overflow: 'hidden', animation: 'fadeUp .2s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 14px' }}><button onClick={() => setNahlOpen(false)} aria-label="Close Nahl" style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 6 }}><Icon n="x" s={18} c="var(--ink2)" /></button></div>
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

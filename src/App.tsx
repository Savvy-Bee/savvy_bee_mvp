import { useEffect, useState, type ReactNode } from 'react';
import { store, useApp } from './store';
import { NavCtx, type Nav, type Route, type Tab } from './nav';
import { Icon } from './ui/icons';
import { Toaster } from './ui/kit';
import { Welcome, Intro, Phone as PhoneStep, Otp, Unlock, Setup, Armed } from './screens/onboarding';
import { Home } from './screens/home';
import { Spend, Transactions, Budgets, Heatmap, Subscriptions, SafeExplainer, LinkBank, BankDetail } from './screens/spend';
import { Wallet, Fund } from './screens/wallet';
import { Transfer } from './screens/transfer';
import { Bills, Receipt } from './screens/bills';
import { Save, GoalDetail, GoalNew } from './screens/save';
import { Nahl } from './screens/nahl';
import { Hive, CircleDetail, Invest, Notifications, Settings, Kyc, FloorScreen } from './screens/more';

const TABS: [Tab, string, string][] = [['home', 'Home', 'home'], ['spend', 'Spend', 'card'], ['save', 'Save', 'saveTab'], ['invest', 'Invest', 'invest'], ['nahl', 'Nahl', 'nahl'], ['hive', 'Hive', 'hive']];

function routeEl(r: Route): ReactNode {
  const p = r.params ?? {};
  switch (r.name) {
    case 'wallet': return <Wallet request={p.request} />;
    case 'fund': return <Fund from={p.from} />;
    case 'transfer': return <Transfer />;
    case 'bills': return <Bills cat={p.cat} />;
    case 'receipt': return <Receipt id={p.id} />;
    case 'transactions': return <Transactions search={p.search} />;
    case 'budgets': return <Budgets />;
    case 'heatmap': return <Heatmap />;
    case 'subs': return <Subscriptions />;
    case 'safe': return <SafeExplainer />;
    case 'linkBank': return <LinkBank />;
    case 'bank': return <BankDetail id={p.id} />;
    case 'goal': return <GoalDetail id={p.id} />;
    case 'goalNew': return <GoalNew />;
    case 'circle': return <CircleDetail id={p.id} />;
    case 'notifications': return <Notifications />;
    case 'settings': return <Settings />;
    case 'kyc': return <Kyc step={p.step} />;
    case 'floor': return <FloorScreen />;
    default: return null;
  }
}

const tabEl = (t: Tab) => ({ home: <Home />, spend: <Spend />, save: <Save />, invest: <Invest />, nahl: <Nahl />, hive: <Hive /> }[t]);

// Shared so the Screens menu can drive navigation from outside the phone.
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

function StatusBar() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => { const h = setInterval(() => setT(new Date()), 30_000); return () => clearInterval(h); }, []);
  return (
    <div style={{ height: 50, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 32px 0 36px', fontSize: 15, fontWeight: 600 }}>
      <span>{t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
      <span style={{ fontSize: 13.5, fontWeight: 500 }}>5G&nbsp;&nbsp;100%</span>
    </div>
  );
}

const SCREENS: [string, [string, () => void][]][] = [
  ['Onboarding', [
    ['Welcome', () => store.set((d) => { d.stage = 'welcome'; })], ['Intro', () => store.set((d) => { d.stage = 'intro'; })], ['Phone number', () => store.set((d) => { d.stage = 'phone'; })],
    ['Enter the code', () => store.set((d) => { d.stage = 'otp'; if (!d.user.phone) d.user.phone = '8030000000'; })], ['Unlock checklist', () => store.set((d) => { d.stage = 'unlock'; })],
    ['Setup steps 01–08', () => store.set((d) => { d.stage = 'setup'; })], ['Cockpit armed', () => store.set((d) => { d.stage = 'armed'; })],
  ]],
  ['Tabs', TABS.map(([k, l]) => [l, () => app(() => navRef?.go(k))])],
  ['Spend', [
    ['Wallet & account number', () => app(() => navRef?.push('wallet'))], ['Add money', () => app(() => navRef?.push('fund'))], ['Request', () => app(() => navRef?.push('wallet', { request: true }))],
    ['Transfer', () => app(() => navRef?.push('transfer'))], ['Pay bills', () => app(() => navRef?.push('bills'))], ['Airtime & data', () => app(() => navRef?.push('bills', { cat: 'airtime' }))],
    ['Electricity', () => app(() => navRef?.push('bills', { cat: 'electricity' }))], ['Link a bank (Mono)', () => app(() => navRef?.push('linkBank'))],
    ['Safe to spend', () => app(() => navRef?.push('safe'))], ['Budgets', () => app(() => navRef?.push('budgets'))], ['Heatmap', () => app(() => navRef?.push('heatmap'))],
    ['Subscriptions', () => app(() => navRef?.push('subs'))], ['Transactions', () => app(() => navRef?.push('transactions'))],
  ]],
  ['Account', [['KYC & limits', () => app(() => navRef?.push('kyc'))], ['Safety Floor', () => app(() => navRef?.push('floor'))], ['Notifications', () => app(() => navRef?.push('notifications'))], ['Settings', () => app(() => navRef?.push('settings'))]]],
];
function app(fn: () => void) { if (store.get().stage !== 'app') store.set((d) => { d.stage = 'app'; }); setTimeout(fn, 30); }

function ScreensMenu({ onClose }: { onClose: () => void }) {
  const s = useApp();
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,13,.35)' }} />
      <div className="noscroll" style={{ position: 'relative', width: 300, maxWidth: '86vw', background: '#1C1917', color: '#F3F1EC', overflowY: 'auto', padding: '22px 20px 30px', fontFamily: 'var(--sans)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ fontSize: 20, fontWeight: 500 }}>Screens</div><button onClick={onClose} style={{ border: 'none', background: 'none' }}><Icon n="x" s={20} c="#B5B0A6" /></button></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '18px 0 6px' }}>
          <button onClick={() => { store.loadDemo(); onClose(); }} style={menuBtn(true)}>Load demo persona (₦1,575,900)</button>
          <button onClick={() => { store.reset(); onClose(); }} style={menuBtn()}>Start as a new user</button>
          <button onClick={() => store.set((d) => { d.chaos = !d.chaos; })} style={menuBtn()}>Chaos mode: {s.chaos ? 'ON' : 'OFF'}</button>
        </div>
        {SCREENS.map(([g, items]) => (
          <div key={g}>
            <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.14em', color: '#77746E', margin: '20px 0 6px', textTransform: 'uppercase' }}>{g}</div>
            {items.map(([l, fn]) => <button key={l} onClick={() => { fn(); onClose(); }} style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', background: 'none', color: '#F3F1EC', fontSize: 14.5, padding: '8px 0', cursor: 'pointer' }}>{l}</button>)}
          </div>
        ))}
      </div>
    </div>
  );
}
const menuBtn = (primary = false) => ({ border: 'none', borderRadius: 12, padding: '11px 12px', fontSize: 13.5, textAlign: 'left' as const, background: primary ? '#EF9F27' : '#2E2C28', color: primary ? '#1C1917' : '#F3F1EC', cursor: 'pointer', fontFamily: 'inherit' });

export default function App() {
  const s = useApp();
  const [menu, setMenu] = useState(false);
  const [w, setW] = useState(() => ({ x: window.innerWidth, y: window.innerHeight }));
  useEffect(() => { const f = () => setW({ x: window.innerWidth, y: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const framed = w.x >= 600 && w.y >= 560;
  const scale = framed ? Math.min(1, (w.y - 40) / 880) : 1;

  const screen = (
    <div className={s.dark ? 'dark' : ''} style={{ width: '100%', height: '100%', background: 'var(--bg)', color: 'var(--ink)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', fontFamily: 'var(--sans)' }}>
      {framed && <StatusBar />}
      <Stage />
      <Toaster />
    </div>
  );

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'grid', placeItems: 'center', background: framed ? 'var(--stage)' : 'var(--bg)', overflow: 'hidden' }}>
      <button onClick={() => setMenu(true)} style={{ position: 'fixed', top: framed ? 22 : 'auto', bottom: framed ? 'auto' : 92, left: framed ? 22 : 'auto', right: framed ? 'auto' : 12, zIndex: 100, display: 'flex', alignItems: 'center', gap: 10, border: 'none', borderRadius: 30, background: 'rgba(28,25,23,.86)', color: '#fff', padding: framed ? '12px 20px' : '9px 12px', fontSize: framed ? 17 : 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' }}>
        <Icon n="menu" s={framed ? 20 : 16} c="#fff" />{framed && 'Screens'}
      </button>
      {framed && <button onClick={() => store.set((d) => { d.chaos = !d.chaos; })} style={{ position: 'fixed', bottom: 22, left: 22, zIndex: 100, border: 'none', borderRadius: 30, background: s.chaos ? '#A32D2D' : '#fff', color: s.chaos ? '#fff' : '#1C1917', padding: '11px 18px', fontSize: 16, cursor: 'pointer', boxShadow: '0 2px 10px rgba(0,0,0,.08)', fontFamily: 'var(--sans)' }}>Chaos&nbsp;&nbsp;<b style={{ fontWeight: 500 }}>{s.chaos ? 'ON' : 'OFF'}</b></button>}
      {framed ? (
        <div style={{ width: 421, height: 880, transform: `scale(${scale})`, background: '#1C1917', borderRadius: 60, padding: 14, boxShadow: '0 20px 60px rgba(0,0,0,.18)', flex: 'none' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: 47, overflow: 'hidden', position: 'relative' }}>
            {screen}
            <div style={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', width: 120, height: 35, background: '#0F0F0D', borderRadius: 20, zIndex: 300 }} />
          </div>
        </div>
      ) : <div style={{ width: '100%', height: '100%' }}>{screen}</div>}
      {menu && <ScreensMenu onClose={() => setMenu(false)} />}
    </div>
  );
}

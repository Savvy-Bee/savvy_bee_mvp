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

const P = (name: string, params?: Record<string, any>): [string, () => void] => [name, () => {}];
const go = (route: string, params?: Record<string, any>) => () => app(() => navRef?.push(route, params));
const tab = (t: Tab) => () => app(() => navRef?.go(t));
const SCREENS: [string, [string, () => void][]][] = [
  ['Start here', [
    ['01 Onboarding · welcome', () => store.set((d) => { d.stage = 'welcome'; })], ['01 Onboarding · intro', () => store.set((d) => { d.stage = 'intro'; })], ['01 Onboarding · phone', () => store.set((d) => { d.stage = 'phone'; })],
    ['01 Onboarding · code', () => store.set((d) => { d.stage = 'otp'; if (!d.user.phone) d.user.phone = '8030000000'; })], ['01 Onboarding · unlock checklist', () => store.set((d) => { d.stage = 'unlock'; })],
    ['01 Onboarding · setup 01–08', () => store.set((d) => { d.stage = 'setup'; })], ['01 Onboarding · cockpit armed', () => store.set((d) => { d.stage = 'armed'; })],
    ['02 Open Wallet', go('openWallet')], ['03–07 First runs (new user)', () => { store.reset(); store.set((d) => { d.stage = 'app'; d.user.name = 'Ope Ogundipe'; d.user.phone = '8030000000'; }); }],
  ]],
  ['Home', [['08 Home', tab('home')], ['09 Transactions', go('activity')], ['10 Money Graph', go('moneyGraph')], ['11 Financial Twin', go('twin')], ['12 Milestone Memory', go('milestones')], ['13 Scenarios', go('scenarios')], ['14 Shortfall Predictor', go('forecast')], ['15 Settings', go('settings')], ['Search', go('search')], ['Notifications', go('notifications')], ['Payday plan', go('paydayPlan')], ['Momentum', go('momentum')]]],
  ['Spend', [['16 Spend', tab('spend')], ['Recurring', go('subs')], ['Spending heatmap', go('heatmap')], ['Edit budgets', go('editBudgets')], ['Send / Pay', go('transfer')], ['Wallet & account number', go('wallet')], ['Add money', go('fund')], ['Request', go('wallet', { request: true })], ['Pay bills', go('bills')], ['Airtime & data', go('bills', { cat: 'airtime' })], ['Electricity', go('bills', { cat: 'electricity' })], ['Link a bank (Mono)', go('linkBank')], ['All accounts', go('accounts')], ['Safe to spend', go('safe')], ['KYC & limits', go('kyc')]]],
  ['Save & circles', [['17 Save', tab('save')], ['18 Save Together', go('saveTogether')], ['19 Group Goal', go('groupGoal', { id: 'detty' })], ['20 Group Detail', go('groupPreview', { id: 'yaba' })], ['21 Group Decision', go('decision')], ['22 Savings Rules', go('rules')], ['23 Savings Trust', go('yield')], ['24 Circle Join', go('join', { id: 'yaba' })], ['25 Savvy Circle', go('circle')], ['26 Cycle States', go('cycle')], ['27 Compound Loop', go('loop')], ['28 Invite', go('invite')], ['29 Nahl Group Register', go('register')], ['Lock spectrum', go('lock')], ['GoldNest', go('hedge', { id: 'gold' })], ['New capsule', go('goalNew')], ['Stress preview', go('stress')]]],
  ['Invest', [['30 Invest', tab('invest')], ['31 My Portfolio', go('portfolio')], ['32 Stock Screener', go('screener')], ['33 Stock Detail', go('stock', { t: 'DANGCEM' })], ['34 Buy Order Ticket', go('ticket', { t: 'DANGCEM', side: 'buy' })], ['35 Sell Order Ticket', go('ticket', { t: 'DANGCEM', side: 'sell' })], ['36 Confirm Investment', go('confirmInvest', { amount: 50000 })], ['37 Rebalance', go('rebalance')], ['38 Risk Profile', go('riskProfile')], ['39 Portfolio Simulation', go('simulation')], ['40 Quarterly Audit', go('audit')], ['41 Co-Own Asset', go('coown', { id: 'epe' })], ['42 Investment Circle', go('club', { id: 'ngx-blue' })], ['Funds', go('funds')], ['Tax · 2026', go('invPage', { page: 'tax' })]]],
  ['Nahl & Hive', [['43 Nahl Experience', tab('nahl')], ['Daily briefing', go('briefing')], ['44 Hive', tab('hive')], ['Hive · Marketplace', go('hive', { tab: 'Marketplace' })], ['45 Trust & Escrow', go('trust')]]],
];
void P;
// QA hook: lets the test harness open any route.
(window as any).__sb = { nav: () => navRef, routes: Object.keys(ROUTES), store };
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

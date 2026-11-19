// Home group screens: Open Wallet, Activity, transaction detail, search, Money Graph, Financial Twin,
// Milestone Memory, Scenarios, Goal forecast, Settings and its pages, plus small extrapolated routes.
import { useMemo, useState } from 'react';
import { store, useApp } from '../store';
import { feed, fmt, dayLabel, monthName, positions, tierOf, initials, monthStats, safeToSpend } from '../engine';
import { TIERS } from '../config';
import { Icon, BeeMark } from '../ui/icons';
import { Card, Tile, Btn, Footer, Scroll, Toggle, toast, Sheet, Field, Empty } from '../ui/kit';
import { NavHeader, IconBtn, Seg, Chips, NahlCard, PillBtn, Lines, walk, Stat, Table, RadioCard, Label, ListCard, LRow, Info, Dark, Legend, Tag } from '../ui/kit2';
import { useNav } from '../nav';
import { AskBar, useDone, useMoney } from './shared';
import { MILESTONES, TWINS, SCENARIOS, FORECAST_GOALS } from '../data/demo';
import { ensureWallet } from '../services';
import type { Txn } from '../model';

const Moon = () => { const s = useApp(); return <IconBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const Page = ({ children }: { children: React.ReactNode }) => <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{children}</div>;

// ---------------------------------------------------------------- 02 Open Wallet
export function OpenWallet() {
  const s = useApp();
  const nav = useNav();
  const [busy, setBusy] = useState(false);
  const open = async () => {
    if (!s.user.bvn && !s.user.nin) { nav.replace('kyc', { step: 'bvn' }); toast('CBN needs your BVN or NIN first'); return; }
    setBusy(true); await ensureWallet(s.user.bvn ? '22222222222' : undefined, s.user.nin ? '11111111111' : undefined); setBusy(false); nav.replace('wallet');
  };
  return (
    <Page>
      <NavHeader onBack={nav.back} right={<Moon />} />
      <Scroll pad={24}>
        <div style={{ width: 62, height: 62, borderRadius: 16, background: '#EBD9AE', display: 'grid', placeItems: 'center', marginTop: 10 }}><Icon n="wallet" s={28} c="#B8860B" /></div>
        <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 22, lineHeight: 1.15 }}>Open your Savvy<br />Bee Wallet</div>
        <div style={{ fontSize: 15, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 12 }}>A free, instant account held in CBN-licensed custody. It's the transactable core of Savvy Bee: spend, save and invest from one balance.</div>
        <Card style={{ marginTop: 22, padding: '4px 16px' }}>
          {[['bolt', 'amber', 'Free & instant', 'No fees, open in under a minute'], ['shield', 'teal', 'NDIC-insured', 'Your balance is protected by law'], ['card', 'blue', 'One balance, everything', 'Spend, save and invest from here'], ['robot', 'coral', 'Nahl-protected', 'Warned before any dip below your floor']].map(([i, t, a, b], k) => (
            <LRow key={a} icon={i} tone={t} title={a} sub={b} last={k === 3} />
          ))}
        </Card>
        {!s.user.bvn && !s.user.nin && <div style={{ marginTop: 14 }}><Info icon="info">CBN rules need your BVN or NIN before we can open an account in your name. We'll ask for it next.</Info></div>}
      </Scroll>
      <Footer>
        <Btn loading={busy} onClick={open}>Open my wallet</Btn>
        <div className="mono" style={{ textAlign: 'center', fontSize: 10, letterSpacing: '.12em', color: 'var(--ink3)', marginTop: 14 }}>CBN-LICENSED CUSTODY · NDIC-INSURED · LAGOS, NG</div>
      </Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- 09 Activity
const KIND: Record<string, string> = { All: '', Income: 'in', Spend: 'out', Savings: 'Savings', Invest: 'Investing' };
export function txnIcon(t: Txn): [string, string] {
  if (t.direction === 'in') return ['arrowDown', 'teal'];
  if (t.category === 'Savings') return ['arrowUp', 'blue'];
  if (t.category === 'Investing') return ['invest', 'purple'];
  return ['bag', 'grey'];
}
export function Activity({ search }: { search?: boolean }) {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const [f, setF] = useState<keyof typeof KIND>('All');
  const [q, setQ] = useState('');
  const [showQ, setShowQ] = useState(!!search);
  const now = new Date();
  const all = feed(s);
  const month = all.filter((t) => { const d = new Date(t.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
  const moneyIn = month.filter((t) => t.direction === 'in' && !t.internal).reduce((a, t) => a + t.amount, 0);
  const moneyOut = month.filter((t) => t.direction === 'out' && !t.internal).reduce((a, t) => a + t.amount, 0);
  const rows = all.filter((t) => (f === 'All' || (f === 'Income' ? t.direction === 'in' : f === 'Spend' ? t.direction === 'out' && !['Savings', 'Investing'].includes(t.category) : t.category === KIND[f])) && (!q || `${t.narration} ${t.category}`.toLowerCase().includes(q.toLowerCase())));
  const groups: [string, Txn[]][] = [];
  for (const t of rows) { const l = dayLabel(t.date); const key = l === 'Today' || l === 'Yesterday' ? l : 'Earlier'; const g = groups.find((x) => x[0] === key); g ? g[1].push(t) : groups.push([key, [t]]); }
  return (
    <Page>
      <NavHeader title="Activity" onBack={nav.back} right={<IconBtn icon="search" onClick={() => setShowQ(!showQ)} />} />
      <Scroll>
        {showQ && <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input)', borderRadius: 14, padding: '0 14px', height: 44, marginBottom: 12 }}><Icon n="search" s={17} c="var(--ink3)" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search merchants or categories" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 16, color: 'var(--ink)' }} /></div>}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="label">This month</div><span style={{ fontSize: 13, color: 'var(--ink2)' }}>{monthName()} ▾</span></div>
          <div style={{ display: 'flex', gap: 30, marginTop: 12 }}>
            <div><div className="label" style={{ fontSize: 10 }}>Money in</div><div className="mono" style={{ fontSize: 21, color: 'var(--teal)', marginTop: 4 }}>+{m(moneyIn)}</div></div>
            <div><div className="label" style={{ fontSize: 10 }}>Money out</div><div className="mono" style={{ fontSize: 21, marginTop: 4 }}>−{m(moneyOut)}</div></div>
          </div>
          <div style={{ height: 5, borderRadius: 3, background: 'var(--input)', marginTop: 14 }}><div style={{ width: `${Math.min(100, (moneyIn / Math.max(1, moneyIn + moneyOut)) * 100)}%`, height: '100%', borderRadius: 3, background: 'var(--teal)' }} /></div>
        </Card>
        <div style={{ margin: '14px 0 4px' }}><Chips options={Object.keys(KIND) as (keyof typeof KIND)[]} value={f} onChange={setF} dots={{ Income: 'var(--teal)', Spend: 'var(--ink3)', Savings: 'var(--blue)', Invest: 'var(--indigo)' }} /></div>
        {!rows.length && <Empty icon="receipt" title="Nothing here" body="Try another filter." />}
        {groups.map(([g, list]) => (
          <div key={g}>
            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '18px 0 4px' }}><div className="label">{g}</div><div className="mono" style={{ fontSize: 12, color: 'var(--ink3)' }}>{fmt(list.reduce((a, t) => a + (t.direction === 'in' ? t.amount : -t.amount), 0), { sign: true, short: true })}</div></div>
            {list.map((t, i) => { const [ic, tone] = txnIcon(t); return (
              <LRow key={t.id} icon={ic} tone={tone} last={i === list.length - 1} onClick={() => nav.push('txn', { id: t.id })} title={t.narration} sub={`${t.category} · ${t.source === 'wallet' ? 'Savvy Bee' : s.accounts.find((a) => a.id === t.source)?.name ?? 'Bank'}`}
                right={<span style={{ color: t.direction === 'in' ? 'var(--teal)' : 'var(--ink)' }}>{t.direction === 'in' ? '+' : '−'}{m(t.amount)}</span>} rightSub={new Date(t.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} />); })}
          </div>
        ))}
      </Scroll>
      <AskBar placeholder="Ask Nahl about a transaction..." />
    </Page>
  );
}

export function TxnDetail({ id }: { id: string }) {
  const s = useApp();
  const nav = useNav();
  const t = feed(s).find((x) => x.id === id);
  const [cat, setCat] = useState(false);
  const [split, setSplit] = useState(false);
  if (!t) return <Page><NavHeader onBack={nav.back} /><Empty icon="receipt" title="Transaction not found" body="" /></Page>;
  const [ic, tone] = txnIcon(t);
  const src = t.source === 'wallet' ? 'Savvy Bee Wallet' : s.accounts.find((a) => a.id === t.source)?.name ?? 'Bank';
  return (
    <Page>
      <NavHeader title="Transaction" onBack={nav.back} />
      <Scroll>
        <div style={{ textAlign: 'center', marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Tile n={ic} tone={tone} size={56} /></div>
          <div style={{ fontSize: 17, fontWeight: 500, marginTop: 14 }}>{t.narration}</div>
          <div className="mono" style={{ fontSize: 34, fontWeight: 500, marginTop: 8, color: t.direction === 'in' ? 'var(--teal)' : 'var(--ink)' }}>{t.direction === 'in' ? '+' : '−'}{fmt(t.amount)}</div>
          <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 4 }}>{new Date(t.date).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
        </div>
        <Table style={{ marginTop: 22 }} rows={[['Category', <span onClick={() => setCat(true)} style={{ color: 'var(--amber)', cursor: 'pointer' }}>{t.category} ✎</span>], ['Account', src], ['Status', 'Completed', 'var(--teal)'], ['Reference', t.id.slice(0, 16)]]} />
        <div style={{ marginTop: 14 }}><NahlCard>{t.direction === 'in' ? 'Logged as income. If it is a refund or a transfer between your accounts, re-categorise it so your momentum stays honest.' : `This is your ${['3rd', '5th', '2nd'][t.amount % 3]} ${t.category.toLowerCase()} spend this month. You have ${fmt(Math.max(0, 2_000_000 - t.amount), { short: true })} left on that budget rail.`}</NahlCard></div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <Btn variant="light" icon="swap" onClick={() => setSplit(true)}>Split</Btn>
          <Btn variant="light" icon="alert" onClick={() => toast('Reported. We will look into it within 24 hours.')}>Report</Btn>
        </div>
      </Scroll>
      <Sheet open={cat} onClose={() => setCat(false)} title="Change category">
        {['Food delivery', 'Transport', 'Data', 'Utilities', 'Entertainment', 'Shopping', 'Bills', 'Income', 'Transfers'].map((c) => <LRow key={c} title={c} right={c === t.category ? '✓' : ''} onClick={() => { toast(`Moved to ${c}. Nahl will remember this merchant.`); setCat(false); }} />)}
      </Sheet>
      <Sheet open={split} onClose={() => setSplit(false)} title="Split with friends">
        <div style={{ fontSize: 14, color: 'var(--ink2)', marginBottom: 14 }}>Each person gets a request for {fmt(Math.round(t.amount / 3))}, paid straight into your wallet.</div>
        {['Tunde A.', 'Chidi N.'].map((n) => <LRow key={n} title={n} right={fmt(Math.round(t.amount / 3))} />)}
        <div style={{ marginTop: 16 }}><Btn onClick={() => { setSplit(false); toast('Requests sent'); }}>Send requests</Btn></div>
      </Sheet>
    </Page>
  );
}

export function Search() {
  const s = useApp();
  const nav = useNav();
  const [q, setQ] = useState('');
  const items: [string, string, string, () => void][] = [
    ['Activity', 'list', 'Every transaction', () => nav.push('activity')], ['Money Graph', 'data', 'Where your income goes', () => nav.push('moneyGraph')], ['Scenarios', 'sliders', 'What if life changed', () => nav.push('scenarios')],
    ['Financial Twin', 'user', 'Who you want to become', () => nav.push('twin')], ['Milestones', 'trophy', 'Your private wins', () => nav.push('milestones')], ['Goal forecast', 'calendar', 'Which goals land on time', () => nav.push('forecast')],
    ['Savings rules', 'repeat', 'Automatic saving', () => nav.push('rules')], ['Yield & safety', 'shield', 'Where your savings sit', () => nav.push('yield')], ['Recurring', 'repeat', 'Subscriptions & bills', () => nav.push('subs')],
    ['Stock screener', 'invest', 'Top movers on NGX', () => nav.push('screener')], ['Trust & escrow', 'shield', 'How circles hold money', () => nav.push('trust')], ['Settings', 'settings', 'Profile, security, limits', () => nav.push('settings')],
  ];
  const txns = q ? feed(s).filter((t) => t.narration.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const hits = items.filter((x) => !q || `${x[0]} ${x[2]}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 16px 12px' }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input)', borderRadius: 14, padding: '0 14px', height: 46 }}><Icon n="search" s={17} c="var(--ink3)" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Savvy Bee" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 16, color: 'var(--ink)' }} /></div>
        <button onClick={nav.back} style={{ border: 'none', background: 'none', fontSize: 15, color: 'var(--ink2)', cursor: 'pointer', padding: '10px 4px', margin: '-10px 0' }}>Cancel</button>
      </div>
      <Scroll>
        {txns.length > 0 && <><Label style={{ marginTop: 4 }}>Transactions</Label>{txns.map((t, i) => <LRow key={t.id} icon={txnIcon(t)[0]} tone={txnIcon(t)[1]} title={t.narration} sub={dayLabel(t.date)} right={fmt(t.amount)} last={i === txns.length - 1} onClick={() => nav.push('txn', { id: t.id })} />)}</>}
        <Label style={{ marginTop: txns.length ? 24 : 4 }}>{q ? 'Screens' : 'Jump to'}</Label>
        {hits.map(([t, i, sub, fn], k) => <LRow key={t} icon={i} title={t} sub={sub} onClick={fn} chevron last={k === hits.length - 1} />)}
      </Scroll>
    </Page>
  );
}

// ---------------------------------------------------------------- 10 Money Graph (Sankey)
type Per = 'Month' | 'Quarter' | 'Annual';
const TREE: [string, string, [string, number][]][] = [
  ['Spend', '#D4537E', [['Food', 25], ['Transport', 12], ['Data', 10], ['Other', 40]]],
  ['Save', '#185FA5', [['Emergency', 20], ['Rent', 30], ['Laptop', 10]]],
  ['Invest', '#3C3489', [['Funds', 25], ['Stocks', 15]]],
  ['Spendable', '#0D7A5F', []],
];
export function MoneyGraph() {
  const nav = useNav();
  const [per, setPer] = useState<Per>('Month');
  const [tree, setTree] = useState(() => TREE.map(([n, c, k]) => [n, c, k.map(([a, b]) => [a, b] as [string, number])] as [string, string, [string, number][]]));
  const mult = per === 'Month' ? 1 : per === 'Quarter' ? 3 : 12;
  const spendableBase = 133;
  const groupTotals = tree.map(([n, , kids]) => (n === 'Spendable' ? spendableBase : kids.reduce((a, k) => a + k[1], 0)));
  const total = groupTotals.reduce((a, b) => a + b, 0);
  const H = 360, W = 330, gap = 14;
  const scale = (H - gap * 3) / total;
  const lab = (k: number) => { const v = k * mult; return v >= 1000 ? `₦${(v / 1000).toFixed(2).replace(/\.?0+$/, '')}M` : `₦${Math.round(v)}k`; };
  // layout
  let y = 0; const mids = groupTotals.map((t) => { const r = { y, h: t * scale }; y += t * scale + gap; return r; });
  const leaves: { name: string; v: number; y: number; h: number; c: string; g: number }[] = [];
  let ly = 0; tree.forEach(([, c, kids], g) => kids.forEach(([n, v]) => { const lh = Math.max(4, v * scale * 0.7); leaves.push({ name: n, v, y: ly, h: lh, c, g }); ly += Math.max(lh, 24) + 7; }));
  const redirect = (g: number, name: string) => {
    if (tree[g][0] !== 'Spend') { toast('Tap a spending stream to redirect it'); return; }
    setTree((t) => t.map(([n, c, kids], gi) => {
      if (gi === g) return [n, c, kids.map(([a, b]) => [a, a === name ? Math.round(b * 0.9 * 10) / 10 : b] as [string, number])];
      if (n === 'Save') return [n, c, kids.map(([a, b]) => [a, a === 'Emergency' ? Math.round((b + (tree[g][2].find((k) => k[0] === name)?.[1] ?? 0) * 0.1) * 10) / 10 : b] as [string, number])];
      return [n, c, kids];
    }));
    toast(`Redirected ~10% of ${name} to Emergency. Watch the cascade.`);
  };
  const xL = 8, xM = 150, xR = 262;
  return (
    <Page>
      <NavHeader title="The Money Graph" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div className="label">Income · this {per === 'Annual' ? 'year' : per.toLowerCase()}</div>
        <div className="mono" style={{ fontSize: 30, fontWeight: 500, margin: '4px 0 12px' }}>{lab(320)}</div>
        <Seg options={['Month', 'Quarter', 'Annual'] as Per[]} value={per} onChange={setPer} />
        <div style={{ fontSize: 12.5, color: 'var(--ink2)', margin: '12px 0', lineHeight: 1.5 }}>Every naira, left to right. Tap a spending stream to redirect ~10% and watch the cascade.</div>
        <svg viewBox={`0 0 ${W} ${H + 20}`} width="100%" style={{ display: 'block' }}>
          <rect x={xL} y={0} width={8} height={H} fill="#27500A" rx={2} />
          {tree.map(([n, c], g) => { const sy = (groupTotals.slice(0, g).reduce((q, v) => q + v, 0) / total) * H; const sh = (groupTotals[g] / total) * H; return (
            <g key={n}>
              <path d={`M${xL + 8},${sy} C${(xL + xM) / 2},${sy} ${(xL + xM) / 2},${mids[g].y} ${xM},${mids[g].y} L${xM},${mids[g].y + mids[g].h} C${(xL + xM) / 2},${mids[g].y + mids[g].h} ${(xL + xM) / 2},${sy + sh} ${xL + 8},${sy + sh} Z`} fill={c} opacity={0.18} />
              <rect x={xM} y={mids[g].y} width={8} height={mids[g].h} fill={c} rx={2} />
              <text x={xM - 6} y={mids[g].y + mids[g].h / 2 - 2} textAnchor="end" fontSize="10.5" fill="var(--ink)">{n}</text>
              <text x={xM - 6} y={mids[g].y + mids[g].h / 2 + 11} textAnchor="end" fontSize="10" fill="var(--ink3)" fontFamily="var(--mono)">{lab(groupTotals[g])}</text>
            </g>); })}
          {tree.map(([, c], g) => { let off = mids[g].y; return leaves.filter((l) => l.g === g).map((l) => { const h = (l.v / groupTotals[g]) * mids[g].h; const o = off; off += h; return (
            <g key={l.name} onClick={() => redirect(g, l.name)} style={{ cursor: 'pointer' }}>
              <path d={`M${xM + 8},${o} C${(xM + xR) / 2},${o} ${(xM + xR) / 2},${l.y} ${xR},${l.y} L${xR},${l.y + l.h} C${(xM + xR) / 2},${l.y + l.h} ${(xM + xR) / 2},${o + h} ${xM + 8},${o + h} Z`} fill={c} opacity={0.22} />
              <rect x={xR} y={l.y} width={7} height={l.h} fill={c} rx={2} />
              <text x={xR + 12} y={l.y + 8} fontSize="10.5" fill="var(--ink)">{l.name}</text>
              <text x={xR + 12} y={l.y + 20} fontSize="10" fill="var(--ink3)" fontFamily="var(--mono)">{lab(l.v)}</text>
            </g>); }); })}
        </svg>
        <Legend items={[['Spend', '#D4537E'], ['Save', '#185FA5'], ['Invest', '#3C3489'], ['Spendable', '#0D7A5F']]} />
        <div style={{ marginTop: 14 }}><Btn variant="light" onClick={() => setTree(TREE.map(([n, c, k]) => [n, c, k.map(([a, b]) => [a, b] as [string, number])]))}>Reset the graph</Btn></div>
      </Scroll>
      <AskBar placeholder="Ask Nahl where your money goes..." />
    </Page>
  );
}

// ---------------------------------------------------------------- 11 Financial Twin
export function Twin({ id }: { id?: string }) {
  const nav = useNav();
  const [own, setOwn] = useState(false);
  const [desc, setDesc] = useState('');
  if (id) return <TwinDetail id={id} />;
  return (
    <Page>
      <NavHeader title="Your Financial Twin" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ fontSize: 22, fontWeight: 500, letterSpacing: '-0.02em' }}>Who do you want to become?</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 0 18px' }}>Pick a financial archetype. Nahl models the month-by-month decisions that get you there, then shows the gap between your path and theirs.</div>
        {TWINS.map((t) => <RadioCard key={t.id} on={false} icon={t.icon} iconTone={t.tone} title={t.name} sub={t.line} onClick={() => nav.push('twin', { id: t.id })} />)}
        <div className="press" onClick={() => setOwn(true)} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, border: '1.5px dashed var(--border)', background: 'var(--input)' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--card)', display: 'grid', placeItems: 'center' }}><Icon n="plus" s={18} /></div>
          <div><div style={{ fontSize: 15, fontWeight: 500 }}>Describe your own</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>Tell Nahl who you want to become: age, net worth, lifestyle</div></div>
        </div>
      </Scroll>
      <Sheet open={own} onClose={() => setOwn(false)} title="Describe your own twin">
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="35, own a home in Abuja, ₦30M invested, take every August off…" rows={4} style={{ width: '100%', borderRadius: 14, border: 'none', background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', padding: 14, fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', resize: 'none', outline: 'none' }} />
        <div style={{ marginTop: 14 }}><Btn disabled={desc.length < 10} onClick={() => { setOwn(false); toast('Nahl is modelling your twin'); setTimeout(() => nav.push('twin', { id: 'builder' }), 600); }}>Model my twin</Btn></div>
      </Sheet>
    </Page>
  );
}
function TwinDetail({ id }: { id: string }) {
  const nav = useNav();
  const t = TWINS.find((x) => x.id === id) ?? TWINS[0];
  const [ok, set] = useDone(`twin-${id}`);
  const you = walk(48, 10, 0.25, 0.5, 2), twin = Array.from({ length: 48 }, (_, i) => 10 + Math.pow(i / 47, 2.4) * 40);
  return (
    <Page>
      <NavHeader title="Your Financial Twin" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: `var(--t-${t.tone === 'purple' ? 'purple' : t.tone})`, display: 'grid', placeItems: 'center' }}><Icon n={t.icon} s={20} c={`var(--${t.tone === 'purple' ? 'indigo' : t.tone})`} /></div>
          <div style={{ flex: 1 }}><div style={{ fontSize: 17, fontWeight: 500 }}>{t.name}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', lineHeight: 1.4 }}>{t.line}</div></div>
          <span onClick={nav.back} style={{ fontSize: 13, color: 'var(--amber)', cursor: 'pointer' }}>Change</span>
        </div>
        <Card style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><div className="label">Two paths · 48 months</div><Legend items={[['You', 'var(--teal)'], ['Twin', '#B8893A']]} /></div>
          <Lines height={140} series={[{ data: twin, color: '#B8893A', fill: true }, { data: you, color: 'var(--teal)' }]} xLabels={['now', '2 yrs', `4 yrs · ${t.target}`]} />
        </Card>
        <div style={{ marginTop: 12, background: 'var(--card)', borderRadius: 16, padding: 14, boxShadow: 'inset 3px 0 0 #B8893A, inset 0 0 0 1px var(--border)', display: 'flex', gap: 10 }}><Tile n="robot" tone="amber" size={26} icon={13} radius={13} /><div style={{ fontSize: 14, lineHeight: 1.55 }}>{t.note}</div></div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Stat value="+₦85k" label="your momentum now" tone="var(--teal)" /><Stat value={`+₦${t.need}k`} label="needed by month 24" tone="var(--amber)" /><Stat value={`+₦${t.gap}k`} label="the gap to close" /></div>
        <Label>The path, month by month</Label>
        {t.path.map(([when, gain, body], i) => (
          <div key={when} style={{ display: 'flex', gap: 14, paddingBottom: 18 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><div style={{ width: 8, height: 8, borderRadius: 4, background: '#B8893A', marginTop: 5 }} />{i < t.path.length - 1 && <div style={{ flex: 1, width: 1, background: 'var(--border)', marginTop: 4 }} />}</div>
            <div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="mono" style={{ fontSize: 12, color: 'var(--amber)', textTransform: 'uppercase' }}>{when}</span><span className="mono" style={{ fontSize: 12.5, color: 'var(--teal)' }}>{gain}</span></div><div style={{ fontSize: 14, lineHeight: 1.5, marginTop: 4 }}>{body}</div></div>
          </div>
        ))}
      </Scroll>
      <Footer><Btn onClick={() => set('Following this path. Nahl will check in monthly.')} disabled={ok}>{ok ? 'You are following this path' : 'Follow this path'}</Btn></Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- 12 Milestone Memory
export function Milestones() {
  const nav = useNav();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Page>
      <NavHeader title="Milestone Memory" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ fontSize: 22, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.25 }}>Your financial story, written one true step at a time.</div>
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', margin: '8px 0 16px', display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="calendar" s={13} />{MILESTONES.length} milestones · private to you · no points, ever</div>
        <Card style={{ display: 'flex', gap: 12 }}><Tile n="robot" tone="amber" size={28} icon={14} radius={14} /><div><div style={{ fontSize: 15, lineHeight: 1.5 }}>"A year ago you couldn't cover a single month. Today you're covered for eight, and you did it without one panic move."</div><div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 8 }}>Nahl · looking back with you</div></div></Card>
        <div style={{ marginTop: 18 }}>
          {MILESTONES.map((x, i) => (
            <div key={x.t} style={{ display: 'flex', gap: 14 }} onClick={() => setOpen(open === i ? null : i)} className="press">
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><Tile n={x.icon} tone={x.tone} size={28} icon={13} radius={14} />{i < MILESTONES.length - 1 && <div style={{ flex: 1, width: 1, background: 'var(--border)', margin: '4px 0' }} />}</div>
              <div style={{ flex: 1, paddingBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{x.t}</div><div style={{ fontSize: 12, color: 'var(--ink3)', flex: 'none' }}>{x.d}</div></div>
                <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 4 }}>{x.b}</div>
                {x.chip && <span className="mono" style={{ display: 'inline-block', marginTop: 8, fontSize: 11.5, background: 'var(--input)', borderRadius: 12, padding: '4px 10px' }}>● {x.chip}</span>}
                {open === i && <div style={{ marginTop: 10 }}><PillBtn variant="outline" icon="chat" onClick={() => nav.go('nahl')}>Ask Nahl about this</PillBtn></div>}
              </div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', textAlign: 'center', lineHeight: 1.5 }}>This is yours alone. Nahl remembers it so your wins never blur into the noise.</div>
      </Scroll>
      <AskBar placeholder="Ask Nahl about your journey..." />
    </Page>
  );
}

// ---------------------------------------------------------------- 13 Scenarios
export function Scenarios({ id }: { id?: string }) {
  const nav = useNav();
  if (id) return <ScenarioDetail id={id} />;
  const s = useApp();
  return (
    <Page>
      <NavHeader title="Scenarios" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ fontSize: 22, fontWeight: 500, letterSpacing: '-0.02em' }}>What if life changed?</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 0 18px' }}>Model a real life event across all three pillars (spend, save and invest) and see the next 24 months redraw. Then fork it and tune the plan.</div>
        {SCENARIOS.map((x) => (
          <div key={x.id} className="press" onClick={() => nav.push('scenario', { id: x.id })} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', marginBottom: 10 }}>
            <Tile n={x.icon} tone={x.tone} size={38} icon={17} radius={10} />
            <div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{x.name} {s.done?.[`scenario-${x.id}`] && <Tag tone="teal">Saved</Tag>}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{x.sub}</div></div><Icon n="chev" s={16} c="var(--ink3)" />
          </div>
        ))}
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', textAlign: 'center', lineHeight: 1.5, marginTop: 8 }}>Also reachable from the Nahl bar and Settings. Nothing here changes your real money, it's a sandbox.</div>
      </Scroll>
    </Page>
  );
}
function ScenarioDetail({ id }: { id: string }) {
  const nav = useNav();
  const x = SCENARIOS.find((k) => k.id === id) ?? SCENARIOS[0];
  const [ok, set] = useDone(`scenario-${x.id}`);
  const [split, setSplit] = useState(60);
  const cur = Array.from({ length: 24 }, (_, i) => 1.16 + i * 0.07);
  const scen = cur.map((v, i) => (x.drift >= 0 ? 1.16 + i * 0.07 * x.drift : 1.16 - i * 0.01) * (x.fork ? 1 + (split - 50) / 400 : 1));
  const border = x.color;
  return (
    <Page>
      <NavHeader title="Scenario" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Tile n={x.icon} tone={x.tone} size={40} icon={18} radius={11} /><div><div style={{ fontSize: 18, fontWeight: 500 }}>{x.name}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>Modelled over the next 24 months</div></div></div>
        <div style={{ marginTop: 14, background: 'var(--card)', borderRadius: 16, padding: 14, boxShadow: `inset 3px 0 0 ${border}, inset 0 0 0 1px var(--border)`, display: 'flex', gap: 10 }}><Tile n="robot" tone="blue" size={24} icon={12} radius={12} /><div style={{ fontSize: 14, lineHeight: 1.55 }}>{x.summary}</div></div>
        <Card style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}><div className="label">Net worth · 24 months</div><Legend items={[['Current', 'var(--teal)'], ['Scenario', x.color]]} /></div>
          <Lines height={140} band={{ data: scen, spread: 0.05, color: x.color }} series={[{ data: cur, color: 'var(--teal)', dashed: true, dot: false }, { data: scen, color: x.color }]} xLabels={['now', '12 mo', '24 mo']} />
          <div style={{ fontSize: 11.5, color: 'var(--ink3)', textAlign: 'center', marginTop: 8 }}>Shaded band = best / expected / worst case</div>
        </Card>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>{x.stats.map(([v, l, c]) => <Stat key={l} value={v} label={l} tone={c} />)}</div>
        {x.fork ? (
          <Card style={{ marginTop: 12 }}>
            <div style={{ fontSize: 14.5, fontWeight: 500, display: 'flex', gap: 8 }}><Icon n="swap" s={16} />Fork it, split the raise</div>
            <div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>Drag to share the extra ₦64k/month between saving and investing, and watch the 24-month path redraw.</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span><span className="mono" style={{ fontSize: 20, color: 'var(--blue)' }}>{split}%</span> <span style={{ fontSize: 12, color: 'var(--ink3)' }}>save</span></span><span><span style={{ fontSize: 12, color: 'var(--ink3)' }}>invest</span> <span className="mono" style={{ fontSize: 20, color: 'var(--indigo)' }}>{100 - split}%</span></span></div>
            <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', margin: '8px 0' }}><div style={{ width: `${split}%`, background: 'var(--blue)' }} /><div style={{ flex: 1, background: 'var(--indigo)' }} /></div>
            <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} style={{ width: '100%' }} aria-label="Save share" />
            <div style={{ fontSize: 12.5, color: 'var(--ink2)', display: 'flex', gap: 8, marginTop: 8 }}><Icon n="shield" s={14} c="var(--teal)" />Checked against your Safety Floor: this split keeps your emergency buffer fully intact.</div>
          </Card>
        ) : (
          <Card style={{ marginTop: 12 }}><div style={{ fontSize: 14.5, fontWeight: 500, display: 'flex', gap: 8 }}><Icon n="repeat" s={16} c="var(--coral)" />Nahl's reroute</div><div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 8 }}>{x.reroute}</div></Card>
        )}
      </Scroll>
      <Footer><Btn disabled={ok} onClick={() => set('Scenario saved. Nahl will flag it if real life starts to match.')}>{ok ? 'Saved' : 'Save this scenario'}</Btn><Btn variant="ghost" onClick={nav.back}>Back to all scenarios</Btn></Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- 14 Goal forecast (Shortfall predictor)
export function Forecast() {
  const nav = useNav();
  const [g, setG] = useState(FORECAST_GOALS[0].id);
  const [plan, setPlan] = useState(0);
  const goal = FORECAST_GOALS.find((x) => x.id === g)!;
  const [ok, set] = useDone(`forecast-${g}`);
  const need = Array.from({ length: 12 }, (_, i) => (goal.target / 11) * i);
  const yours = need.map((v) => (v * goal.reach) / goal.target);
  const fix = need.map((v, i) => v * (0.82 + (i / 11) * 0.18));
  const plans = [['Add ₦1.5k/week', `Keep your ${goal.by} date`, 'On time', 'var(--teal)'], ['Extend deadline 2 weeks', 'Same weekly amount', 'No extra', 'var(--teal)'], [`Lower target by ${fmt(goal.miss * 100, { short: true })}`, 'Reach a smaller goal on time', `−${fmt(goal.miss * 100, { short: true })}`, 'var(--red)']];
  return (
    <Page>
      <NavHeader title="Goal forecast" onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'flex', gap: 10 }}><Stat value={FORECAST_GOALS.filter((x) => x.status === 'ok').length} label="On track" tone="var(--teal)" /><Stat value={FORECAST_GOALS.filter((x) => x.status !== 'ok').length} label="At risk" tone="var(--red)" /></div>
        <div style={{ margin: '14px 0' }}><Chips options={FORECAST_GOALS.map((x) => x.name)} value={goal.name} onChange={(n) => { setG(FORECAST_GOALS.find((x) => x.name === n)!.id); setPlan(0); }} dots={Object.fromEntries(FORECAST_GOALS.map((x) => [x.name, x.dot]))} /></div>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div style={{ fontSize: 16, fontWeight: 500 }}>{goal.name}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>Target {fmt(goal.target * 100)} by {goal.by}</div></div><Tag tone={goal.status === 'ok' ? 'teal' : 'amber'}>{goal.status === 'ok' ? '✓' : '⚠'} {goal.late}</Tag></div>
          <div style={{ margin: '16px 0 8px' }}><Lines height={110} series={[{ data: need, color: 'var(--ink3)', dashed: true, dot: false, width: 1.5 }, { data: yours, color: 'var(--red)' }, { data: fix, color: 'var(--teal)' }]} /></div>
          <Legend items={[['Needed pace', 'var(--ink3)'], ['Your pace', 'var(--red)'], ['With plan', 'var(--teal)']]} />
          <div style={{ marginTop: 12, background: goal.status === 'ok' ? 'var(--t-teal)' : 'var(--t-red)', borderRadius: 12, padding: 12, fontSize: 13.5, lineHeight: 1.5 }}>
            {goal.status === 'ok' ? `At today's pace you'll reach ${fmt(goal.target * 100)} by ${goal.by}, ${goal.late.toLowerCase()}. Nothing to fix.` : `At today's pace you'll reach about ${fmt(goal.reach * 100)} by ${goal.by}, missing ${goal.name} by ${fmt(goal.miss * 100)}, roughly ${goal.late}. Pick a fix below.`}
          </div>
        </Card>
        {goal.status !== 'ok' && <>
          <Label><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="robot" s={13} c="var(--coral)" />Nahl's catch-up plans</span></Label>
          {plans.map(([t, sub, r, c], i) => <RadioCard key={t} on={plan === i} title={t} sub={sub} right={r} rightTone={c} onClick={() => setPlan(i)} />)}
        </>}
      </Scroll>
      {goal.status !== 'ok' && <Footer><Btn disabled={ok} onClick={() => set(`${plans[plan][0]} applied to ${goal.name}`)}>{ok ? 'Plan applied' : 'Apply this plan'}</Btn></Footer>}
      <AskBar placeholder="Ask Nahl about a goal's forecast" />
    </Page>
  );
}

// ---------------------------------------------------------------- 15 Settings and every page under it
export function Settings() {
  const s = useApp();
  const nav = useNav();
  const t = tierOf(s.user);
  const [out, setOut] = useState(false);
  const row = (icon: string, tone: string, title: string, sub: string | undefined, route: string, right?: string, last?: boolean, red?: boolean) => (
    <div className="press" onClick={() => (route === 'signout' ? setOut(true) : route.startsWith('setting?') ? nav.push('setting', { page: route.split('?')[1] }) : nav.push(route))} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: last ? 'none' : '1px solid var(--border)' }}>
      <Tile n={icon} tone={tone} size={34} icon={16} radius={10} />
      <div style={{ flex: 1 }}><div style={{ fontSize: 15, color: red ? 'var(--red)' : 'var(--ink)' }}>{title}</div>{sub && <div style={{ fontSize: 12, color: 'var(--ink3)' }}>{sub}</div>}</div>
      {right && <span style={{ fontSize: 13, color: 'var(--ink3)' }}>{right}</span>}<Icon n="chev" s={15} c="var(--ink3)" />
    </div>
  );
  return (
    <Page>
      <NavHeader title="Settings" onBack={nav.back} right={<IconBtn icon={s.dark ? 'moon' : 'sun'} onClick={() => store.set((d) => { d.dark = !d.dark; })} />} />
      <Scroll>
        <Card onClick={() => nav.push('setting', { page: 'personal' })} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontSize: 19, fontWeight: 500 }}>{initials(s.user.name || 'Ope O')}</div>
          <div style={{ flex: 1 }}><div style={{ fontSize: 17, fontWeight: 500 }}>{s.user.name || 'Add your name'}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>@{(s.user.name || 'you').split(' ')[0].toLowerCase()} · Lagos, NG</div><div style={{ marginTop: 6 }}><Tag tone={t ? 'teal' : 'amber'}>{t ? `✓ ${TIERS[t].name} · Verified` : 'Not verified'}</Tag></div></div><Icon n="chev" s={16} c="var(--ink3)" />
        </Card>
        {t < 3 && <div className="press" onClick={() => nav.push('kyc')} style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, background: 'var(--card)', borderRadius: 14, padding: 12, boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)' }}><Tile n="robot" tone="coral" size={24} icon={12} radius={12} /><div style={{ flex: 1, fontSize: 13 }}>Reach Tier 3 to raise your limits to ₦5M/day, takes 2 minutes.</div><Icon n="chev" s={14} c="var(--ink3)" /></div>}
        <Label>Account</Label>
        <ListCard>{row('user', 'amber', 'Personal details', undefined, 'setting?personal')}{row('shield', 'teal', 'Verification & limits', undefined, 'kyc', TIERS[t].name)}{row('card', 'blue', 'Payments & limits', undefined, 'setting?payments', undefined, true)}</ListCard>
        <Label>Security & privacy</Label>
        <ListCard>{row('shieldCheck', 'purple', 'Security', 'PIN, Face ID, 2FA, sessions', 'setting?security')}{row('lock', 'coral', 'Privacy & data', undefined, 'setting?privacy', undefined, true)}</ListCard>
        <Label>Preferences</Label>
        <ListCard>{row('robot', 'coral', 'Nahl', 'Safety Floor, autonomy, data', 'setting?nahl')}{row('bell', 'amber', 'Notifications', undefined, 'setting?notifications')}{row('info', 'blue', 'Appearance', undefined, 'setting?appearance', s.dark ? 'Dark' : 'Light', true)}</ListCard>
        <Label>Support</Label>
        <ListCard>{row('help', 'teal', 'Help & support', undefined, 'setting?help')}{row('doc', 'grey', 'Legal & about', undefined, 'setting?legal', 'v3.4.1')}{row('logout', 'grey', 'Sign out', undefined, 'signout')}{row('trash', 'red', 'Close account', undefined, 'setting?close', undefined, true, true)}</ListCard>
      </Scroll>
      <AskBar placeholder="Ask Nahl about your account..." />
      <Sheet open={out} onClose={() => setOut(false)} title="Sign out?">
        <div style={{ fontSize: 14.5, color: 'var(--ink2)', marginBottom: 18 }}>You'll need your phone number and a one-time code to get back in.</div>
        <Btn onClick={() => { store.reset(); toast('Signed out'); }}>Sign out</Btn><Btn variant="ghost" onClick={() => setOut(false)}>Stay signed in</Btn>
      </Sheet>
    </Page>
  );
}

export function SettingPage({ page }: { page: string }) {
  const s = useApp();
  const nav = useNav();
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ push: true, email: true, sms: false, bills: true, floor: true, circle: true, invest: true, weekly: true, marketing: false, share: true, anon: true, twofa: true, biometricLogin: true });
  const tog = (k: string) => setPrefs((p) => ({ ...p, [k]: !p[k] }));
  const T = ({ k, title, sub, last }: { k: string; title: string; sub?: string; last?: boolean }) => <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 0', borderBottom: last ? 'none' : '1px solid var(--border)' }}><div style={{ flex: 1 }}><div style={{ fontSize: 15 }}>{title}</div>{sub && <div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 2 }}>{sub}</div>}</div><Toggle on={prefs[k]} onChange={() => tog(k)} /></div>;
  const titles: Record<string, string> = { personal: 'Personal details', payments: 'Payments & limits', security: 'Security', privacy: 'Privacy & data', nahl: 'Nahl', notifications: 'Notifications', appearance: 'Appearance', help: 'Help & support', legal: 'Legal & about', close: 'Close account' };
  const [auto, setAuto] = useState<'Ask first' | 'Suggest' | 'Auto within rules'>('Suggest');
  const [name, setName] = useState(s.user.name); const [email, setEmail] = useState(s.user.email); const [addr, setAddr] = useState(s.user.address);
  const [pin, setPin] = useState(false);
  const t = tierOf(s.user);
  let body: React.ReactNode = null;
  if (page === 'personal') body = <>
    <Field big={false} label="Legal name" value={name} onChange={setName} hint={s.user.bvn ? 'Matches your BVN record. Changing it needs support.' : undefined} />
    <Field big={false} label="Email" value={email} onChange={setEmail} />
    <Field big={false} label="Phone" value={`+234 ${s.user.phone}`} onChange={() => {}} />
    <Field big={false} label="Home address" value={addr} onChange={setAddr} />
    <Btn onClick={() => { store.set((d) => { d.user.name = name; d.user.email = email; d.user.address = addr; }); toast('Saved'); nav.back(); }}>Save changes</Btn>
  </>;
  if (page === 'payments') body = <>
    <Table rows={[['Account level', TIERS[t].name], ['Send per day', fmt(TIERS[t].dailyLimit)], ['Max balance', TIERS[t].maxBalance === null ? 'No cap' : fmt(TIERS[t].maxBalance)], ['Transfer fee', '₦10 – ₦50'], ['Bills fee', '₦0']]} />
    <Label>Default payment source</Label><ListCard><LRow icon="wallet" tone="amber" title="Savvy Bee Wallet" sub={s.wallet?.accountNumber ?? 'Not opened yet'} right="✓" last /></ListCard>
    <Label>Saved payees</Label><ListCard>{['Adaeze Nwosu · GTBank', 'Tunde Bakare · Access'].map((x, i) => <LRow key={x} icon="user" title={x.split(' · ')[0]} sub={x.split(' · ')[1]} last={i === 1} />)}</ListCard>
    <div style={{ marginTop: 16 }}><Btn variant="light" onClick={() => nav.push('kyc')}>Raise my limits</Btn></div>
  </>;
  if (page === 'security') body = <>
    <ListCard><LRow icon="lock" tone="purple" title="Change PIN" sub="4 digits, used for payments" onClick={() => setPin(true)} chevron />
      <div style={{ display: 'flex', alignItems: 'center', padding: '13px 0', borderBottom: '1px solid var(--border)' }}><div style={{ flex: 1, fontSize: 15 }}>Face ID for sign-in and payments</div><Toggle on={s.user.faceId} onChange={(v) => store.set((d) => { d.user.faceId = v; })} /></div>
      <T k="twofa" title="Two-factor authentication" sub="SMS code on new devices" last /></ListCard>
    <Label>Active sessions</Label>
    <ListCard><LRow icon="phone" tone="teal" title="iPhone 15 · this device" sub="Lagos · now" /><LRow icon="globe" title="Chrome on Mac" sub="Abuja · 2 days ago" right={<span onClick={() => toast('Signed out of Chrome on Mac')} style={{ color: 'var(--red)', fontFamily: 'var(--sans)', fontSize: 13, cursor: 'pointer' }}>Sign out</span>} last /></ListCard>
  </>;
  if (page === 'privacy') body = <>
    <ListCard><T k="share" title="Let Nahl read linked banks" sub="Needed for planning. Read-only." /><T k="anon" title="Anonymous in circles by default" sub="Members see totals, not your amounts" /><T k="marketing" title="Product news" last /></ListCard>
    <Label>Connected apps</Label><ListCard>{s.accounts.length ? s.accounts.map((a, i) => <LRow key={a.id} icon="bank" tone="teal" title={a.name} sub="Via Mono · read-only" onClick={() => nav.push('bank', { id: a.id })} chevron last={i === s.accounts.length - 1} />) : <LRow icon="bank" title="No banks linked" last />}</ListCard>
    <div style={{ marginTop: 16 }}><Btn variant="light" icon="doc" onClick={() => toast('We will email your data export within 24 hours')}>Download my data</Btn></div>
  </>;
  if (page === 'nahl') body = <>
    <Card onClick={() => nav.push('floor')} style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Tile n="shield" tone="teal" size={36} icon={16} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Safety Floor</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>The balance Nahl protects</div></div><span className="mono">{fmt(s.user.floor)}</span><Icon n="chev" s={15} c="var(--ink3)" /></Card>
    <Label>How much Nahl does on its own</Label>
    <Seg options={['Ask first', 'Suggest', 'Auto within rules']} value={auto} onChange={setAuto} />
    <div style={{ fontSize: 12.5, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 10 }}>{auto === 'Ask first' ? 'Nahl only answers when you ask.' : auto === 'Suggest' ? 'Nahl reaches out with suggestions; nothing moves without your tap.' : 'Nahl runs the savings rules you turned on. Anything else still needs your approval.'}</div>
    <Label>What Nahl can use</Label><ListCard><T k="share" title="Linked bank transactions" /><T k="invest" title="Investment holdings" /><T k="circle" title="Circle activity" sub="Only what members already see" last /></ListCard>
  </>;
  if (page === 'notifications') body = <>
    <ListCard><T k="push" title="Push notifications" /><T k="email" title="Email" /><T k="sms" title="SMS" last /></ListCard>
    <Label>Tell me about</Label>
    <ListCard><T k="floor" title="Safety Floor warnings" sub="Always on for anything that crosses it" /><T k="bills" title="Bills and renewals" /><T k="circle" title="Circle cycles and votes" /><T k="invest" title="Big market moves on my holdings" /><T k="weekly" title="Weekly money briefing" last /></ListCard>
  </>;
  if (page === 'appearance') body = <Seg options={['Light', 'Dark']} value={s.dark ? 'Dark' : 'Light'} onChange={(v) => store.set((d) => { d.dark = v === 'Dark'; })} />;
  if (page === 'help') body = <>
    <ListCard>{['How is safe-to-spend worked out?', 'Is my money safe in a circle?', 'Why do linked banks show as view only?', 'How do I raise my limits?', 'A payment is stuck. What now?'].map((q, i, a) => <LRow key={q} icon="help" tone="teal" title={q} chevron last={i === a.length - 1} onClick={() => nav.go('nahl')} />)}</ListCard>
    <Label>Talk to us</Label>
    <ListCard><LRow icon="chat" tone="coral" title="Chat with support" sub="Usually replies in 5 minutes" chevron onClick={() => toast('A support agent will join shortly')} /><LRow icon="mail" tone="blue" title="hello@mysavvybee.com" sub="Email" last /></ListCard>
  </>;
  if (page === 'legal') body = <>
    <ListCard>{['Terms of use', 'Privacy policy', 'Fees', 'Complaints process', 'Licences and partners'].map((x, i, a) => <LRow key={x} icon="doc" title={x} chevron last={i === a.length - 1} onClick={() => toast('Opens mysavvybee.com/legal')} />)}</ListCard>
    <div style={{ fontSize: 12, color: 'var(--ink3)', lineHeight: 1.6, marginTop: 16 }}>Savvy Bee Ltd (RC 8326527). A311, Garki Mall, Damaturu Street, Garki II, Abuja. Investing carries risk; past performance is not indicative of future returns.<br />Version 3.4.1</div>
  </>;
  if (page === 'close') body = <>
    <Info tone="red" icon="alert">Closing your account is permanent. Your wallet must be empty, your circles settled and your investments sold first.</Info>
    <Label>Before you go</Label>
    <Table rows={[['Wallet balance', fmt(positions(s).wallet), positions(s).wallet ? 'var(--red)' : 'var(--teal)'], ['Open circles', String(s.circles.length), s.circles.length ? 'var(--red)' : 'var(--teal)'], ['Investments', fmt(positions(s).invested), positions(s).invested ? 'var(--red)' : 'var(--teal)']]} />
    <div style={{ marginTop: 16 }}><Btn variant="danger" onClick={() => toast('Settle the items above first')}>Close my account</Btn></div>
  </>;
  return (
    <Page>
      <NavHeader title={titles[page] ?? 'Settings'} onBack={nav.back} />
      <Scroll>{body}</Scroll>
      <Sheet open={pin} onClose={() => setPin(false)} title="Change PIN"><div style={{ fontSize: 14, color: 'var(--ink2)', marginBottom: 14 }}>We'll text a code to confirm it's you, then you can set a new PIN.</div><Btn onClick={() => { setPin(false); toast('PIN updated'); }}>Send code</Btn></Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- small extrapolated routes
export function Momentum() {
  const nav = useNav();
  const s = useApp();
  const st = monthStats(s);
  return (
    <Page>
      <NavHeader title="Financial momentum" onBack={nav.back} />
      <Scroll>
        <div className="mono" style={{ fontSize: 34, fontWeight: 500 }}>+₦47,000<span style={{ fontSize: 15, color: 'var(--ink3)' }}>/mo</span></div>
        <div style={{ fontSize: 14.5, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 10 }}>Momentum is how fast your net worth grows each month: what comes in, minus what is spent, plus what your savings and investments earn. It's the one number that tells you whether you're building or drifting.</div>
        <Table style={{ marginTop: 18 }} rows={[['Income', fmt(st.inflow, { sign: true })], ['Everyday spend', fmt(-st.spent)], ['Bills & commitments', fmt(-safeToSpend(s).bills)], ['Yield & market', '+₦6,400', 'var(--teal)'], ['Momentum', '+₦47,000/mo', 'var(--teal)']]} />
        <div style={{ marginTop: 14 }}><NahlCard>It's slowing because utilities ran ₦12k higher than last month. The three levers on Home add ₦11k back.</NahlCard></div>
      </Scroll>
    </Page>
  );
}

export function PaydayPlan() {
  const nav = useNav();
  const s = useApp();
  const [ok, set] = useDone('payday-plan');
  const split = [['Bills & commitments', 190_200, 'var(--ink)'], ['Rent', 45_000, '#185FA5'], ['Emergency', 35_000, 'var(--saved)'], ['Laptop', 30_000, '#B8860B'], ['Auto-invest', 15_000, '#3C3489'], ['Free to spend', 4_800, 'var(--external)']] as const;
  return (
    <Page>
      <NavHeader title="Payday plan" onBack={nav.back} />
      <Scroll>
        <div className="label">Salary lands Friday</div>
        <div className="mono" style={{ fontSize: 34, fontWeight: 500, margin: '6px 0 4px' }}>₦320,000</div>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)' }}>Into GTBank. Nahl splits it the moment it lands; you can edit until Thursday night.</div>
        <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', margin: '18px 0 8px', gap: 2 }}>{split.map(([l, v, c]) => <div key={l} style={{ flex: v, background: c }} />)}</div>
        <ListCard>{split.map(([l, v, c], i) => <LRow key={l} left={<span style={{ width: 10, height: 10, borderRadius: 3, background: c }} />} title={l} right={fmt(v * 100)} last={i === split.length - 1} />)}</ListCard>
        <div style={{ marginTop: 14 }}><NahlCard>Your floor of {fmt(s.user.floor)} stays untouched. If salary lands late, nothing moves until it does.</NahlCard></div>
      </Scroll>
      <Footer><Btn disabled={ok} onClick={() => set('Payday plan confirmed')}>{ok ? 'Confirmed' : 'Looks right'}</Btn><Btn variant="ghost" onClick={() => nav.push('rules')}>Edit the rules</Btn></Footer>
    </Page>
  );
}

export function Cscs() {
  const nav = useNav();
  const [chn, setChn] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Page>
      <NavHeader title="Connect CSCS" onBack={nav.back} />
      <Scroll>
        <Tile n="invest" tone="purple" size={52} />
        <div style={{ fontSize: 24, fontWeight: 500, marginTop: 18 }}>Import stocks you already own</div>
        <div style={{ fontSize: 14.5, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 0 24px' }}>Your CSCS clearing house number links the shares you hold through any broker. Read-only: we can't trade or move them.</div>
        <Field label="CHN (clearing house number)" mono value={chn} onChange={(v) => setChn(v.toUpperCase().slice(0, 12))} placeholder="C000123456" big={false} />
        <Info icon="lock">We verify it with CSCS and pull your holdings once a day. Disconnect any time in Settings.</Info>
      </Scroll>
      <Footer><Btn disabled={chn.length < 6} loading={busy} onClick={() => { setBusy(true); setTimeout(() => { setBusy(false); toast('3 holdings imported from CSCS'); nav.go('invest'); }, 1500); }}>Connect CSCS</Btn></Footer>
    </Page>
  );
}

export { Dark, useMemo, BeeMark };

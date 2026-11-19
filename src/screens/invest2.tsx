// Invest per the demo: first run, Managed/Stocks, My portfolio, screener, stock detail, buy/sell tickets,
// confirm, rebalance, risk profile, simulation, quarterly audit, co-own asset, investment club, and
// every Explore / Manage & prove page the hub links to.
import { useState } from 'react';
import { store, useApp } from '../store';
import { fmt, naira, walletBalance, positions } from '../engine';
import { Icon } from '../ui/icons';
import { Card, Tile, Btn, Footer, Scroll, toast, Field, Empty } from '../ui/kit';
import { RootHeader, RoundBtn, NavHeader, IconBtn, Seg, Chips, NahlCard, PillBtn, Label, LinkText, Nudge, ListCard, LRow, Stat, Progress, Avatar, Tag, Info, Dark, Table, RadioCard, Lines, walk, Spark, Segs, Legend, Hscroll, MiniCard, Touch } from '../ui/kit2';
import { useNav } from '../nav';
import { AskBar, useDone, useMoney } from './shared';
import { STOCKS, EARNINGS_SOON, PORTFOLIO, NEWS, ASSETS, CLUBS } from '../data/demo';
import { buyAsset, sellAsset } from '../services';

const ThemeBtn = () => { const s = useApp(); return <RoundBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const Moon = () => { const s = useApp(); return <IconBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const Page = ({ children }: { children: React.ReactNode }) => <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{children}</div>;
const stock = (t: string) => STOCKS.find((x) => x.t === t) ?? STOCKS[0];
const RANGES = ['1D', '1W', '1M', '1Y', 'ALL'];

function RangeBar({ value, onChange, dark, opts = RANGES }: { value: string; onChange: (v: string) => void; dark?: boolean; opts?: string[] }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>{opts.map((r) => <button key={r} onClick={() => onChange(r)} className="mono" style={{ border: 'none', borderRadius: 10, padding: '0 12px', minHeight: 34, minWidth: 40, fontSize: 12, background: value === r ? (dark ? '#3A3835' : '#1C1917') : 'transparent', color: value === r ? '#fff' : dark ? '#9C9A95' : 'var(--ink3)', cursor: 'pointer' }}>{r}</button>)}</div>;
}

// ---------------------------------------------------------------- 06 first run
function InvestFirstRun() {
  const nav = useNav();
  const [tab, setTab] = useState<'Managed' | 'Stocks'>('Managed');
  return (
    <Page>
      <NavHeader title="Invest" right={<Moon />} />
      <Scroll>
        <Seg options={['Managed', 'Stocks'] as any} value={tab} onChange={setTab as any} />
        <div style={{ display: 'flex', justifyContent: 'center', margin: '24px 0 14px' }}>
          <div style={{ width: 80, height: 80, borderRadius: 40, boxShadow: 'inset 0 0 0 1px var(--border)', display: 'grid', placeItems: 'center' }}><div style={{ width: 54, height: 54, borderRadius: 27, boxShadow: 'inset 0 0 0 1px var(--border)', display: 'grid', placeItems: 'center' }}><div style={{ width: 28, height: 28, borderRadius: 14, boxShadow: 'inset 0 0 0 1.5px var(--indigo)', display: 'grid', placeItems: 'center' }}><div style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--indigo)' }} /></div></div></div>
        </div>
        <div style={{ textAlign: 'center', fontSize: 20, fontWeight: 500 }}>Start investing with confidence</div>
        <div style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 6px 18px' }}>Nahl builds your portfolio from your actual financial behaviour, not a generic questionnaire. AI-assisted, explained in plain language, never on autopilot.</div>
        <Card style={{ display: 'flex', gap: 12, marginBottom: 10 }}><Tile n="invest" tone="grey" size={38} icon={17} radius={10} /><div><div style={{ fontSize: 15, fontWeight: 500 }}>Try mock investing first</div><div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.45, margin: '4px 0 8px' }}>See how your money would grow using real market data. No real money involved.</div><LinkText onClick={() => nav.push('simulation')}>Start simulation →</LinkText></div></Card>
        <Card style={{ display: 'flex', gap: 12, marginBottom: 10 }}><Tile n="bank" tone="purple" size={38} icon={17} radius={10} /><div><div style={{ fontSize: 15, fontWeight: 500 }}>Already invest elsewhere?</div><div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.45, margin: '4px 0 8px' }}>Connect your CSCS account to import stocks & bonds you already hold. Read-only: we can't trade or move them.</div><LinkText onClick={() => nav.push('cscs')}>Connect CSCS →</LinkText></div></Card>
        <Btn onClick={() => nav.push('riskProfile')}>Build my portfolio</Btn>
      </Scroll>
      <Nudge text="ZENITHBANK reports earnings in 3 days, and you hold it." action="Open" onAction={() => nav.push('stock', { t: 'ZENITHBANK' })} />
      <AskBar placeholder="Ask me about your portfolio" />
    </Page>
  );
}

export function Invest() {
  const s = useApp();
  if (!s.holdings.length) return <InvestFirstRun />;
  return <InvestHub />;
}

function InvestHub() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const [tab, setTab] = useState<'Managed' | 'Stocks'>('Managed');
  const [range, setRange] = useState('1M');
  const funds = s.holdings.filter((h) => h.kind === 'fund');
  const stocks = s.holdings.filter((h) => h.kind !== 'fund');
  const val = (h: typeof s.holdings) => h.reduce((a, x) => a + Math.round(x.units * x.price), 0);
  const managed = val(funds), stocksV = val(stocks);
  const [rb, setRb] = useDone('flag-banking');
  const chart = walk(range === '1D' ? 24 : range === '1W' ? 14 : range === '1M' ? 30 : 52, 100, tab === 'Managed' ? 0.3 : 0.4, 2.2, tab === 'Managed' ? 11 : 3);
  return (
    <Page>
      <RootHeader title="Invest" right={<ThemeBtn />} />
      <Scroll>
        <Seg options={['Managed', 'Stocks'] as any} value={tab} onChange={setTab as any} />
        <Dark style={{ marginTop: 14 }}>
          <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#9C9A95' }}>{tab === 'Managed' ? 'MANAGED PORTFOLIO' : 'YOUR STOCKS'}</div>
          <div className="mono" style={{ fontSize: 30, fontWeight: 500, marginTop: 6 }}>{m(tab === 'Managed' ? managed : stocksV)}</div>
          <div style={{ fontSize: 13, color: '#5FC79E', marginTop: 4 }}>{tab === 'Managed' ? '+₦380 today (+0.6%)' : '+₦510 today (+1.2%)'}</div>
          <div style={{ marginTop: 12 }}><Lines height={80} series={[{ data: chart, color: '#3FB98A', fill: true }]} /></div>
          <RangeBar value={range} onChange={setRange} dark />
          <div style={{ display: 'flex', gap: 8, marginTop: 14, paddingTop: 14, borderTop: '1px solid #3A3835' }}>
            {(['Managed', 'Stocks'] as const).map((k) => <button key={k} onClick={() => setTab(k)} style={{ flex: 1, textAlign: 'left', border: 'none', borderRadius: 10, padding: '8px 10px', background: 'transparent', boxShadow: tab === k ? 'inset 0 0 0 1px #F3F1EC' : 'none', color: tab === k ? '#fff' : '#9C9A95', cursor: 'pointer' }}><div style={{ fontSize: 11, display: 'flex', gap: 5, alignItems: 'center' }}><span style={{ width: 6, height: 6, borderRadius: 3, background: k === 'Managed' ? '#7F77DD' : '#EF9F27' }} />{k}</div><div className="mono" style={{ fontSize: 15, marginTop: 2 }}>{fmt(k === 'Managed' ? managed : stocksV)}</div></button>)}
          </div>
        </Dark>
        {tab === 'Managed' ? <>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}><Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('fundDetail', { id: 'FGNBOND' })}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>FGN Bond Fund</div><div style={{ marginTop: 4 }}><span className="mono" style={{ fontSize: 18 }}>18.5%</span> <span style={{ fontSize: 12, color: 'var(--ink3)' }}>yield</span></div></Card><Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('funds')}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Your funds</div><div style={{ marginTop: 4 }}><span className="mono" style={{ fontSize: 18 }}>{funds.length} funds</span> <span style={{ fontSize: 12, color: 'var(--teal)' }}>▲0.9%</span></div></Card></div>
          <Label>Fund mix</Label>
          <Segs h={6} parts={funds.map((f, i) => [f.units * f.price, ['#3C3489', '#185FA5', '#B8860B'][i % 3]])} />
          <Legend items={[['Equities 60%', '#3C3489'], ['Fixed income 25%', '#185FA5'], ['Sukuk 15%', '#B8860B']]} />
          <div style={{ marginTop: 14, background: 'var(--t-coral)', borderRadius: 16, padding: 16 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}><Icon n="robot" s={15} c="var(--coral)" /><span style={{ fontSize: 14, fontWeight: 500, color: 'var(--coral)' }}>Nahl</span></div>
            <div style={{ fontSize: 14, lineHeight: 1.55 }}>Your managed mix drifted toward equities, a touch above your Moderate target. A no-fee rebalance nudges it back. Want to review it?</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><PillBtn variant="pink" onClick={() => nav.push('rebalance')}>Review rebalance</PillBtn><PillBtn variant="outline" onClick={() => nav.push('funds')}>See funds</PillBtn></div>
          </div>
          <Label right={<LinkText onClick={() => nav.push('portfolio')}>Detail ›</LinkText>}>Managed portfolio</Label>
          <Card onClick={() => nav.push('portfolio')}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="mono" style={{ fontSize: 20, fontWeight: 500 }}>{fmt(managed)}</div><span style={{ fontSize: 12.5, color: 'var(--teal)' }}>+1.6% · 7d</span></div>
            {funds.map((f, i) => <div key={f.ticker} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, padding: '8px 0' }}><span style={{ width: 7, height: 7, borderRadius: 4, background: ['#3C3489', '#185FA5', '#B8860B'][i % 3] }} /><span style={{ flex: 1 }}>{f.name}</span><span className="mono" style={{ color: 'var(--ink3)', width: 40 }}>{Math.round((f.units * f.price * 100) / managed)}%</span><span className="mono">{fmt(Math.round(f.units * f.price))}</span></div>)}
          </Card>
          <Card style={{ marginTop: 10, display: 'flex', gap: 12, alignItems: 'center' }} onClick={() => nav.push('riskProfile')}><Tile n="target" tone="grey" size={36} icon={16} radius={18} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>Review your risk profile</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Moderate growth · derived from behaviour</div></div><Icon n="chev" s={15} c="var(--ink3)" /></Card>
        </> : <>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}><Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('screener')}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>● NGX All-Share</div><div style={{ marginTop: 4 }}><span className="mono" style={{ fontSize: 18 }}>98,234</span> <span style={{ fontSize: 12, color: 'var(--teal)' }}>▲0.8%</span></div></Card><Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('invPage', { page: 'watchlist' })}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Your watchlist</div><div style={{ marginTop: 4 }}><span className="mono" style={{ fontSize: 18 }}>5 names</span> <span style={{ fontSize: 12, color: 'var(--teal)' }}>▲1.2%</span></div></Card></div>
          <Label>Sector mix</Label>
          <Segs h={6} parts={[[49, '#185FA5'], [28, '#B8860B'], [23, '#0D7A5F']]} />
          <Legend items={[['Banking 49%', '#185FA5'], ['Cement 28%', '#B8860B'], ['Consumer 23%', '#0D7A5F']]} />
          <div style={{ marginTop: 14, background: 'var(--t-coral)', borderRadius: 16, padding: 16 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}><Icon n="robot" s={15} c="var(--coral)" /><span style={{ fontSize: 14, fontWeight: 500, color: 'var(--coral)' }}>Nahl</span></div>
            <div style={{ fontSize: 14, lineHeight: 1.55 }}>Banking is 49% of your stock holdings, a single bad results season would hit you twice. Want me to flag it if banking passes 50%?</div>
            <div style={{ marginTop: 12 }}><PillBtn variant="pink" done={rb} onClick={() => setRb('I will flag it if banking passes 50%')}>Yes, flag it</PillBtn></div>
          </div>
          <Label right={<LinkText onClick={() => nav.push('screener')}>Screener ›</LinkText>}>Your stocks</Label>
          <ListCard>{stocks.map((h, i) => { const st = stock(h.ticker); return <LRow key={h.ticker} left={<div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontWeight: 500 }}>{h.ticker[0]}</div>} title={h.ticker} sub={`${h.units} shares · ${st.n}`} right={fmt(Math.round(h.units * h.price))} rightSub={<span style={{ color: st.ch >= 0 ? 'var(--teal)' : 'var(--red)' }}>{st.ch >= 0 ? '+' : ''}{st.ch}%</span>} onClick={() => nav.push('stock', { t: h.ticker })} last={i === stocks.length - 1} />; })}</ListCard>
        </>}
        <Label>Explore</Label>
        <Hscroll>{([['Discover', 'search', 'discover'], ['Watchlist', 'star', 'watchlist'], ['Portfolio story', 'doc', 'story'], ['Income yield', 'dollar', 'income'], ['Investment clubs', 'hive', 'clubs'], ['Simulation', 'sliders', 'sim']] as const).map(([l, i, p]) => <MiniCard key={l} w={112} icon={i} tone="grey" title={l} onClick={() => (p === 'sim' ? nav.push('simulation') : p === 'clubs' ? nav.push('club', { id: 'ngx-blue' }) : nav.push('invPage', { page: p }))} />)}</Hscroll>
        <Label>Manage & prove</Label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {([['Tax · 2026', 'CGT & dividend tax', 'tax', 'amber'], ['Risk drift', 'Profile vs reality', 'drift', 'coral'], ['Earnings & events', 'Dates that matter', 'events', 'blue'], ['Custody & proof', 'Where shares are held', 'custody', 'teal'], ['Statements', 'Download records', 'statements', 'grey'], ['Risk profile', 'Moderate growth', 'risk', 'purple'], ['Quarterly audit', 'Q2 look back', 'audit', 'amber'], ['Co-owned assets', 'Land, equipment', 'coown', 'teal']] as const).map(([t, sub, p, tone]) => (
            <Card key={t} pad={14} onClick={() => (p === 'risk' ? nav.push('riskProfile') : p === 'audit' ? nav.push('audit') : p === 'coown' ? nav.push('coown', { id: 'epe' }) : nav.push('invPage', { page: p }))}><Tile n={{ tax: 'receipt', drift: 'alert', events: 'calendar', custody: 'shield', statements: 'doc', risk: 'target', audit: 'doc', coown: 'house' }[p]} tone={tone} size={32} icon={15} radius={9} /><div style={{ fontSize: 14, fontWeight: 500, marginTop: 12 }}>{t}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 2 }}>{sub}</div></Card>
          ))}
        </div>
      </Scroll>
      <AskBar placeholder="Ask Nahl about investing..." />
    </Page>
  );
}

// ---------------------------------------------------------------- 31 My portfolio
export function Portfolio() {
  const s = useApp();
  const nav = useNav();
  const total = s.holdings.reduce((a, h) => a + Math.round(h.units * h.price), 0);
  const cost = s.holdings.reduce((a, h) => a + h.cost, 0);
  const groups = [['Equities', s.holdings.filter((h) => h.kind === 'stock' || h.ticker === 'NGXEQ'), '#27500A'], ['Fixed income', s.holdings.filter((h) => h.ticker === 'FGNBOND'), '#185FA5'], ['Sukuk', s.holdings.filter((h) => h.ticker === 'LOTUS'), '#B8860B']] as const;
  const gv = groups.map(([, hs]) => hs.reduce((a, h) => a + h.units * h.price, 0));
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 16px 10px' }}><IconBtn icon="back" onClick={nav.back} /><div style={{ flex: 1, fontSize: 20, fontWeight: 500 }}>My portfolio</div><Moon /><Tag tone="teal">● 78 Health</Tag></div>
      <Scroll>
        <div className="label">Total value</div>
        <div className="mono" style={{ fontSize: 34, fontWeight: 500, margin: '4px 0' }}>{fmt(total)}</div>
        <div style={{ fontSize: 13, color: 'var(--teal)' }}>{fmt(total - cost, { sign: true })} all time ({(((total - cost) / Math.max(1, cost)) * 100).toFixed(1)}%)</div>
        <div style={{ margin: '14px 0 4px' }}><Segs h={6} parts={groups.map(([, , c], i) => [gv[i], c])} /></div>
        <Legend items={groups.map(([n, , c], i) => [`${n} ${Math.round((gv[i] / total) * 100)}%`, c])} />
        <Label>Holdings</Label>
        <ListCard>{s.holdings.map((h, i) => { const v = Math.round(h.units * h.price); const ch = ((v - h.cost) / Math.max(1, h.cost)) * 100; return <LRow key={h.ticker} left={<span style={{ width: 8, height: 8, borderRadius: 2, background: h.kind === 'fund' ? (h.ticker === 'FGNBOND' ? '#185FA5' : h.ticker === 'LOTUS' ? '#B8860B' : '#27500A') : '#27500A' }} />} title={h.name} sub={`${h.kind === 'fund' ? 'Fund' : `${h.units} shares`} · ${Math.round((v / total) * 100)}%`} right={fmt(v)} rightSub={<span style={{ color: ch >= 0 ? 'var(--teal)' : 'var(--red)' }}>{ch >= 0 ? '+' : ''}{ch.toFixed(1)}%</span>} onClick={() => (h.kind === 'fund' ? nav.push('fundDetail', { id: h.ticker }) : nav.push('stock', { t: h.ticker }))} last={i === s.holdings.length - 1} />; })}</ListCard>
        <Label right={<span style={{ fontSize: 12, color: 'var(--ink3)' }}>30 days</span>}>Performance</Label>
        <Card><Lines height={110} series={[{ data: walk(30, 100, 0.25, 1.6, 6), color: 'var(--teal)' }]} xLabels={['30d ago', 'Today']} /></Card>
        <div style={{ marginTop: 14 }}><NahlCard title="Nahl · Rebalance" actions={<Btn onClick={() => nav.push('rebalance')}>Review rebalance →</Btn>}>Equities drifted to 62%, above your 60% target. A rebalance takes ~2 minutes, has zero fee within threshold, and reduces your risk exposure. Want to review it?</NahlCard></div>
      </Scroll>
      <AskBar placeholder="Ask Nahl how you're doing..." />
    </Page>
  );
}

// ---------------------------------------------------------------- 32 Screener
export function Screener() {
  const nav = useNav();
  const [tab, setTab] = useState<'Top movers' | 'Top dips' | 'Upcoming earnings' | 'All'>('Top movers');
  const [sortDesc, setSortDesc] = useState(true);
  const [q, setQ] = useState('');
  const [hide, setHide] = useState(false);
  let list = [...STOCKS].filter((x) => !q || `${x.t} ${x.n}`.toLowerCase().includes(q.toLowerCase()));
  if (tab === 'Top movers') list = list.filter((x) => x.ch > 0).sort((a, b) => (sortDesc ? b.ch - a.ch : a.ch - b.ch));
  if (tab === 'Top dips') list = list.filter((x) => x.ch < 0).sort((a, b) => a.ch - b.ch);
  return (
    <Page>
      <NavHeader title={tab === 'All' ? 'All stocks' : tab} onBack={nav.back} right={<><Moon /><IconBtn icon="filter" onClick={() => setTab('All')} /></>} />
      <Scroll>
        <Chips options={['Top movers', 'Top dips', 'Upcoming earnings', 'All'] as any} value={tab} onChange={setTab as any} />
        {tab === 'All' && <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input)', borderRadius: 14, padding: '0 14px', height: 44, marginTop: 12 }}><Icon n="search" s={16} c="var(--ink3)" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ticker or company" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 16, color: 'var(--ink)' }} /></div>}
        {tab !== 'Upcoming earnings' && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0 8px' }}><div className="label">{list.length} stocks · sorted by day {tab === 'Top dips' ? 'loss' : 'gain'}</div><button onClick={() => setSortDesc(!sortDesc)} style={{ border: 'none', background: 'var(--input)', borderRadius: 14, padding: '6px 10px', fontSize: 12.5, display: 'flex', gap: 4, alignItems: 'center', color: 'var(--ink)', cursor: 'pointer' }}><Icon n="sort" s={13} />Day gain {sortDesc ? '↓' : '↑'}</button></div>}
        {!hide && tab !== 'Upcoming earnings' && <div style={{ marginBottom: 10, background: 'var(--card)', borderRadius: 14, padding: 12, display: 'flex', gap: 10, boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)' }}><Icon n="robot" s={15} c="var(--coral)" style={{ marginTop: 2 }} /><div style={{ flex: 1, fontSize: 13, lineHeight: 1.45 }}>Big movers often mean news. Tap any stock and I'll tell you why it moved.</div><button onClick={() => setHide(true)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><Icon n="x" s={13} c="var(--ink3)" /></button></div>}
        {tab === 'Upcoming earnings' ? <ListCard style={{ marginTop: 12 }}>{EARNINGS_SOON.map((e, i) => <LRow key={e.t} icon="calendar" tone="blue" title={e.t} sub={`${e.what} · ${e.when}`} right={`₦${stock(e.t).p.toFixed(2)}`} chevron onClick={() => nav.push('stock', { t: e.t })} last={i === EARNINGS_SOON.length - 1} />)}</ListCard>
          : <ListCard>{list.map((x, i) => <LRow key={x.t} left={<div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontWeight: 500 }}>{x.t[0]}</div>} title={x.t} sub={x.n} right={<span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Spark data={walk(14, 10, x.ch / 20, 0.6, x.t.length)} color={x.ch >= 0 ? 'var(--teal)' : 'var(--red)'} w={46} h={18} />₦{x.p.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>} rightSub={<span style={{ color: x.ch >= 0 ? 'var(--teal)' : 'var(--red)', background: x.ch >= 0 ? 'var(--t-teal)' : 'var(--t-red)', borderRadius: 6, padding: '1px 6px' }}>{x.ch >= 0 ? '+' : ''}{x.ch}%</span>} onClick={() => nav.push('stock', { t: x.t })} last={i === list.length - 1} />)}</ListCard>}
      </Scroll>
      <AskBar placeholder="Ask me to screen for stocks" />
    </Page>
  );
}

// ---------------------------------------------------------------- 33 Stock detail
export function StockDetail({ t = 'DANGCEM' }: { t?: string }) {
  const s = useApp();
  const nav = useNav();
  const x = stock(t);
  const [range, setRange] = useState('1D');
  const [star, setStar] = useState(t === 'DANGCEM');
  const [more, setMore] = useState(false);
  const [flag, setFlag] = useDone(`flag-${t}`);
  const [nflag, setN] = useState(false);
  const held = s.holdings.find((h) => h.ticker === t);
  const prev = x.p / (1 + x.ch / 100);
  const data = walk(range === '1D' ? 40 : 60, prev, (x.p - prev) / 40, x.p * 0.006, t.length + range.length);
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 16px 10px' }}>
        <IconBtn icon="back" onClick={nav.back} /><div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><div style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 500 }}>{t[0]}</div><span style={{ fontSize: 16, fontWeight: 500 }}>{t}</span></div>
        <Moon /><IconBtn icon="star" c={star ? '#B8860B' : 'var(--ink)'} onClick={() => { setStar(!star); toast(star ? 'Removed from watchlist' : 'Added to watchlist'); }} /><IconBtn icon="share" onClick={() => toast('Link copied')} />
      </div>
      <Scroll bottom={20}>
        <div style={{ fontSize: 13, color: 'var(--ink2)' }}>{x.n} Plc</div>
        <div className="mono" style={{ fontSize: 34, fontWeight: 500, margin: '4px 0' }}>₦{x.p.toFixed(2)}</div>
        <div style={{ fontSize: 13 }}><span style={{ color: x.ch >= 0 ? 'var(--teal)' : 'var(--red)' }}>{x.ch >= 0 ? '+' : ''}₦{(x.p - prev).toFixed(2)} ({x.ch}%) today</span> <span style={{ color: 'var(--ink3)' }}>● NGX · 14:32</span></div>
        <div style={{ margin: '14px 0 0' }}><Lines height={150} baseline={prev} series={[{ data, color: '#B8893A' }]} /></div>
        <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--ink3)' }}>prev close ₦{prev.toFixed(2)}</div>
        <RangeBar value={range} onChange={setRange} opts={['1D', '1W', '1M', '3M', '1Y', '5Y', 'ALL']} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(58px, 1fr))', gap: '10px 12px', margin: '14px 0', paddingTop: 12, borderTop: '1px solid var(--border)' }}>{[['Open', `₦${(prev * 1.01).toFixed(2)}`], ['High', `₦${(x.p * 1.008).toFixed(2)}`], ['Low', `₦${(prev * 1.005).toFixed(2)}`], ['Vol', '2.4M'], ['Mkt cap', x.cap]].map(([k, v]) => <div key={k} style={{ minWidth: 0 }}><div className="label" style={{ fontSize: 10 }}>{k}</div><div className="mono" style={{ fontSize: 13.5, marginTop: 4 }}>{v}</div></div>)}</div>
        {held && <Card style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div className="label">Your position</div><div className="mono" style={{ fontSize: 18, marginTop: 4 }}>{held.units} shares · {fmt(Math.round(held.units * held.price))}</div></div><div style={{ textAlign: 'right' }}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>All time</div><div className="mono" style={{ fontSize: 14, color: 'var(--teal)', marginTop: 4 }}>{(((held.units * held.price - held.cost) / held.cost) * 100).toFixed(1)}%</div></div></div></Card>}
        {!nflag && <NahlCard actions={<><PillBtn variant="pink" done={flag} onClick={() => setFlag(`I'll flag ${t} if it passes 15% of your stocks`)}>Yes, flag it</PillBtn><PillBtn variant="outline" onClick={() => setN(true)}>Not now</PillBtn></>}>{x.n.split(' ')[0]} is {x.ch >= 0 ? 'up' : 'down'} {Math.abs(x.ch)}% today. {held ? "It's one of your larger single-stock positions. Want me to flag it if it moves past your 15% concentration comfort zone?" : 'You don\'t hold it yet. Want me to watch it and tell you why it moves?'}</NahlCard>}
        <Label>About</Label>
        <div style={{ fontSize: 14, lineHeight: 1.6 }}>{x.n} is {t === 'DANGCEM' ? "West Africa's largest cement producer, operating across 10 African countries with an installed capacity of 52 Mta." : `a leading ${x.sector.toLowerCase()} company listed on the Nigerian Exchange.`}{more && ' It reports quarterly, pays dividends twice a year, and is a member of the NGX 30 index.'} <LinkText onClick={() => setMore(!more)}>{more ? 'Less' : 'Read more'}</LinkText></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>{[x.sector, t === 'DANGCEM' ? 'Building Materials' : 'NGX 30', 'HQ · Lagos', t === 'DANGCEM' ? 'CEO · Arvind Pathak' : 'Listed 1990s', t === 'DANGCEM' ? '29,000 employees' : 'Dividend payer', 'Founded 1992'].map((c) => <span key={c} style={{ fontSize: 12.5, padding: '6px 11px', borderRadius: 14, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)' }}>{c}</span>)}</div>
        <Label>Key stats</Label>
        <Card><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 18 }}>{[['Market cap', x.cap], ['P/E ratio', '12.4'], ['EPS', '₦39.10'], ['Dividend yield', '5.2%'], ['52-wk high', `₦${(x.p * 1.07).toFixed(2)}`], ['52-wk low', `₦${(x.p * 0.64).toFixed(2)}`], ['Beta', '0.86'], ['Shares out', '17.0B'], ['Revenue (TTM)', '₦3.1Tn'], ['Net margin', '24.8%']].map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}><span style={{ color: 'var(--ink2)' }}>{k}</span><span className="mono">{v}</span></div>)}</div></Card>
        <Label>Analyst ratings</Label>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><div style={{ fontSize: 26, fontWeight: 500, color: 'var(--teal)' }}>BUY</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>14 analysts · consensus</div></div>
          <div style={{ margin: '12px 0 6px' }}><Segs h={6} parts={[[7, 'var(--teal)'], [4, '#5FC79E'], [2, 'var(--external)'], [1, 'var(--coral)']]} /></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink3)' }}><span>Strong buy 7</span><span>Buy 4</span><span>Hold 2</span><span>Sell 1</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 13.5 }}><span style={{ color: 'var(--ink2)' }}>Avg price target</span><span className="mono">₦{(x.p * 1.113).toFixed(0)} (+11.3%)</span></div>
          <div style={{ position: 'relative', height: 4, borderRadius: 2, background: 'var(--input)', margin: '14px 0 6px' }}><div style={{ position: 'absolute', left: '4%', top: -4, width: 2, height: 12, background: 'var(--ink)' }} /><div style={{ position: 'absolute', left: '50%', top: -4, width: 10, height: 10, borderRadius: 5, background: '#B8860B' }} /></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink3)' }}><span>Low ₦{(x.p * 0.99).toFixed(0)}</span><span>Now ₦{x.p.toFixed(0)}</span><span>High ₦{(x.p * 1.24).toFixed(0)}</span></div>
        </Card>
        <Label>News</Label>
        <Card pad={14}>{NEWS.map((n, i) => <div key={n.h} className="press" onClick={() => nav.push('invPage', { page: 'news' })} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: i < NEWS.length - 1 ? '1px solid var(--border)' : 'none' }}><div style={{ flex: 1 }}><div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--amber)', letterSpacing: '.04em' }}>{n.src}</div><div style={{ fontSize: 13.5, fontWeight: 500, lineHeight: 1.35, marginTop: 3 }}>{n.h.replace(/Dangote Cement/g, x.n)}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 4 }}>{n.t}</div></div><div style={{ width: 50, height: 50, borderRadius: 10, background: n.c, flex: 'none' }} /></div>)}</Card>
        <div style={{ marginTop: 8 }}><LinkText onClick={() => nav.push('invPage', { page: 'news' })}>More news ›</LinkText></div>
        <Label right={<Tag tone="amber">Most active this week</Tag>}>On Savvy Bee</Label>
        <Card><div style={{ fontSize: 14, lineHeight: 1.5 }}>72% of Savvy Bee users who hold {t} bought in the last 30 days.</div><div style={{ display: 'flex', height: 5, borderRadius: 3, overflow: 'hidden', margin: '12px 0 6px', gap: 2 }}><div style={{ flex: 72, background: 'var(--teal)' }} /><div style={{ flex: 28, background: 'var(--red)' }} /></div><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span style={{ color: 'var(--teal)' }}>72% buying</span><span style={{ color: 'var(--red)' }}>28% selling</span></div></Card>
        <Label>Earnings</Label>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span>Next earnings</span><span>14 Nov 2026 · in 21 days</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: 80, marginTop: 14 }}>{[[60, 70, 1], [65, 78, 1], [70, 62, 0], [68, 80, 1]].map(([e, a, beat], i) => <div key={i} style={{ textAlign: 'center' }}><div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 66 }}><div style={{ width: 9, height: e * 0.8, background: 'var(--external)', borderRadius: 2 }} /><div style={{ width: 9, height: a * 0.8, background: beat ? 'var(--teal)' : 'var(--red)', borderRadius: 2 }} /></div><div style={{ fontSize: 10.5, color: 'var(--ink3)', marginTop: 4 }}>{['Q3 25', 'Q4 25', 'Q1 26', 'Q2 26'][i]}</div></div>)}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 10 }}><Legend items={[['Estimate', 'var(--external)'], ['Actual', 'var(--teal)']]} /><span style={{ color: 'var(--teal)', marginTop: 10 }}>Beat 3 of last 4</span></div>
        </Card>
        <Label>People also own</Label>
        <Hscroll>{STOCKS.filter((y) => y.t !== t).slice(0, 5).map((y) => <div key={y.t} className="press" onClick={() => nav.replace('stock', { t: y.t })} style={{ flex: 'none', width: 120, background: 'var(--card)', borderRadius: 14, padding: 12, boxShadow: 'inset 0 0 0 1px var(--border)' }}><div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 500 }}>{y.t[0]}</div><div style={{ fontSize: 13, fontWeight: 500, marginTop: 10 }}>{y.t}</div><div className="mono" style={{ fontSize: 13, marginTop: 2 }}>₦{y.p.toFixed(2)}</div><div style={{ fontSize: 11.5, color: y.ch >= 0 ? 'var(--teal)' : 'var(--red)' }}>{y.ch >= 0 ? '+' : ''}{y.ch}%</div></div>)}</Hscroll>
        <Label>Dividends</Label>
        <Card><div><span className="mono" style={{ fontSize: 20 }}>₦25.00</span><span style={{ fontSize: 12.5, color: 'var(--ink3)' }}>/share annually</span></div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginBottom: 6 }}>5.2% yield · next ex-date 12 Dec</div>{[['Aug 2025', '₦13.50'], ['Feb 2025', '₦11.50'], ['Aug 2024', '₦12.00'], ['Feb 2024', '₦10.00']].map(([d, v]) => <div key={d} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, padding: '9px 0', borderTop: '1px solid var(--border)' }}><span style={{ color: 'var(--ink2)' }}>{d}</span><span className="mono">{v}</span></div>)}</Card>
      </Scroll>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px 16px', borderTop: '1px solid var(--border)', flex: 'none', background: 'var(--bg)' }}>
        <div style={{ flex: 1 }}><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>Price</div><div className="mono" style={{ fontSize: 16 }}>₦{x.p.toFixed(2)}</div></div>
        <Btn variant="outline" style={{ width: 96 }} disabled={!held} onClick={() => nav.push('ticket', { t, side: 'sell' })}>Sell</Btn>
        <Btn style={{ width: 150 }} onClick={() => nav.push('ticket', { t, side: 'buy' })}>Buy</Btn>
      </div>
    </Page>
  );
}

// ---------------------------------------------------------------- 34/35 Order ticket
export function Ticket({ t = 'DANGCEM', side = 'buy' }: { t?: string; side?: 'buy' | 'sell' }) {
  const s = useApp();
  const nav = useNav();
  const x = stock(t);
  const held = s.holdings.find((h) => h.ticker === t);
  const buy = side === 'buy';
  const [type, setType] = useState<'Market' | 'Limit'>('Market');
  const [by, setBy] = useState<'naira' | 'shares'>(buy ? 'naira' : 'shares');
  const [val, setVal] = useState(buy ? 50000 : Math.max(1, Math.round((held?.units ?? 4) * 0.25)));
  const [limit, setLimit] = useState(String((x.p * 0.98).toFixed(2)));
  const [gtc, setGtc] = useState<'Today' | 'Until cancelled'>('Today');
  const [done, setDone] = useState<null | string>(null);
  const price = type === 'Limit' ? Number(limit) || x.p : x.p;
  const shares = by === 'naira' ? Math.floor((val / price) * 100) / 100 : val;
  const whole = Math.floor(shares);
  const cost = Math.round(whole * price);
  const wallet = walletBalance(s.ledger) / 100;
  const stockTotal = s.holdings.filter((h) => h.kind === 'stock').reduce((a, h) => a + h.units * h.price, 0) / 100;
  const pctAfter = Math.round((((held ? held.units * held.price / 100 : 0) + cost) / (stockTotal + cost)) * 100);
  const err = buy ? (cost > wallet ? 'More than your wallet holds' : whole < 1 ? 'Enough for less than 1 share' : '') : (whole > (held?.units ?? 0) ? `You own ${held?.units ?? 0} shares` : whole < 1 ? 'Pick at least 1 share' : '');
  const confirm = () => {
    try {
      if (buy) buyAsset({ ticker: t, name: x.n, price: naira(price), amount: naira(cost), kind: 'stock' });
      else sellAsset(t, whole);
      setDone(type === 'Limit' ? `Limit order placed: ${buy ? 'buy' : 'sell'} ${whole} ${t} at ₦${price.toFixed(2)} (${gtc.toLowerCase()})` : `${buy ? 'Bought' : 'Sold'} ${whole} shares of ${t}`);
    } catch (e: any) { toast(e.message); }
  };
  if (done) return (
    <Page><Scroll><div style={{ textAlign: 'center', marginTop: 90 }}><div style={{ width: 70, height: 70, borderRadius: 35, background: 'var(--t-teal)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n="check" s={32} c="var(--teal)" w={2} /></div><div style={{ fontSize: 22, fontWeight: 500, marginTop: 20 }}>{type === 'Limit' ? 'Order placed' : 'Order filled'}</div><div style={{ fontSize: 14.5, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 8 }}>{done}</div><div className="mono" style={{ fontSize: 28, marginTop: 14 }}>₦{cost.toLocaleString('en-NG')}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 6 }}>Settles T+3 · ₦0 brokerage</div></div></Scroll>
      <Footer><Btn onClick={() => { nav.back(); }}>Back to {t}</Btn><Btn variant="ghost" onClick={() => nav.go('invest')}>Go to Invest</Btn></Footer></Page>
  );
  const chips = buy ? (by === 'naira' ? [10000, 25000, 50000, 100000] : [10, 25, 50, 100]) : null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, background: '#2A2825' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, marginTop: 30, background: 'var(--bg)', borderRadius: '22px 22px 0 0' }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--border)', margin: '8px auto' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 18px 12px' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontWeight: 500 }}>{t[0]}</div>
          <div style={{ flex: 1 }}><div style={{ fontSize: 17, fontWeight: 500 }}>{buy ? 'Buy' : 'Sell'} {t}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>₦{x.p.toFixed(2)} <span style={{ color: 'var(--teal)' }}>● live</span></div></div>
          <RoundBtn icon="x" onClick={nav.back} />
        </div>
        <Scroll pad={18} bottom={10}>
          {!buy && held && <div style={{ display: 'flex', gap: 10, background: 'var(--input)', borderRadius: 14, padding: 12, marginBottom: 12 }}><Tile n="data" tone="grey" size={32} icon={15} radius={9} /><div><div style={{ fontSize: 14, fontWeight: 500 }}>You own {held.units} shares</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Worth {fmt(Math.round(held.units * held.price))} · +{(((held.units * held.price - held.cost) / held.cost) * 100).toFixed(1)}% all-time</div></div></div>}
          {buy && <Seg options={['Market', 'Limit'] as any} value={type} onChange={setType as any} />}
          <div style={{ display: 'flex', gap: 18, margin: '14px 0 6px', borderBottom: '1px solid var(--border)' }}>{(buy ? ['naira', 'shares'] : ['shares', 'naira']).map((k) => <button key={k} onClick={() => { setBy(k as any); setVal(k === 'naira' ? (buy ? 50000 : Math.round(whole * x.p)) : Math.max(1, whole)); }} style={{ border: 'none', background: 'none', padding: '6px 0 8px', fontSize: 13.5, fontWeight: by === k ? 500 : 400, color: by === k ? 'var(--ink)' : 'var(--ink3)', borderBottom: by === k ? '2px solid var(--ink)' : '2px solid transparent', cursor: 'pointer' }}>By {k}</button>)}</div>
          <div style={{ textAlign: 'center', margin: '18px 0 6px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 14 }}>{by === 'naira' && <span style={{ fontSize: 30 }}>₦</span>}<input value={val ? val.toLocaleString('en-NG') : ''} onChange={(e) => setVal(Number(e.target.value.replace(/\D/g, '')))} inputMode="numeric" className="mono" style={{ width: 170, textAlign: 'center', border: 'none', outline: 'none', background: 'transparent', fontSize: 36, fontWeight: 500, color: 'var(--ink)' }} />{by === 'shares' && <span style={{ fontSize: 18, color: 'var(--ink2)' }}>shares</span>}</div>
            <div style={{ fontSize: 13, color: 'var(--ink2)' }}>{by === 'naira' ? `= ${shares.toFixed(2)} shares` : `≈ ₦${cost.toLocaleString('en-NG')}${buy ? '' : ' proceeds'}`}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, margin: '14px 0' }}>{(chips ?? [0.25, 0.5, 0.75, 1]).map((c) => { const v = chips ? c : Math.max(1, Math.floor((held?.units ?? 0) * c)); const on = val === v; return <button key={c} onClick={() => { if (!chips) setBy('shares'); setVal(v); }} style={{ flex: 1, border: 'none', borderRadius: 20, padding: '10px 0', fontSize: 13, background: on ? '#1C1917' : 'var(--card)', color: on ? '#fff' : 'var(--ink)', boxShadow: on ? 'none' : 'inset 0 0 0 1px var(--border)', cursor: 'pointer', fontFamily: 'var(--mono)' }}>{chips ? (by === 'naira' ? `₦${c / 1000}k` : `${c}`) : c === 1 ? 'All' : `${c * 100}%`}</button>; })}</div>
          {type === 'Limit' && <><Field big={false} label="Limit price" mono prefix="₦" value={limit} onChange={(v) => setLimit(v.replace(/[^\d.]/g, ''))} hint={`Fills only at ₦${Number(limit || 0).toFixed(2)} or ${buy ? 'lower' : 'higher'}. Now ₦${x.p.toFixed(2)}.`} /><div style={{ marginTop: -12, marginBottom: 14 }}><Seg options={['Today', 'Until cancelled'] as any} value={gtc} onChange={setGtc as any} /></div></>}
          <Table rows={[['Shares', String(whole)], ['Est. price', `₦${price.toFixed(2)}`], [buy ? 'Est. cost' : 'Est. proceeds', `₦${cost.toLocaleString('en-NG')}`], ['Brokerage fee', '₦0'], ['Settlement', 'T+3']]} />
          <Card style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input)', boxShadow: 'none' }}><Tile n="wallet" tone="amber" size={30} icon={14} radius={8} /><div style={{ flex: 1 }}><div style={{ fontSize: 13.5, fontWeight: 500 }}>{buy ? 'From' : 'To'} Savvy Bee wallet</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{buy ? `₦${Math.round(wallet).toLocaleString('en-NG')} available` : 'Proceeds land instantly after fill'}</div></div><Icon n="chev" s={14} c="var(--ink3)" /></Card>
          {err && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 10 }}>{err}</div>}
          <div style={{ marginTop: 10 }}><NahlCard>{buy ? `This makes ${t} ${pctAfter}% of your stock portfolio, ${pctAfter > 15 ? 'above your 15% comfort zone. Consider a smaller order.' : "within your comfort zone. It's your highest-conviction holding by analyst rating."}` : `Selling ${Math.round((whole / Math.max(1, held?.units ?? 1)) * 100)}% of your ${t} holding keeps you diversified. Your remaining ${Math.max(0, (held?.units ?? 0) - whole)} shares stay within your comfort zone.`}</NahlCard></div>
          {!err && <Touch label={`Touch to ${buy ? 'buy' : 'sell'} ${whole} shares of ${t}`} onDone={confirm} />}
        </Scroll>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 36 Confirm investment (managed)
export function ConfirmInvest({ amount = 50_000 }: { amount?: number }) {
  const s = useApp();
  const nav = useNav();
  const [done, setDone] = useState(false);
  const wallet = walletBalance(s.ledger) / 100;
  const parts = [['Parthian Partners Growth Fund', 0.6, '#27500A', 'NGXEQ', 'NGX Equity Basket'], ['FGN Sukuk', 0.25, '#185FA5', 'FGNBOND', 'FGN Bond Fund'], ['Lotus Halal Fixed Income', 0.15, '#B8860B', 'LOTUS', 'Lotus Halal (Sukuk)']] as const;
  const go = () => { try { parts.forEach(([, f, , tk, n]) => buyAsset({ ticker: tk, name: n, price: naira(amount * f), amount: naira(amount * f), kind: 'fund' })); setDone(true); } catch (e: any) { toast(e.message); } };
  if (done) return <Page><Scroll><div style={{ textAlign: 'center', marginTop: 90 }}><div style={{ width: 70, height: 70, borderRadius: 35, background: 'var(--t-teal)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n="check" s={32} c="var(--teal)" w={2} /></div><div style={{ fontSize: 22, fontWeight: 500, marginTop: 20 }}>Invested</div><div className="mono" style={{ fontSize: 28, marginTop: 10 }}>₦{amount.toLocaleString('en-NG')}</div><div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 8 }}>Units are allotted on the next business day.</div></div></Scroll><Footer><Btn onClick={() => nav.go('invest')}>See my portfolio</Btn></Footer></Page>;
  return (
    <Page>
      <NavHeader title="Confirm investment" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <Card><div className="label">Investing</div><div className="mono" style={{ fontSize: 28, fontWeight: 500, margin: '6px 0 12px' }}>₦{amount.toLocaleString('en-NG')}</div>{parts.map(([n, f, c]) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, padding: '7px 0', borderTop: '1px solid var(--border)' }}><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} /><span style={{ flex: 1 }}>{n}</span><span className="mono">₦{Math.round(amount * f).toLocaleString('en-NG')}</span><span className="mono" style={{ color: 'var(--ink3)', width: 36, textAlign: 'right' }}>{f * 100}%</span></div>)}</Card>
        <Table style={{ marginTop: 12 }} rows={[['Source', `Savvy Bee wallet · ₦${Math.round(wallet).toLocaleString('en-NG')} available`], ['Fee', '₦0, no entry fee', 'var(--teal)'], ['Settlement', 'T+1 business day'], ['Provider', 'via Parthian Partners (SEC-regulated)']]} />
        <div style={{ marginTop: 12 }}><NahlCard>This invests {Math.max(1, Math.round((amount * 100 / positions(s).total) * 100))}% of your net worth. Your emergency fund stays fully funded. Goal-mapped to: long-term wealth. I'll watch for rebalancing opportunities and tell you when one appears.</NahlCard></div>
        {amount > wallet ? <div style={{ color: 'var(--red)', fontSize: 13.5, marginTop: 12 }}>More than your wallet holds.</div> : <Touch label="Touch to confirm investment" onDone={go} />}
      </Scroll>
      <AskBar placeholder="Ask Nahl about this order..." />
    </Page>
  );
}

// ---------------------------------------------------------------- 37 Rebalance
export function Rebalance() {
  const nav = useNav();
  const [ok, set] = useDone('rebalanced');
  return (
    <Page>
      <NavHeader title="Review rebalance" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5 }}>Nahl suggests restoring your target allocation. Takes effect immediately, no fee.</div>
        <Card style={{ marginTop: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr .7fr .3fr .7fr 1fr', fontSize: 10.5, color: 'var(--ink3)', letterSpacing: '.06em', paddingBottom: 8 }}><span>HOLDING</span><span>NOW</span><span /><span>TARGET</span><span style={{ textAlign: 'right' }}>ACTION</span></div>
          {[['Equities', '#27500A', ok ? 60 : 62, 60, '−2%', '−₦5,750', 'var(--red)'], ['Fixed income', '#185FA5', ok ? 25 : 23, 25, '+2%', '+₦5,750', 'var(--teal)'], ['Sukuk', '#B8860B', 15, 15, 'No change', '', 'var(--ink3)']].map(([n, c, now, tg, a, v, tone]) => (
            <div key={n as string} style={{ display: 'grid', gridTemplateColumns: '1.6fr .7fr .3fr .7fr 1fr', alignItems: 'center', fontSize: 13.5, padding: '12px 0', borderTop: '1px solid var(--border)' }}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ width: 7, height: 7, borderRadius: 4, background: c as string }} />{n}</span><span className="mono">{now}%</span><span style={{ color: 'var(--ink3)' }}>→</span><span className="mono">{tg}%</span><span style={{ textAlign: 'right', color: tone as string, fontSize: 12.5 }}>{ok ? '✓' : a}{!ok && v && <div className="mono" style={{ fontSize: 11 }}>{v}</div>}</span></div>
          ))}
        </Card>
        <Table style={{ marginTop: 12, background: 'var(--input)', boxShadow: 'none' }} rows={[['Cost', '₦0 · within free threshold', 'var(--teal)'], ['Tax impact', 'None'], ['Time', 'Instant']]} />
        <div style={{ marginTop: 12 }}><NahlCard>This drift happened because equities outperformed this month, a good problem. Rebalancing locks in some of that gain and keeps your risk where you chose it. I'll keep watching and only flag a rebalance when it's worth your time.</NahlCard></div>
      </Scroll>
      <Footer><Btn disabled={ok} onClick={() => set('Rebalanced. Back on your Moderate target.')}>{ok ? 'Rebalanced' : 'Confirm rebalance'}</Btn><Btn variant="ghost" onClick={nav.back}>Not now</Btn></Footer>
      <AskBar placeholder="Ask Nahl why this rebalance..." />
    </Page>
  );
}

// ---------------------------------------------------------------- 38 Risk profile (3 steps)
export function RiskProfile() {
  const nav = useNav();
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState(false);
  const [pick, setPick] = useState(1);
  const profiles = [['Conservative', 'Capital first. Mostly bonds and fixed income.', [20, 60, 20]], ['Moderate growth', 'Comfortable with medium-term swings. Growth over pure safety.', [60, 25, 15]], ['Aggressive growth', 'Long horizon, rides out big drops for higher returns.', [80, 10, 10]]] as const;
  const mix = profiles[pick][2];
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 16px 10px' }}><IconBtn icon="back" onClick={() => (step ? setStep(step - 1) : nav.back())} /><div style={{ flex: 1 }} /><div style={{ display: 'flex', gap: 4 }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 18, height: 3, borderRadius: 2, background: i <= step ? 'var(--gold-line)' : 'var(--border)' }} />)}</div><span style={{ fontSize: 12, color: 'var(--ink3)', marginLeft: 6 }}>{step + 1} of 3</span><Moon /></div>
      <Scroll>
        {step === 0 && <>
          <div style={{ fontSize: 21, fontWeight: 500 }}>Understanding your risk profile</div>
          <div style={{ marginTop: 14 }}><NahlCard title="NAHL">I determine your risk profile from how you actually handle money: 847 transactions over 4 months. Here's what I see:</NahlCard></div>
          <ListCard style={{ marginTop: 12 }}>{[['Cash flow stability', 'High · consistent monthly income', 'Strong', 'teal'], ['Savings discipline', '18% savings rate, above average', 'Strong', 'teal'], ['Emotional spend pattern', 'Moderate · some stress-linked spending', 'Watch', 'amber']].map(([k, v, t, tone], i) => <div key={k} style={{ display: 'flex', alignItems: 'center', padding: '13px 0', borderBottom: i < 2 ? '1px solid var(--border)' : 'none' }}><div style={{ flex: 1 }}><div className="label" style={{ fontSize: 10 }}>{k}</div><div style={{ fontSize: 14, marginTop: 4 }}>{v}</div></div><Tag tone={tone}>{t}</Tag></div>)}</ListCard>
          <Dark style={{ marginTop: 14 }}><div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#EF9F27' }}>YOUR PROFILE</div><div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '.02em', margin: '6px 0' }}>{profiles[pick][0].toUpperCase()}</div><div style={{ fontSize: 13.5, color: '#B5B0A6', lineHeight: 1.5 }}>{profiles[pick][1]}</div><div style={{ fontSize: 12, color: '#9C9A95', marginTop: 12, paddingTop: 10, borderTop: '1px solid #3A3835' }}>✓ Based on real behaviour, not a quiz you could game.</div></Dark>
          {manual && <><Label>Adjust manually</Label>{profiles.map(([n, d], i) => <RadioCard key={n} on={pick === i} title={n} sub={d} onClick={() => setPick(i)} />)}</>}
        </>}
        {step === 1 && <>
          <div style={{ fontSize: 21, fontWeight: 500 }}>Your recommended portfolio</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>Built for {profiles[pick][0].toLowerCase()}. Every fund is SEC-regulated and held in your name.</div>
          <Segs h={8} parts={[[mix[0], '#27500A'], [mix[1], '#185FA5'], [mix[2], '#B8860B']]} />
          <ListCard style={{ marginTop: 12 }}>{[['Equities', 'Parthian Partners Growth Fund', mix[0], '#27500A'], ['Fixed income', 'FGN Sukuk', mix[1], '#185FA5'], ['Sukuk', 'Lotus Halal Fixed Income', mix[2], '#B8860B']].map(([k, n, p, c], i) => <LRow key={k as string} left={<span style={{ width: 9, height: 9, borderRadius: 2, background: c as string }} />} title={k} sub={n as string} right={`${p}%`} last={i === 2} onClick={() => nav.push('fundDetail', { id: ['NGXEQ', 'FGNBOND', 'LOTUS'][i] })} />)}</ListCard>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Stat value="~16%" label="expected yearly" tone="var(--teal)" /><Stat value="−12%" label="a bad year" tone="var(--red)" /><Stat value="₦0" label="entry fee" /></div>
        </>}
        {step === 2 && <>
          <div style={{ fontSize: 21, fontWeight: 500 }}>How much to start?</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>Start small; you can add or auto-invest later. Nahl checks it against your floor.</div>
          <AmountPick onGo={(a) => nav.replace('confirmInvest', { amount: a })} />
        </>}
      </Scroll>
      {step < 2 && <Footer><Btn onClick={() => setStep(step + 1)}>{step === 0 ? 'See my recommended portfolio →' : 'Start with this mix'}</Btn>{step === 0 && <Btn variant="ghost" onClick={() => setManual(!manual)}>{manual ? 'Use Nahl\'s read' : 'Adjust manually'}</Btn>}{step === 1 && <Btn variant="ghost" onClick={() => nav.push('simulation')}>Try it with mock money first</Btn>}</Footer>}
      <AskBar placeholder="Ask Nahl about your profile..." />
    </Page>
  );
}
function AmountPick({ onGo }: { onGo: (a: number) => void }) {
  const [a, setA] = useState(50000);
  return <><div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>{[10000, 25000, 50000, 100000].map((v) => <button key={v} onClick={() => setA(v)} style={{ flex: 1, border: 'none', borderRadius: 20, padding: '10px 0', fontSize: 13, background: a === v ? '#1C1917' : 'var(--card)', color: a === v ? '#fff' : 'var(--ink)', boxShadow: a === v ? 'none' : 'inset 0 0 0 1px var(--border)', cursor: 'pointer', fontFamily: 'var(--mono)' }}>₦{v / 1000}k</button>)}</div><Btn onClick={() => onGo(a)}>Invest ₦{a.toLocaleString('en-NG')}</Btn></>;
}

// ---------------------------------------------------------------- 39 Simulation
export function Simulation() {
  const nav = useNav();
  const [amt, setAmt] = useState(50000);
  const [yrs, setYrs] = useState(5);
  const grow = Math.round(amt * Math.pow(1.118, yrs));
  const save = Math.round(amt * Math.pow(1.064, yrs));
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 16px 4px' }}><IconBtn icon="back" onClick={nav.back} /><div style={{ flex: 1, fontSize: 20, fontWeight: 500 }}>Your portfolio</div><Moon /><Tag tone="amber">No real money</Tag></div>
      <div style={{ padding: '0 20px 10px', fontSize: 12.5, color: 'var(--ink2)' }}>● Moderate Growth profile</div>
      <Scroll>
        <div className="label">Recommended mix</div>
        <div style={{ margin: '10px 0' }}><Segs h={6} parts={[[60, '#27500A'], [25, '#185FA5'], [15, '#B8860B']]} /></div>
        {[['Equities', 'Parthian Partners Growth Fund', '60%', '#27500A'], ['Fixed income', 'FGN Sukuk', '25%', '#185FA5'], ['Sukuk', 'Lotus Halal Fixed Income', '15%', '#B8860B']].map(([k, n, p, c]) => <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5, padding: '5px 0' }}><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} /><span>{k}</span><span style={{ color: 'var(--ink3)', flex: 1 }}>· {n}</span><span className="mono">{p}</span></div>)}
        <Label>How much to simulate?</Label>
        <div style={{ background: 'var(--input)', borderRadius: 14, padding: '12px 14px', display: 'flex', gap: 8 }}><span className="mono" style={{ fontSize: 18 }}>₦</span><input value={amt.toLocaleString('en-NG')} onChange={(e) => setAmt(Number(e.target.value.replace(/\D/g, '')))} inputMode="numeric" className="mono" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 18, color: 'var(--ink)' }} /></div>
        <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>{[50000, 100000, 250000, 500000].map((v) => <button key={v} onClick={() => setAmt(v)} style={{ flex: 1, border: 'none', borderRadius: 20, padding: '9px 0', fontSize: 12.5, background: amt === v ? '#1C1917' : 'var(--card)', color: amt === v ? '#fff' : 'var(--ink)', boxShadow: amt === v ? 'none' : 'inset 0 0 0 1px var(--border)', cursor: 'pointer', fontFamily: 'var(--mono)' }}>₦{v / 1000}k</button>)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}><div className="label">Time horizon</div><span style={{ fontSize: 13 }}>{yrs} year{yrs > 1 ? 's' : ''}</span></div>
        <input type="range" min={1} max={10} value={yrs} onChange={(e) => setYrs(Number(e.target.value))} style={{ width: '100%', marginTop: 8 }} aria-label="Years" />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink3)' }}><span>1 yr</span><span>10 yrs</span></div>
        <Dark style={{ marginTop: 14 }}>
          <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#EF9F27' }}>AT {yrs} YEAR{yrs > 1 ? 'S' : ''}</div>
          <div style={{ fontSize: 13, color: '#B5B0A6', marginTop: 6 }}>Your ₦{amt.toLocaleString('en-NG')} grows to</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="mono" style={{ fontSize: 30, fontWeight: 500 }}>₦{grow.toLocaleString('en-NG')}</span><span style={{ fontSize: 13, color: '#EF9F27' }}>+{(((grow - amt) / Math.max(1, amt)) * 100).toFixed(1)}%</span></div>
          <div style={{ marginTop: 10 }}><Lines height={80} series={[{ data: Array.from({ length: yrs * 12 }, (_, i) => amt * Math.pow(1.118, i / 12)), color: '#EF9F27' }, { data: Array.from({ length: yrs * 12 }, (_, i) => amt * Math.pow(1.064, i / 12)), color: '#77746E', dashed: true, dot: false, width: 1 }]} /></div>
          <div style={{ fontSize: 11.5, color: '#9C9A95', marginTop: 8 }}>-- vs keeping it in savings: ₦{save.toLocaleString('en-NG')} (+{(((save - amt) / Math.max(1, amt)) * 100).toFixed(1)}%)</div>
        </Dark>
        <div style={{ marginTop: 12 }}><NahlCard title="">Your actual emergency fund could have earned ₦{Math.round((grow - save) * 0.85).toLocaleString('en-NG')} more in this scenario over the same period.</NahlCard></div>
        <div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 10, lineHeight: 1.5 }}>Based on 10 years of fund history. Past performance is not a promise of future returns.</div>
      </Scroll>
      <Footer><Btn onClick={() => nav.push('riskProfile')}>Start investing for real →</Btn><Btn variant="ghost" onClick={() => nav.push('fundDetail', { id: 'NGXEQ' })}>Learn how this portfolio works</Btn></Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- 40 Quarterly audit
export function QuarterlyAudit() {
  const nav = useNav();
  const [pick, setPick] = useState(0);
  const [ok, set] = useDone('q2-commit');
  const paths = [['invest', 'purple', 'Invest more', 'Redirect ₦18k/mo into your Parthian Partners + index funds'], ['swap', 'grey', 'Optimise spend', 'Land the entertainment cut you aimed for: frees ₦9k, plus ₦9k from data'], ['dollar', 'teal', 'Add side income', 'A ₦20k/mo side gig covers it with room to spare']];
  return (
    <Page>
      <NavHeader title="Q2 Audit" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div className="label">Apr — Jun 2026 · with Nahl</div>
        <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.02em', margin: '6px 0' }}>Your Q2 Financial Audit</div>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55 }}>A calm ninety-day look back, done together. Not a scorecard: a chance to see what's working and aim the next quarter.</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><Stat value="+₦215k" label="grew this quarter" /><Stat value="+12% ↑" label="momentum accelerated" tone="var(--teal)" /><Stat value="65→72%" label="house goal" /></div>
        <Label><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="refresh" s={13} c="var(--blue)" />What changed</span></Label>
        <Table rows={[['Net worth', <span>₦1.16M <span style={{ color: 'var(--teal)', fontSize: 11.5 }}>+₦215k</span></span>], ['Monthly momentum', <span>+₦85k <span style={{ color: 'var(--teal)', fontSize: 11.5 }}>+12%</span></span>], ['House goal progress', <span>72% <span style={{ color: 'var(--teal)', fontSize: 11.5 }}>+7 pts</span></span>], ['Savings rate', <span>19% <span style={{ color: 'var(--teal)', fontSize: 11.5 }}>+3 pts</span></span>]]} />
        <Label><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="check" s={13} c="var(--teal)" />What worked</span></Label>
        {[['Meal-prep trimmed your food spend without you feeling it', '+₦12k'], ['Your recurring auto-invest quietly compounded all quarter', '+₦85k'], ['Your USD + gold hedge absorbed the naira slide', '+₦35k']].map(([t, v]) => <Card key={t} style={{ marginBottom: 8, display: 'flex', gap: 10, boxShadow: 'inset 3px 0 0 var(--teal), inset 0 0 0 1px var(--border)' }}><div style={{ flex: 1, fontSize: 13.5, lineHeight: 1.45 }}>{t}</div><span className="mono" style={{ color: 'var(--teal)', fontSize: 13 }}>{v}</span></Card>)}
        <Label><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="info" s={13} c="var(--amber)" />What didn't, no judgment</span></Label>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Entertainment spend</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>planned −30% · managed −15%</div></div>
          <div style={{ position: 'relative', height: 4, borderRadius: 2, background: 'var(--input)', margin: '14px 0 6px' }}><div style={{ width: '50%', height: '100%', borderRadius: 2, background: '#B8860B' }} /><div style={{ position: 'absolute', right: 0, top: -4, width: 2, height: 12, background: 'var(--ink)' }} /></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink3)' }}><span>where you landed</span><span>your target</span></div>
          <div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 10 }}>Half the cut you aimed for. It matters because that ₦9k/month is the exact gap between steady and accelerating momentum. Not a failure, just the clearest lever left for Q3.</div>
        </Card>
        <Label><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="arrowR" s={13} c="var(--indigo)" />What's next</span></Label>
        <Card>
          <div style={{ fontSize: 15, lineHeight: 1.45, marginBottom: 12 }}>To reach your first <b style={{ fontWeight: 500 }}>₦1M</b>, accelerate momentum by <b style={{ fontWeight: 500, color: 'var(--indigo)' }}>₦18k/month</b>. Three paths there: which resonates?</div>
          {paths.map(([i, t, n, d], k) => <RadioCard key={n} on={pick === k} icon={i} iconTone={t} title={n} sub={d} onClick={() => setPick(k)} />)}
          <Btn disabled={ok} onClick={() => set(`Committed: ${paths[pick][2].toLowerCase()}. Nahl will check in monthly.`)}>{ok ? 'Committed' : `Commit to ${paths[pick][2].toLowerCase()}`}</Btn>
          <div style={{ fontSize: 11.5, color: 'var(--ink3)', textAlign: 'center', marginTop: 10, lineHeight: 1.5 }}>Nahl will check whichever path you choose against your Safety Floor before anything moves.</div>
        </Card>
      </Scroll>
    </Page>
  );
}

// ---------------------------------------------------------------- 41 Co-owned asset
export function CoOwn({ id = 'epe' }: { id?: string }) {
  const nav = useNav();
  const a = ASSETS.find((x) => x.id === id) ?? ASSETS[0];
  const [pay, setPay] = useState(false);
  const [paid, setPaid] = useDone(`instal-${id}`);
  const [resale, setResale] = useState(false);
  const cols = ['#B8860B', '#0D7A5F', '#185FA5', '#3C3489', '#D4537E', '#27500A', '#EF9F27', '#77746E'];
  return (
    <Page>
      <NavHeader title="Co-owned asset" onBack={nav.back} right={<IconBtn icon="plus" onClick={() => nav.push('hive', { tab: 'Marketplace' })} />} />
      <Scroll>
        <div style={{ borderRadius: 20, overflow: 'hidden', boxShadow: 'inset 0 0 0 1px var(--border)', background: 'var(--card)' }}>
          <div style={{ background: a.bg, height: 110, display: 'grid', placeItems: 'center', position: 'relative' }}><span style={{ position: 'absolute', top: 12, left: 12, fontSize: 11, background: 'var(--card)', borderRadius: 12, padding: '3px 9px' }}><Icon n="shield" s={11} /> SPV via Khalia</span><Icon n={a.icon} s={36} c={a.tone === 'teal' ? 'var(--teal)' : 'var(--amber)'} /></div>
          <div style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div style={{ fontSize: 17, fontWeight: 500 }}>{a.name}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{a.detail}</div></div><div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 17 }}>{fmt(a.total * 100, { short: true })}</div><div style={{ fontSize: 11.5, color: 'var(--teal)' }}>+6% this year</div></div></div>
            <div style={{ display: 'flex', gap: 20, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}><div><div className="label" style={{ fontSize: 10 }}>Your share</div><div className="mono" style={{ fontSize: 16, marginTop: 4 }}>{a.share} · {fmt(a.value * 100)}</div></div><div><div className="label" style={{ fontSize: 10 }}>Income to date</div><div className="mono" style={{ fontSize: 16, marginTop: 4, color: 'var(--teal)' }}>+{fmt(a.income * 100)}</div></div></div>
          </div>
        </div>
        <Label>What Khalia handles</Label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>{[['nahl', 'Fractional ownership tracking'], ['doc', 'Legal records, SPV deed'], ['exit', 'Exit & resale mechanism'], ['scale', 'Governance & dispute rules']].map(([i, t]) => <Card key={t} pad={14}><Icon n={i} s={18} c="var(--teal)" /><div style={{ fontSize: 13, fontWeight: 500, marginTop: 10, lineHeight: 1.35 }}>{t}</div></Card>)}</div>
        <Label>Ownership</Label>
        <Card><Segs h={6} parts={a.owners.map((_, i) => [1, cols[i % 8]])} />{a.owners.map((o, i) => <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: i < a.owners.length - 1 ? '1px solid var(--border)' : 'none' }}><Avatar name={o} size={28} /><span style={{ flex: 1, fontSize: 14 }}>{o}</span><span className="mono" style={{ fontSize: 13 }}>{a.share}</span></div>)}</Card>
        <Label>Contribution schedule</Label>
        <ListCard>{[[paid ? 'Instalment 8, paid' : 'Instalment 8 of 12', paid ? 'Today' : 'Due Jul 1', !paid], ['Instalment 7, paid', 'Jun 1', false], ['Instalment 6, paid', 'May 1', false]].map(([t, d, due], i) => <LRow key={i} icon={due ? 'clock' : 'check'} tone={due ? 'amber' : 'teal'} title={t as string} sub={d as string} right={fmt(a.instal * 100)} last={i === 2} />)}</ListCard>
        {a.income > 0 && <><Label>Cashflow distribution</Label><Card><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div style={{ fontSize: 14 }}>Last harvest payout</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>Split by ownership fraction · Mar 2026</div></div><div className="mono" style={{ fontSize: 18 }}>₦240,000</div></div>{a.owners.map((o) => <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', fontSize: 13 }}><Avatar name={o} size={22} /><span style={{ flex: 1, color: 'var(--ink2)' }}>{o.split(' ')[0]} · {a.share}</span><span className="mono" style={{ color: 'var(--teal)' }}>+₦60,000</span></div>)}</Card></>}
        <div style={{ marginTop: 12 }}><NahlCard tag="Read the risks" tagTone="amber">This pays ~₦15k/quarter to you, but it's <b style={{ fontWeight: 500 }}>illiquid</b>: selling your {a.share} needs the resale flow and a buyer. If a co-owner wants out mid-lease, the dispute rule decides. None of this dips below your Safety Floor.</NahlCard></div>
      </Scroll>
      <Footer><div style={{ display: 'flex', gap: 10 }}><Btn variant="light" style={{ flex: '0 0 26%' }} onClick={() => setResale(true)}>Resale</Btn><Btn disabled={paid} onClick={() => setPay(true)}>{paid ? 'Instalment paid' : `Pay instalment · ${fmt(a.instal * 100)}`}</Btn></div></Footer>
      {pay && <PayConfirm amount={a.instal} label={`${a.name} · instalment 8`} onDone={() => { setPay(false); setPaid('Instalment paid into the SPV'); }} onClose={() => setPay(false)} />}
      {resale && <PayConfirm amount={Math.round(a.value * 1.06)} label={`List your ${a.share} for resale`} cta="List for resale" onDone={() => { setResale(false); toast('Listed. Co-owners get first refusal for 7 days.'); }} onClose={() => setResale(false)} />}
    </Page>
  );
}
function PayConfirm({ amount, label, onDone, onClose, cta }: { amount: number; label: string; onDone: () => void; onClose: () => void; cta?: string }) {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,13,.38)' }} />
      <div style={{ position: 'relative', background: 'var(--bg)', borderRadius: '24px 24px 0 0', padding: '18px 22px 26px', animation: 'sheetUp .25s ease' }}>
        <div style={{ textAlign: 'center', fontSize: 14.5, color: 'var(--ink2)' }}>{label}</div>
        <div className="mono" style={{ textAlign: 'center', fontSize: 30, fontWeight: 500, margin: '6px 0' }}>₦{amount.toLocaleString('en-NG')}</div>
        {cta ? <div style={{ marginTop: 14 }}><Btn onClick={onDone}>{cta}</Btn></div> : <Touch label="Touch to pay from wallet" onDone={onDone} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 42 Investment club
export function Club({ id = 'ngx-blue' }: { id?: string }) {
  const nav = useNav();
  const c = CLUBS.find((x) => x.id === id) ?? CLUBS[0];
  const [ok, set] = useDone(`club-propose-${id}`);
  const owners = [['You (Ope)', 18.2, '#B8860B'], ['Bola K.', 24.5, 'var(--teal)'], ['Chidi N.', 21.0, 'var(--blue)'], ['Funmi B.', 36.3, 'var(--indigo)']] as const;
  return (
    <Page>
      <NavHeader title={c.name} onBack={nav.back} right={<IconBtn icon="menu" onClick={() => nav.push('trust')} />} />
      <Scroll>
        <Dark>
          <span style={{ fontSize: 11, background: '#3A3835', borderRadius: 12, padding: '3px 9px' }}><Icon n="shield" s={11} c="#fff" /> Executed by Parthian Partners</span>
          <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#9C9A95', marginTop: 14 }}>POOLED NAV</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="mono" style={{ fontSize: 28, fontWeight: 500 }}>{fmt(c.pooled * 100)}</span><span style={{ fontSize: 13, color: '#5FC79E' }}>+{c.ytd}% YTD</span></div>
          <div style={{ marginTop: 10 }}><Lines height={60} series={[{ data: walk(30, 100, 0.3, 1.5, 12), color: '#3FB98A', fill: true }]} /></div>
        </Dark>
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}><Card pad={14} style={{ flex: 1 }}><div className="label" style={{ fontSize: 10 }}>Your share</div><div className="mono" style={{ fontSize: 20, marginTop: 4 }}>18.2%</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{fmt(Math.round(c.pooled * 0.182) * 100)} of pool</div></Card><Card pad={14} style={{ flex: 1 }}><div className="label" style={{ fontSize: 10 }}>Your gain</div><div className="mono" style={{ fontSize: 20, marginTop: 4, color: 'var(--teal)' }}>+₦30,180</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>since you joined</div></Card></div>
        <Label>Holdings</Label>
        <Card><Segs h={6} parts={c.mix} />{[['Equities: DANGCEM, MTNN, GTCO', 'NGX blue-chip basket', '50%', '+11.2%', '#3C3489'], ['Parthian Partners Growth Fund', '364-day · ~19% yield', '30%', '+9.1%', '#185FA5'], ['Cash (idle)', 'Uninvested in pool', '20%', '0.0%', '#0D7A5F']].map(([n, sub, p, ch, col]) => <div key={n} style={{ display: 'flex', gap: 8, padding: '10px 0', borderTop: '1px solid var(--border)', marginTop: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: col, marginTop: 5 }} /><div style={{ flex: 1 }}><div style={{ fontSize: 13.5 }}>{n}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{sub}</div></div><div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 13 }}>{p}</div><div style={{ fontSize: 11, color: ch === '0.0%' ? 'var(--ink3)' : 'var(--teal)' }}>{ch}</div></div></div>)}</Card>
        <Label>Ownership fractions</Label>
        <ListCard>{owners.map(([n, p, col], i) => <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}><Avatar name={n} size={30} /><span style={{ flex: 1, fontSize: 14 }}>{n}</span><div style={{ width: 80 }}><Progress pct={p * 2.5} color={col} h={3} /></div><span className="mono" style={{ fontSize: 13, width: 46, textAlign: 'right' }}>{p}%</span></div>)}</ListCard>
        <Label>Performance report</Label>
        <div style={{ display: 'flex', gap: 8 }}><Stat value="+2.1%" label="this month" tone="var(--teal)" /><Stat value={`+${c.ytd}%`} label="YTD" tone="var(--teal)" /><Stat value="+14.7%" label="inception" tone="var(--teal)" /></div>
        <div style={{ marginTop: 12 }}><NahlCard tag="Suits your goal" tagTone="teal">This dividend-tilted mix matches the club's stated <b style={{ fontWeight: 500 }}>steady-income</b> goal. There's <b style={{ fontWeight: 500 }}>₦400k idle cash</b> earning nothing; I can run the group through investing it, with the tradeoffs laid out.</NahlCard></div>
      </Scroll>
      <Footer><Btn disabled={ok} onClick={() => { set('Proposal sent to the club. Votes close in 3 days.'); nav.push('decision'); }}>{ok ? 'Proposal sent' : 'Propose: invest the idle ₦400k'}</Btn></Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- fund detail, funds list and the Explore / Manage pages
const FUND_INFO: Record<string, [string, string, string, string]> = {
  NGXEQ: ['NGX Equity Basket', 'Equities', 'A basket of the 30 most liquid NGX stocks, weighted by size and rebalanced quarterly.', '+11.2% 1y'],
  FGNBOND: ['FGN Bond Fund', 'Fixed income', 'Federal Government bonds and treasury bills. Pays a steady yield; lower swings.', '18.5% yield'],
  LOTUS: ['Lotus Halal (Sukuk)', 'Sukuk', 'Shariah-compliant sovereign and corporate sukuk. Profit-share, no interest.', '14.1% yield'],
};
export function FundDetail({ id = 'NGXEQ' }: { id?: string }) {
  const s = useApp();
  const nav = useNav();
  const [n, k, d, y] = FUND_INFO[id] ?? FUND_INFO.NGXEQ;
  const h = s.holdings.find((x) => x.ticker === id);
  return (
    <Page>
      <NavHeader title={n} sub={k} onBack={nav.back} />
      <Scroll>
        <div className="mono" style={{ fontSize: 28, fontWeight: 500 }}>{h ? fmt(Math.round(h.units * h.price)) : 'Not held'}</div>
        <div style={{ fontSize: 13, color: 'var(--teal)' }}>{y}</div>
        <Card style={{ marginTop: 14 }}><Lines height={110} series={[{ data: walk(52, 100, 0.25, 1.4, id.length), color: 'var(--teal)', fill: true }]} xLabels={['1y ago', 'today']} /></Card>
        <div style={{ fontSize: 14, lineHeight: 1.6, marginTop: 14 }}>{d}</div>
        <Table style={{ marginTop: 14 }} rows={[['Manager', 'Parthian Partners'], ['Regulator', 'SEC Nigeria'], ['Custodian', 'Stanbic IBTC Custody'], ['Entry / exit fee', '₦0'], ['Management fee', '1.0% a year'], ['Liquidity', 'Withdraw in 2 business days']]} />
      </Scroll>
      <Footer><Btn onClick={() => nav.push('confirmInvest', { amount: 10_000 })}>Add ₦10,000</Btn></Footer>
    </Page>
  );
}
export function Funds() {
  const nav = useNav();
  return (
    <Page>
      <NavHeader title="Funds" onBack={nav.back} />
      <Scroll>
        <ListCard>{Object.entries(FUND_INFO).map(([id, [n, k, , y]], i) => <LRow key={id} icon="invest" tone={['purple', 'blue', 'amber'][i]} title={n} sub={k} right={<span style={{ color: 'var(--teal)' }}>{y}</span>} chevron onClick={() => nav.push('fundDetail', { id })} last={i === 2} />)}</ListCard>
        <Label>Also available</Label>
        <ListCard>{[['Money Market Fund', 'Cash-like, daily liquidity', '21.0% yield'], ['Dollar Eurobond Fund', 'USD-denominated', '7.8% yield'], ['Real Estate Income Trust', 'Rental income', '9.2% yield']].map(([n, k, y], i) => <LRow key={n} icon="bank" title={n} sub={k} right={<span style={{ color: 'var(--teal)' }}>{y}</span>} chevron onClick={() => nav.push('fundDetail', { id: 'FGNBOND' })} last={i === 2} />)}</ListCard>
      </Scroll>
    </Page>
  );
}

export function InvestPage({ page }: { page: string }) {
  const s = useApp();
  const nav = useNav();
  const stocks = s.holdings.filter((h) => h.kind === 'stock');
  const T: Record<string, string> = { discover: 'Discover', watchlist: 'Watchlist', story: 'Portfolio story', income: 'Income yield', tax: 'Tax · 2026', drift: 'Risk drift', events: 'Earnings & events', custody: 'Custody & proof', statements: 'Statements', news: 'News' };
  let body: React.ReactNode;
  if (page === 'discover') body = <>
    {[['Dividend payers', 'Steady income from NGX blue chips', ['DANGCEM', 'GTCO', 'ZENITHBANK']], ['Banking', 'Nigeria\'s biggest lenders', ['GTCO', 'ZENITHBANK', 'ACCESSCORP', 'UBA']], ['Telcos', 'Data growth stories', ['MTNN', 'AIRTELAFRI']], ['Halal', 'Shariah-screened', ['DANGCEM', 'BUACEMENT', 'NESTLE']]].map(([t, d, list]) => <div key={t as string} style={{ marginBottom: 18 }}><div style={{ fontSize: 16, fontWeight: 500 }}>{t}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginBottom: 8 }}>{d}</div><Hscroll>{(list as string[]).map((tk) => { const x = stock(tk); return <div key={tk} className="press" onClick={() => nav.push('stock', { t: tk })} style={{ flex: 'none', width: 110, background: 'var(--card)', borderRadius: 14, padding: 12, boxShadow: 'inset 0 0 0 1px var(--border)' }}><div style={{ fontSize: 13, fontWeight: 500 }}>{tk}</div><div className="mono" style={{ fontSize: 12.5 }}>₦{x.p.toFixed(2)}</div><div style={{ fontSize: 11.5, color: x.ch >= 0 ? 'var(--teal)' : 'var(--red)' }}>{x.ch}%</div></div>; })}</Hscroll></div>)}
    <Btn variant="light" onClick={() => nav.push('screener')}>Open the screener</Btn></>;
  else if (page === 'watchlist') body = <ListCard>{['DANGCEM', 'MTNN', 'NESTLE', 'AIRTELAFRI', 'SEPLAT'].map((tk, i) => { const x = stock(tk); return <LRow key={tk} left={<div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontWeight: 500 }}>{tk[0]}</div>} title={tk} sub={x.n} right={`₦${x.p.toFixed(2)}`} rightSub={<span style={{ color: x.ch >= 0 ? 'var(--teal)' : 'var(--red)' }}>{x.ch}%</span>} onClick={() => nav.push('stock', { t: tk })} last={i === 4} />; })}</ListCard>;
  else if (page === 'story') body = <>{[['Nov 2025', 'You started with ₦40,000 in the Parthian Partners fund.'], ['Feb 2026', 'Added FGN bonds for steadier income when rates rose.'], ['Apr 2026', 'First stock: DANGCEM, after its results beat.'], ['Today', `${fmt(positions(s).invested)} invested, +2.1% this week. Your mix is Moderate growth.`]].map(([d, t], i) => <div key={d} style={{ display: 'flex', gap: 14 }}><div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><div style={{ width: 9, height: 9, borderRadius: 5, background: 'var(--indigo)', marginTop: 4 }} />{i < 3 && <div style={{ flex: 1, width: 1, background: 'var(--border)' }} />}</div><div style={{ paddingBottom: 20 }}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{d}</div><div style={{ fontSize: 14.5, lineHeight: 1.5, marginTop: 2 }}>{t}</div></div></div>)}</>;
  else if (page === 'income') body = <><div className="mono" style={{ fontSize: 28 }}>₦11,420<span style={{ fontSize: 14, color: 'var(--ink3)' }}> /yr</span></div><div style={{ fontSize: 13, color: 'var(--ink2)', marginBottom: 14 }}>Expected dividends and coupons from what you hold today.</div><ListCard>{[['FGN Bond Fund', 'Coupon · quarterly', '₦2,775'], ['DANGCEM', 'Dividend · Feb & Aug', '₦1,250'], ['GTCO', 'Dividend · Apr', '₦1,100'], ['Lotus Halal (Sukuk)', 'Profit-share · monthly', '₦1,270'], ['NGX Equity Basket', 'Dividends · reinvested', '₦5,025']].map(([n, d, v], i) => <LRow key={n} title={n} sub={d} right={v} last={i === 4} />)}</ListCard></>;
  else if (page === 'tax') body = <><Table rows={[['Dividend tax (withheld)', '₦1,142'], ['Capital gains to date', '₦9,640'], ['CGT due (10% over threshold)', '₦0', 'var(--teal)'], ['Tax year', 'Jan – Dec 2026']]} /><div style={{ marginTop: 14 }}><NahlCard>Dividend tax is withheld at source, so there's nothing to file for it. Gains under the exemption threshold carry no CGT. I'll warn you before any sale would trigger tax.</NahlCard></div><div style={{ marginTop: 14 }}><Btn variant="light" icon="doc" onClick={() => toast('Tax summary sent to your email')}>Email my tax summary</Btn></div></>;
  else if (page === 'drift') body = <><div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5, marginBottom: 14 }}>Your profile says Moderate growth. Here's how your real portfolio compares.</div><Table rows={[['Equities', '62% vs 60% target', 'var(--amber)'], ['Fixed income', '23% vs 25% target', 'var(--amber)'], ['Sukuk', '15% vs 15% target', 'var(--teal)'], ['Single-stock max', 'DANGCEM 24% of stocks', 'var(--amber)']]} /><div style={{ marginTop: 14 }}><Btn onClick={() => nav.push('rebalance')}>Review rebalance</Btn></div></>;
  else if (page === 'events') body = <ListCard>{[...EARNINGS_SOON.map((e) => [e.t, `${e.what} · ${e.when}`, 'calendar', 'blue']), ['DANGCEM', 'Dividend ex-date · 12 Dec', 'dollar', 'teal'], ['FGN Bond Fund', 'Coupon payment · 1 Dec', 'dollar', 'teal']].map(([t, d, i, tone], k, a) => <LRow key={k} icon={i} tone={tone} title={t} sub={d} chevron onClick={() => STOCKS.some((x) => x.t === t) ? nav.push('stock', { t }) : nav.push('fundDetail', { id: 'FGNBOND' })} last={k === a.length - 1} />)}</ListCard>;
  else if (page === 'custody') body = <><Info icon="shield">Every share is registered in your name at CSCS, not pooled under Savvy Bee. Funds are held by an independent custodian.</Info><Label>Your CSCS account</Label><Table rows={[['CHN', 'C00•••4521'], ['Broker', 'Parthian Partners'], ['Last reconciled', 'Today, 06:00', 'var(--teal)']]} /><Label>Holdings at CSCS</Label><ListCard>{stocks.map((h, i) => <LRow key={h.ticker} title={h.ticker} sub={`${h.units} shares`} right={<span style={{ color: 'var(--teal)' }}>✓ matched</span>} last={i === stocks.length - 1} />)}</ListCard></>;
  else if (page === 'statements') body = <ListCard>{['November 2026', 'October 2026', 'September 2026', 'Q3 2026 summary', '2025 annual statement'].map((m, i) => <LRow key={m} icon="doc" title={m} sub="PDF · emailed on request" right={<span onClick={() => toast(`${m} statement sent to your email`)} style={{ fontFamily: 'var(--sans)', fontSize: 13, color: 'var(--amber)', cursor: 'pointer' }}>Send</span>} last={i === 4} />)}</ListCard>;
  else if (page === 'news') body = <>{[...NEWS, ...NEWS.map((n) => ({ ...n, h: n.h.replace('Dangote Cement', 'MTN Nigeria'), t: '3d ago' }))].map((n, i) => <Card key={i} style={{ marginBottom: 8 }}><div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--amber)' }}>{n.src}</div><div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.4, marginTop: 4 }}>{n.h}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 4 }}>{n.t}</div></Card>)}</>;
  else body = <Empty icon="invest" title="Coming soon" body="" />;
  return <Page><NavHeader title={T[page] ?? 'Invest'} onBack={nav.back} /><Scroll>{body}</Scroll></Page>;
}

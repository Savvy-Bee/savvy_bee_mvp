import { useWide } from '../ui/layout';
import { useRef, useState, type ReactNode } from 'react';
import { store, useApp } from '../store';
import { positions, safeToSpend, initials, fmt, monthStats, subsSummary, feed, dayLabel } from '../engine';
import { Icon, BeeMark } from '../ui/icons';
import { Card, Tile } from '../ui/kit';
import { Lines, walk, Seg, Ring, Spark, Segs, Hscroll, MiniCard, Nudge, Label, LinkText, PillBtn, NahlCard, Dark, Progress, Avatar } from '../ui/kit2';
import { useNav } from '../nav';
import { useMoney, AskBar, useDone } from './shared';
import { STEPS, stepDone } from './onboarding';
import { HomeDesk } from './homeDesk';

const COLORS = { external: 'var(--external)', wallet: 'var(--ink)', saved: 'var(--saved)', invested: 'var(--blue)', hive: 'var(--indigo)' };

export function TopBar({ firstRun }: { firstRun?: boolean }) {
  const s = useApp();
  const nav = useNav();
  const unread = s.notes.some((n) => !n.read);
  // Desktop has its own top bar and sidebar, so skip the phone header.
  if (useWide()) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '4px 18px 6px', gap: 16, flex: 'none' }}>
      <button onClick={() => nav.push('settings')} className="press" style={{ width: 44, height: 44, borderRadius: 22, border: 'none', background: 'var(--t-amber)', color: 'var(--amber)', fontSize: 15, fontWeight: 500, letterSpacing: '.04em', cursor: 'pointer' }}>{initials(s.user.name || 'Ope O')}</button>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><BeeMark s={20} /><span style={{ fontSize: 19, fontWeight: 500, letterSpacing: '-0.01em' }}>savvy bee</span></div>
      {firstRun ? <button onClick={() => store.set((d) => { d.dark = !d.dark; })} style={{ width: 38, height: 38, borderRadius: 19, border: 'none', background: 'var(--input)', display: 'grid', placeItems: 'center' }} aria-label="Theme"><Icon n={s.dark ? 'moon' : 'sun'} s={18} c="var(--ink2)" /></button> : <>
        <button onClick={() => store.set((d) => { d.dark = !d.dark; })} style={{ border: 'none', background: 'none', padding: 9, margin: -9 }} aria-label="Theme"><Icon n={s.dark ? 'sun' : 'moon'} s={21} /></button>
        <button onClick={() => nav.push('search')} style={{ border: 'none', background: 'none', padding: 9, margin: -9 }} aria-label="Search"><Icon n="search" s={21} /></button>
        <button onClick={() => nav.push('notifications')} style={{ border: 'none', background: 'none', padding: 9, margin: -9, position: 'relative' }} aria-label="Notifications">
          <Icon n="bell" s={21} />{unread && <span style={{ position: 'absolute', top: -1, right: 0, width: 7, height: 7, borderRadius: 4, background: 'var(--amber2)' }} />}
        </button></>}
    </div>
  );
}

export function Carousel({ items, onIndex, width = 290 }: { items: ReactNode[]; onIndex?: (i: number) => void; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  // Desktop has room to show several cards side by side, so left-align and stop dimming the rest.
  const wide = useWide();
  const onScroll = () => { const el = ref.current; if (!el) return; const k = Math.round(el.scrollLeft / (width + 12)); if (k !== i) { setI(k); onIndex?.(k); } };
  return (
    <>
      <div ref={ref} onScroll={onScroll} className="noscroll" style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: wide ? '10px 0 14px' : '10px calc(50% - ' + width / 2 + 'px) 14px' }}>
        {items.map((c, k) => <div key={k} onClick={() => k !== i && ref.current?.scrollTo({ left: k * (width + 12), behavior: 'smooth' })} style={{ flex: 'none', width, scrollSnapAlign: wide ? 'start' : 'center', transition: 'transform .25s, opacity .25s', transform: wide || k === i ? 'none' : 'scale(.93)', opacity: wide || k === i ? 1 : 0.55 }}>{c}</div>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8 }}>{items.map((_, k) => <div key={k} style={{ width: k === i ? 22 : 6, height: 6, borderRadius: 3, background: k === i ? 'var(--ink)' : 'var(--border)', transition: 'width .2s' }} />)}</div>
    </>
  );
}

const Bar = ({ parts, h = 10 }: { parts: [number, string][]; h?: number }) => <Segs parts={parts} h={h} />;

// ---------------------------------------------------------------- first run
function HomeFirstRun() {
  const s = useApp();
  const nav = useNav();
  const hr = new Date().getHours();
  const first = (s.user.name || 'there').split(' ')[0];
  const setup: [string, string, string, string, string, () => void, boolean][] = [
    ['shield', 'amber', 'Verify your BVN', 'Required by CBN', '2 min', () => nav.push('kyc', { step: 'bvn' }), !!s.user.bvn],
    ['mail', 'blue', 'Add your email', 'Receipts & recovery', '1 min', () => nav.push('kyc', { step: 'email' }), !!s.user.email],
    ['bank', 'teal', 'Connect a bank', 'Read-only balances', '1 min', () => nav.push('linkBank'), s.accounts.length > 0],
    ['arrowUp', 'amber', 'Add your first goal', 'Somewhere to grow', '1 min', () => nav.push('goalNew'), s.goals.length > 0],
    ['invest', 'purple', 'Connect CSCS', 'Import existing stocks', 'Optional', () => nav.push('cscs'), false],
  ];
  const done = setup.filter((x) => x[6]).length;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <TopBar firstRun />
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', padding: '6px 20px 16px' }}>
        <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.02em' }}>Good {hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}, {first}</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 6 }}>Your cockpit is still dark. Connect one account and Nahl brings your whole money life online.</div>
        <div style={{ marginTop: 18, border: '1.5px dashed var(--border)', borderRadius: 20, padding: '28px 20px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ width: 60, height: 60, borderRadius: 16, background: '#EBD9AE', display: 'grid', placeItems: 'center' }}><BeeMark s={30} c="#B8860B" /></div></div>
          <div className="label" style={{ marginTop: 16 }}>Total net worth</div>
          <div className="mono" style={{ fontSize: 30, color: 'var(--ink3)', margin: '8px 0 16px', letterSpacing: '.1em' }}>₦— — —</div>
          <button onClick={() => nav.push('linkBank')} className="press" style={{ border: 'none', background: '#1C1917', color: '#fff', borderRadius: 24, padding: '12px 20px', fontSize: 14.5, fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>Connect an account <Icon n="arrowR" s={15} c="#fff" /></button>
        </div>
        {!s.wallet && <Card onClick={() => nav.push('openWallet')} style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <Tile n="wallet" tone="amber" size={40} icon={18} radius={11} />
          <div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Open a Savvy Bee Wallet</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>Free, instant, NDIC-insured account</div></div><Icon n="chev" s={16} c="var(--ink3)" />
        </Card>}
        <Card style={{ marginTop: 14, padding: '14px 16px 4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontSize: 15, fontWeight: 500 }}>Get set up</div><div style={{ fontSize: 13, color: 'var(--ink3)' }}>{done} of 5</div></div>
          <div style={{ margin: '10px 0 4px' }}><Progress pct={(done / 5) * 100} color="var(--gold-line)" h={3} /></div>
          {setup.map(([icon, tone, t, sub, time, fn, ok], i) => (
            <div key={t} className="press" onClick={fn} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
              <Tile n={ok ? 'check' : icon} tone={ok ? 'teal' : tone} size={34} icon={15} radius={10} />
              <div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500, color: ok ? 'var(--ink3)' : 'var(--ink)' }}>{t}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{sub}</div></div>
              <span className="mono" style={{ fontSize: 11.5, color: ok ? 'var(--teal)' : 'var(--ink3)' }}>{ok ? 'Done' : time}</span><Icon n="chev" s={14} c="var(--ink3)" />
            </div>
          ))}
        </Card>
        <Label>Unlocks once connected</Label>
        {[['card', 'Spending', 'Categorised the moment a bank connects'], ['saveTab', 'Savings goals', 'Auto-save rules Nahl runs for you'], ['invest', 'Investing', 'Preview the invest hub before you activate']].map(([i, t, sub]) => (
          <div key={t} onClick={() => nav.go(t === 'Spending' ? 'spend' : t === 'Investing' ? 'invest' : 'save')} className="press" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', marginBottom: 10, opacity: 0.6 }}>
            <Tile n={i} tone="grey" size={34} icon={15} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{t}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{sub}</div></div><Icon n="lock" s={15} c="var(--ink3)" />
          </div>
        ))}
      </div>
      <Nudge text="Connect a bank and I'll map your whole money life in seconds." action="Connect" onAction={() => nav.push('linkBank')} />
      <AskBar placeholder="I'll come alive once you connect an account" disabled onClick={() => nav.go('nahl')} />
    </div>
  );
}

// ---------------------------------------------------------------- home
export function Home() {
  const s = useApp();
  const wide = useWide();
  if (!s.wallet && !s.accounts.length) return <HomeFirstRun />;
  return wide ? <HomeDesk /> : <HomeFull />;
}

function HomeFull() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  const sts = safeToSpend(s);
  const st = monthStats(s);
  const subs = subsSummary(s);
  const [idx, setIdx] = useState(0);
  const [range, setRange] = useState<'30D' | '90D'>('30D');
  const todo = STEPS.filter((x) => !stepDone(s, x.key));
  const [oneThing, doOneThing] = useDone('home-notion');
  const [hideOne, setHideOne] = useState(false);

  const cards: { kind: string; node: ReactNode; id?: string }[] = [
    { kind: 'combined', node: (
      <div style={{ background: 'var(--card)', borderRadius: 20, padding: '20px 22px', height: 168, boxShadow: '0 8px 24px rgba(28,25,23,.08), inset 0 0 0 1px var(--border)', display: 'flex', flexDirection: 'column' }}>
        <div className="label" style={{ color: 'var(--ink2)' }}>◆ Combined</div>
        <div className="mono" style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 'auto' }}>{m(p.total)}</div>
        <div style={{ fontSize: 13.5, color: 'var(--ink3)', margin: '6px 0 12px' }}>Combined</div>
        <Bar h={4} parts={[[p.external, COLORS.external], [p.wallet, COLORS.wallet], [p.saved, COLORS.saved], [p.invested, COLORS.invested], [p.hive, COLORS.hive]]} />
      </div>) },
    s.wallet ? { kind: 'wallet', node: (
      <div onClick={() => nav.push('wallet')} style={{ background: '#1C1917', color: '#fff', borderRadius: 20, padding: '20px 22px', height: 168, display: 'flex', flexDirection: 'column', boxShadow: '0 10px 28px rgba(28,25,23,.25)' }}>
        <div className="mono" style={{ fontSize: 11.5, letterSpacing: '.08em', color: '#EF9F27' }}>● SAVVY BEE · TRANSACTABLE</div>
        <div className="mono" style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 'auto' }}>{m(p.wallet)}</div>
        <div style={{ fontSize: 13.5, color: '#B5B0A6', marginTop: 6 }}>Savvy Bee Wallet</div>
      </div>) }
      : { kind: 'nowallet', node: (
      <div onClick={() => nav.push('openWallet')} className="press" style={{ background: 'var(--card)', borderRadius: 20, padding: '20px 22px', height: 168, display: 'flex', flexDirection: 'column', border: '1.5px dashed var(--border)' }}>
        <div className="mono" style={{ fontSize: 11.5, letterSpacing: '.08em', color: 'var(--amber)' }}>● SAVVY BEE WALLET</div>
        <div style={{ fontSize: 19, fontWeight: 500, marginTop: 'auto' }}>Open your wallet</div>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 6, lineHeight: 1.4 }}>Free, instant, NDIC-insured. Takes a minute.</div>
      </div>) },
    ...s.accounts.map((a) => ({ kind: 'bank', id: a.id, node: (
      <div onClick={() => nav.push('bank', { id: a.id })} style={{ background: 'var(--card)', borderRadius: 20, padding: '20px 22px', height: 168, display: 'flex', flexDirection: 'column', boxShadow: '0 8px 24px rgba(28,25,23,.06), inset 0 0 0 1px var(--border)' }}>
        <div className="label" style={{ color: 'var(--ink2)' }}>○ View only {a.status === 'reauth' && <span style={{ color: 'var(--red)' }}>· reconnect</span>}</div>
        <div className="mono" style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 'auto' }}>{m(a.balance)}</div>
        <div style={{ fontSize: 13.5, color: 'var(--ink3)', marginTop: 6 }}>{a.name}</div>
      </div>) })),
  ];
  const active = cards[Math.min(idx, cards.length - 1)];
  let header = 'Total net position', big = p.total, rows: [string, number, string][] = [
    ['External spendable', p.external, COLORS.external], ['Wallet', p.wallet, COLORS.wallet], ['Saved', p.saved, COLORS.saved], ['Invested', p.invested, COLORS.invested], ['Hive', p.hive, COLORS.hive]];
  if (active.kind === 'wallet' || active.kind === 'nowallet') { header = 'Savvy Bee position'; big = p.savvy; rows = rows.slice(1); }
  const bank = active.kind === 'bank' ? s.accounts.find((a) => a.id === active.id) : null;
  const total = rows.reduce((a, r) => a + r[1], 0) || 1;
  const trend = walk(range === '30D' ? 30 : 90, p.total / 100 - (range === '30D' ? 85_000 : 230_000), range === '30D' ? 2900 : 2600, 9000, 7);
  const momentum = walk(24, 30_000, 700, 3000, 5);
  const out = st.spent + st.saved + st.invested;
  const floorClear = sts.wallet - sts.bills - s.user.floor;
  const sources = [
    ...s.accounts.map((a, i) => ({ n: a.name, c: ['#E07B39', 'var(--indigo)', 'var(--teal)', 'var(--blue)'][i % 4], l: `${a.name === 'GTBank' ? 'Salary, bills' : a.name === 'Kuda' ? 'Daily spend' : a.name === 'OPay' ? 'Airtime, transfers' : 'Spend & income'} · ${a.txns.length * 40} txns`, id: a.id })),
    ...(s.wallet ? [{ n: 'Savvy Bee', c: 'var(--amber)', l: 'Wallet, goals, invest · native', id: 'wallet' }] : []),
  ];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <TopBar />
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', paddingBottom: 16 }}>
        <Carousel items={cards.map((c) => c.node)} onIndex={setIdx} />
        <div style={{ padding: '0 20px' }}>
          {bank ? (
            <>
              <div className="label" style={{ marginTop: 14 }}>{bank.name} · view only</div>
              <div className="mono" style={{ fontSize: 38, fontWeight: 500, letterSpacing: '-0.03em', margin: '8px 0 10px' }}>{m(bank.balance)}</div>
              <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5 }}>Read through Mono, last synced {new Date(bank.lastSynced).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. To spend it with Savvy Bee, move it into your wallet.</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><PillBtn onClick={() => nav.push('fund', { from: bank.id })} icon="arrowDown">Move to wallet</PillBtn><PillBtn variant="outline" onClick={() => nav.push('bank', { id: bank.id })}>Transactions</PillBtn></div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                <div className="label">{header}</div>
                <button onClick={() => store.set((d) => { d.hide = !d.hide; })} style={{ border: 'none', background: 'none', padding: 10, margin: -10 }} aria-label="Hide amounts"><Icon n={s.hide ? 'eyeOff' : 'eye'} s={20} c="var(--ink2)" /></button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0 16px', flexWrap: 'wrap' }}>
                <div className="mono" style={{ fontSize: 36, fontWeight: 500, letterSpacing: '-0.03em' }}>{m(big)}</div>
                <span className="mono" style={{ fontSize: 12, color: 'var(--teal)', background: 'var(--t-teal)', borderRadius: 14, padding: '4px 9px' }}>↑ +{active.kind === 'combined' ? '1.8' : '2.1'}% today</span>
              </div>
              <Bar parts={rows.map((r) => [r[1], r[2]])} />
              <div style={{ marginTop: 6 }}>
                {rows.map(([label, v, c]) => (
                  <div key={label} className="press" onClick={() => nav.go(label === 'Saved' ? 'save' : label === 'Invested' ? 'invest' : label === 'Hive' ? 'hive' : 'spend')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ width: 9, height: 9, borderRadius: 2, background: c }} />
                    <div style={{ flex: 1, fontSize: 15 }}>{label}</div>
                    <div className="mono" style={{ fontSize: 14 }}>{s.hide ? '••••' : fmt(v, { short: true })}</div>
                    <div className="mono" style={{ fontSize: 12.5, color: 'var(--ink3)', width: 36, textAlign: 'right' }}>{Math.round((v / total) * 100)}%</div>
                  </div>
                ))}
              </div>
            </>
          )}

          <Label>Where your money is working</Label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <WorkTile icon="card" tone="grey" title="Spendable" body={s.wallet ? `${m(p.wallet)} · safe-to-spend ${s.hide ? '••' : fmt(sts.value, { short: true })}` : 'Open your wallet'} onClick={() => nav.go('spend')} />
            <WorkTile icon="arrowUp" tone="teal" title="Savings" body={`${m(p.saved)} · ${s.goals.length} goals · auto-save on`} onClick={() => nav.go('save')} />
            <WorkTile icon="invest" tone="blue" title="Investments" body={`${m(p.invested)} · NGX + crypto · +2.1% YTD`} onClick={() => nav.go('invest')} />
            <WorkTile icon="hive" tone="purple" title="Hive" body={`${m(p.hive)} · 2 pools · payout in 6d`} onClick={() => nav.go('hive')} />
          </div>

          <Label>What's informing your intelligence</Label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {sources.map((x) => (
              <Card key={x.n} pad={14} onClick={() => (x.id === 'wallet' ? nav.push('wallet') : nav.push('bank', { id: x.id }))}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, fontWeight: 500 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: x.c }} />{x.n}</div>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 8, lineHeight: 1.45 }}>{x.l}</div>
              </Card>
            ))}
            <Card pad={14} onClick={() => nav.push('linkBank')} style={{ boxShadow: 'none', border: '1.5px dashed var(--border)', display: 'grid', placeItems: 'center', color: 'var(--ink2)', fontSize: 13.5 }}><span><Icon n="plus" s={14} /> Add a source</span></Card>
          </div>

          <Card style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="mono" style={{ fontSize: 12, color: 'var(--ink3)' }}>Net-worth trend</div>
              <div style={{ display: 'flex', gap: 4 }}>{(['30D', '90D'] as const).map((r) => <button key={r} onClick={() => setRange(r)} className="mono" style={{ border: 'none', borderRadius: 12, padding: '4px 10px', fontSize: 11.5, background: range === r ? '#1C1917' : 'var(--input)', color: range === r ? '#fff' : 'var(--ink3)', cursor: 'pointer' }}>{r}</button>)}</div>
            </div>
            <div style={{ marginTop: 14 }}><Lines height={80} series={[{ data: trend, color: '#B8893A', fill: true }]} /></div>
            <div className="mono" style={{ fontSize: 12, color: 'var(--ink2)', marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>↗ +₦85k/mo · accelerating · 4.2mo to ₦1M</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 12 }}><span style={{ color: 'var(--ink2)' }}>This month's flow</span><span className="mono"><span style={{ color: 'var(--teal)' }}>▲ {fmt(st.inflow, { short: true })} in</span>  ▼ {fmt(out, { short: true })} out</span></div>
            <div style={{ marginTop: 8 }}><Segs parts={[[st.inflow, 'var(--teal)'], [out, 'var(--ink)']]} h={6} /></div>
          </Card>

          <Label right={<button onClick={() => nav.push('momentum')} style={{ border: 'none', background: 'none', padding: 0 }} aria-label="About momentum"><Icon n="info" s={15} c="var(--ink3)" /></button>}>Financial momentum</Label>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <div className="mono" style={{ fontSize: 34, fontWeight: 500, letterSpacing: '-0.03em' }}>+₦47,000<span style={{ fontSize: 15, color: 'var(--ink3)' }}>/mo</span></div>
            <span style={{ fontSize: 12, color: 'var(--red)', background: 'var(--t-red)', borderRadius: 14, padding: '4px 9px' }}>↓ slowing</span>
          </div>
          <div style={{ margin: '10px 0 14px' }}><Lines height={60} series={[{ data: momentum, color: '#B8893A' }]} /></div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('twin')}><div className="mono" style={{ fontSize: 20, fontWeight: 500 }}>9.0 mo</div><div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 4 }}>to your ₦2M mark</div></Card>
            <Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('twin')}><div className="mono" style={{ fontSize: 20, fontWeight: 500 }}>11.3 yrs</div><div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 4 }}>to your ₦10M goal</div></Card>
          </div>

          <Label right={<span style={{ fontSize: 12, color: 'var(--ink3)' }}>tap to commit</span>}>Move it faster</Label>
          <Lever k="lever-roundup" icon="arrowUp" tone="blue" title="Turn on round-ups" sub="Spare change from every purchase, auto-saved to Rent" gain="+₦4k" cta="Turn on" done="Round-ups on. Spare change goes to Rent." />
          <Lever k="lever-autoinvest" icon="invest" tone="purple" title="Auto-invest ₦15k monthly" sub="A steady drip into your NGX index portfolio" gain="+₦3k" cta="Start" done="Auto-invest set for the 2nd of each month." />
          <Lever k="lever-subs" icon="trash" tone="coral" title={`Cancel ${subs.unused.length || 2} stale subscriptions`} sub={`${subs.unused.map((u) => u.name).join(' + ') || 'Notion + Netflix'}, untouched for 60 days`} gain={`+₦${Math.round((subs.unusedMonthly || 720000) / 100000)}k`} cta="Cancel"
            done="Cancelled. We'll watch for the next charge." onDo={() => store.set((d) => { d.subs.forEach((x) => { if (x.lastOpenedDays >= 30) x.cancelled = true; }); })} />
          <div style={{ display: 'flex', gap: 8, fontSize: 12.5, color: 'var(--ink3)', lineHeight: 1.45, margin: '4px 0 14px' }}><Icon n="info" s={14} c="var(--coral)" style={{ marginTop: 2 }} />These aren't guesses: each lever is one concrete action you can commit to today.</div>
          <Dark onClick={() => nav.push('twin')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#3A3835', display: 'grid', placeItems: 'center' }}><Icon n="sliders" s={17} c="#fff" /></div>
            <div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Show me the path</div><div style={{ fontSize: 12.5, color: '#B5B0A6' }}>Meet your financial twin, step by step</div></div><Icon n="chev" s={16} c="#B5B0A6" />
          </Dark>
          <Card onClick={() => nav.push('floor')} style={{ marginTop: 12, boxShadow: 'inset 3px 0 0 var(--teal), inset 0 0 0 1px var(--border)', display: 'flex', gap: 12, alignItems: 'center' }}>
            <Tile n="shield" tone="teal" size={36} icon={16} radius={10} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14.5, fontWeight: 500 }}>Safety Floor <span style={{ fontSize: 12, color: floorClear > 0 ? 'var(--teal)' : 'var(--red)', fontWeight: 400 }}>{floorClear > 0 ? 'comfortably above' : 'at risk'}</span></div>
              <div style={{ margin: '8px 0 6px' }}><Progress pct={Math.min(100, (sts.wallet / Math.max(1, s.user.floor * 3)) * 40)} color="var(--teal)" h={4} /></div>
              <div style={{ fontSize: 12.5, color: 'var(--ink2)' }}>You're {fmt(Math.max(0, floorClear), { short: true })} clear of your floor</div>
            </div><Icon n="chev" s={16} c="var(--ink3)" />
          </Card>

          <Label>Understand your money</Label>
          <Hscroll>
            <MiniCard w={150} icon="data" tone="teal" title="The Money Graph" sub="See every naira flow, and redirect it live" onClick={() => nav.push('moneyGraph')} />
            <MiniCard w={150} icon="sliders" tone="blue" title="Life Scenarios" sub="Model a what-if across all three pillars" onClick={() => nav.push('scenarios')} />
            <MiniCard w={150} icon="trophy" tone="amber" title="Milestones" sub="Your private real wins" onClick={() => nav.push('milestones')} />
            <MiniCard w={150} icon="calendar" tone="purple" title="Goal forecast" sub="Which goals land on time" onClick={() => nav.push('forecast')} />
            <MiniCard w={150} icon="doc" tone="coral" title="Quarterly audit" sub="A calm 90-day look back" onClick={() => nav.push('audit')} />
          </Hscroll>

          {todo.length > 0 && <>
            <Label right={<span style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{8 - todo.length} of 8</span>}>Unlock your full cockpit</Label>
            <div style={{ marginTop: -4, marginBottom: 12 }}><Progress pct={((8 - todo.length) / 8) * 100} color="var(--gold-line)" h={3} /></div>
            <Hscroll>{todo.map((x) => <MiniCard key={x.key} w={124} icon={x.icon} tone={x.tone} title={x.label} sub={x.time} onClick={() => nav.push('kyc', { step: x.key === 'bank' ? undefined : x.key })} />)}</Hscroll>
          </>}

          <Label>Total net worth</Label>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}><div className="mono" style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em' }}>{m(p.total)}</div><span style={{ fontSize: 13, color: 'var(--teal)' }}>+5.7% this month</span></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '12px 0' }}>
            {([['Wallet', p.wallet, 'var(--ink)'], ['External', p.external, 'var(--external)'], ['Saved', p.saved, 'var(--saved)'], ['Invested', p.invested, 'var(--blue)'], ['Hive', p.hive, 'var(--indigo)']] as const).map(([l, v, c]) => (
              <span key={l} className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '6px 10px', borderRadius: 10, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)' }}><span style={{ width: 7, height: 7, borderRadius: 2, background: c }} />{l} {s.hide ? '••' : fmt(v)}</span>
            ))}
          </div>
          <Segs h={6} parts={[[p.wallet, 'var(--ink)'], [p.external, 'var(--external)'], [p.saved, 'var(--saved)'], [p.invested, 'var(--blue)'], [p.hive, 'var(--indigo)']]} />
          <button onClick={() => nav.push('yield')} className="press" style={{ marginTop: 12, border: 'none', background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', borderRadius: 18, padding: '7px 12px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)', cursor: 'pointer' }}><Icon n="shield" s={13} c="var(--teal)" />₦98k protected from naira inflation<Icon n="chev" s={12} c="var(--ink3)" /></button>

          {s.wallet && <Dark style={{ marginTop: 16, opacity: s.frozen ? 0.75 : 1 }}>
            <div className="mono" style={{ fontSize: 11, letterSpacing: '.1em', color: '#9C9A95' }}>SPENDABLE {s.frozen && <span style={{ color: '#EF9F27' }}>· FROZEN</span>}</div>
            <div className="mono" style={{ fontSize: 26, fontWeight: 500, marginTop: 8 }}>{m(p.wallet)}</div>
            <div style={{ position: 'absolute', right: 20, top: 20, width: 34, height: 24, borderRadius: 6, background: '#B8893A' }} />
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 22 }}>
              <span className="mono" style={{ flex: 1, fontSize: 13, letterSpacing: '.12em', color: '#B5B0A6' }}>•••• •••• •••• {s.wallet.accountNumber.slice(-4)}</span>
              <button onClick={() => store.set((d) => { d.frozen = !d.frozen; })} style={{ border: 'none', background: 'none', color: '#F3F1EC', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}><Icon n="freeze" s={13} c="#F3F1EC" />{s.frozen ? 'Unfreeze' : 'Freeze'}</button>
              <button onClick={() => nav.push('wallet')} style={{ border: 'none', background: 'none', color: '#F3F1EC', fontSize: 12.5, marginLeft: 12, cursor: 'pointer' }}>Details ›</button>
            </div>
          </Dark>}

          <Card style={{ marginTop: 12 }} onClick={() => nav.go('save')}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 70, height: 70 }}>
                {s.goals.slice(0, 3).map((g, i) => <div key={g.id} style={{ position: 'absolute', inset: i * 9 }}><Ring pct={(g.saved / g.target) * 100} size={70 - i * 18} stroke={5} color={g.color} /></div>)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="label">Saved</div><span style={{ fontSize: 11.5, color: 'var(--amber)', background: 'var(--t-amber)', borderRadius: 10, padding: '2px 8px' }}>☆ 11-wk streak</span></div>
                <div className="mono" style={{ fontSize: 22, fontWeight: 500, margin: '4px 0 6px' }}>{m(p.saved)}</div>
                {s.goals.slice(0, 3).map((g) => <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><span style={{ width: 7, height: 7, borderRadius: 2, background: g.color }} /><span style={{ color: 'var(--ink2)' }}>{g.name}</span><span className="mono">{Math.round((g.saved / g.target) * 100)}%</span></div>)}
              </div>
            </div>
          </Card>
          <Card style={{ marginTop: 12 }} onClick={() => nav.push('portfolio')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}><div className="label">Invested</div><div className="mono" style={{ fontSize: 22, fontWeight: 500, margin: '4px 0' }}>{m(p.invested)}</div><div style={{ fontSize: 12.5 }}><span style={{ color: 'var(--teal)' }}>+2.1% this week</span> <span style={{ color: 'var(--ink3)' }}>NGX ▲0.8%</span></div></div>
              <Spark data={walk(20, 10, 0.4, 1.4, 4)} color="var(--indigo)" w={110} h={40} />
            </div>
          </Card>
          <Card style={{ marginTop: 12 }} onClick={() => nav.push('activity')}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div style={{ fontSize: 13.5, color: 'var(--ink2)' }}>This month's flow</div><Icon n="chev" s={15} c="var(--ink3)" /></div>
            <div style={{ fontSize: 16, fontWeight: 500, margin: '8px 0 10px' }}>In {fmt(st.inflow, { short: true })} →</div>
            <Segs h={6} parts={[[st.saved, 'var(--blue)'], [st.spent, 'var(--ink)'], [Math.max(0, st.inflow - st.saved - st.spent), 'var(--teal)']]} />
            <div style={{ display: 'flex', gap: 14, fontSize: 12, marginTop: 8, color: 'var(--ink2)' }}><span>■ Saved {fmt(st.saved, { short: true })}</span><span>■ Spent {fmt(st.spent, { short: true })}</span><span style={{ color: 'var(--teal)' }}>■ Kept {fmt(Math.max(0, st.inflow - st.saved - st.spent), { short: true })}</span></div>
          </Card>

          <div style={{ marginTop: 12 }}>
            <NahlCard actions={<PillBtn variant="outline" icon="chat" onClick={() => nav.go('nahl')}>Ask Nahl</PillBtn>}>
              You're <span style={{ color: 'var(--red)' }}>{fmt((st.over[0]?.spent ?? 0) - (st.over[0]?.limit ?? 0), { short: true })} over on {st.over[0]?.cat.toLowerCase() ?? 'food'}</span>, but your savings streak and a +2.1% portfolio week put you <span style={{ color: 'var(--teal)' }}>₦18,200 net positive</span> overall.
              {!hideOne && !oneThing && <div style={{ background: 'var(--input)', borderRadius: 12, padding: 14, marginTop: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="label">Today's 1 thing</div><button onClick={() => setHideOne(true)} style={{ border: 'none', background: 'none', padding: 0 }} aria-label="Dismiss"><Icon n="x" s={13} c="var(--ink3)" /></button></div>
                <div style={{ fontSize: 14, margin: '8px 0 12px' }}>Cancel the unused Notion sub, saves ₦28,800/yr</div>
                <PillBtn onClick={() => { store.set((d) => { const x = d.subs.find((y) => y.name === 'Notion'); if (x) x.cancelled = true; }); doOneThing('Notion cancelled. ₦28,800 a year back.'); }}>Cancel it</PillBtn>
              </div>}
            </NahlCard>
          </div>

          <Label>Things to act on</Label>
          <ActCard icon="arrowDown" tone="teal" title="Salary lands Friday" sub="₦320k expected, Nahl will split it the moment it lands" cta="Review" onClick={() => nav.push('paydayPlan')} />
          <ActCard icon="invest" tone="amber" title="DANGCEM earnings call" sub="In 3 days, you hold 4 shares, up 4.2% this week" cta="Open" onClick={() => nav.push('stock', { t: 'DANGCEM' })} />
          <ActCard icon="house" tone="blue" title="Rent goal almost funded" sub="82% there, ₦27k left to fully cover next rent" cta="Top up" onClick={() => nav.push('goal', { id: 'g_rent' })} />
          <ActCard icon="hive" tone="coral" title="Ahead of your Hive" sub="You saved more than 75% of your circle this week" cta="View" onClick={() => nav.go('hive')} />

          <Label right={<LinkText onClick={() => nav.push('activity')}>All ›</LinkText>}>Recent</Label>
          {feed(s).slice(0, 4).map((t, i) => (
            <div key={t.id} className="press" onClick={() => nav.push('txn', { id: t.id })} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}>
              <Tile n={t.direction === 'in' ? 'arrowDown' : t.category === 'Savings' ? 'arrowUp' : 'bag'} tone={t.direction === 'in' ? 'teal' : t.category === 'Savings' ? 'blue' : 'grey'} size={36} icon={16} radius={10} />
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14.5, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.narration}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{t.category} · {dayLabel(t.date).toLowerCase()}</div></div>
              <div className="mono" style={{ fontSize: 14, color: t.direction === 'in' ? 'var(--teal)' : t.category === 'Savings' ? 'var(--blue)' : 'var(--ink)' }}>{t.direction === 'in' ? '+' : t.category === 'Savings' ? '' : '−'}{m(t.amount)}</div>
            </div>
          ))}
        </div>
      </div>
      <AskBar />
    </div>
  );
}

function Lever({ k, icon, tone, title, sub, gain, cta, done, onDo }: { k: string; icon: string; tone: string; title: string; sub: string; gain: string; cta: string; done: string; onDo?: () => void }) {
  const [ok, set] = useDone(k);
  return (
    <Card style={{ marginBottom: 10, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <Tile n={icon} tone={tone} size={36} icon={16} radius={10} />
      <div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{title}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2, lineHeight: 1.4 }}>{sub}</div></div>
      <div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 12.5, color: 'var(--teal)', marginBottom: 8 }}>{gain}</div><PillBtn done={ok} onClick={() => { onDo?.(); set(done); }}>{cta}</PillBtn></div>
    </Card>
  );
}

function ActCard({ icon, tone, title, sub, cta, onClick }: { icon: string; tone: string; title: string; sub: string; cta: string; onClick: () => void }) {
  const col = ({ teal: 'var(--teal)', amber: 'var(--amber)', blue: 'var(--blue)', coral: 'var(--coral)' } as Record<string, string>)[tone];
  return (
    <div className="press" onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card)', borderRadius: 16, padding: 14, marginBottom: 10, boxShadow: `inset 3px 0 0 ${col}, inset 0 0 0 1px var(--border)` }}>
      <Tile n={icon} tone={tone} size={36} icon={16} radius={10} />
      <div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{title}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2, lineHeight: 1.4 }}>{sub}</div></div>
      <span style={{ fontSize: 13, color: col, fontWeight: 500 }}>{cta} ›</span>
    </div>
  );
}

function WorkTile({ icon, tone, title, body, onClick }: { icon: string; tone: string; title: string; body: string; onClick: () => void }) {
  return (
    <Card onClick={onClick} pad={14}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}><Tile n={icon} tone={tone} size={32} icon={15} radius={9} /><div style={{ fontSize: 15, fontWeight: 500 }}>{title}</div></div>
      <div className="mono" style={{ fontSize: 11.5, color: 'var(--ink2)', marginTop: 12, lineHeight: 1.5 }}>{body}</div>
    </Card>
  );
}

export { Avatar, Seg };

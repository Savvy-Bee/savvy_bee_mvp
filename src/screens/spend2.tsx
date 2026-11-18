import { useWide } from '../ui/layout';
import { SpendDesk } from './spendDesk';
// Spend tab per the demo: all-accounts carousel, where money sits, flow, heatmap, budgets, explore,
// recent, Send / Pay. Plus Recurring, Spending heatmap, Edit budgets and the first-run state.
import { useState } from 'react';
import { store, useApp } from '../store';
import { monthStats, safeToSpend, subsSummary, feed, fmt, monthName, positions, dayLabel } from '../engine';
import { Icon } from '../ui/icons';
import { Card, Tile, Btn, Footer, Scroll, toast, Empty } from '../ui/kit';
import { RootHeader, RoundBtn, NavHeader, Seg, NahlCard, PillBtn, Segs, Legend, Label, LinkText, Hscroll, MiniCard, Nudge, ListCard, LRow, Stat, Progress, IconBtn } from '../ui/kit2';
import { useNav } from '../nav';
import { useMoney, AskBar, useDone } from './shared';
import { Carousel } from './home';
import { BUDGET_RAILS } from '../rails/synth';

const ThemeBtn = () => { const s = useApp(); return <RoundBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const ACC_COLORS = ['#EF9F27', '#E07B39', 'var(--indigo)', 'var(--red)', 'var(--teal)', 'var(--blue)'];
export const CAT_ICON: Record<string, [string, string]> = { 'Food delivery': ['bag', 'coral'], Transport: ['arrowR', 'blue'], Data: ['phone', 'teal'], Utilities: ['bolt', 'amber'], Entertainment: ['nahl', 'purple'] };

function SpendFirstRun() {
  const nav = useNav();
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <RootHeader title="Spend" right={<ThemeBtn />} />
      <Scroll>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}><div style={{ width: 84, height: 84, borderRadius: 22, background: 'var(--t-blue)', display: 'grid', placeItems: 'center' }}><div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--card)', display: 'grid', placeItems: 'center' }}><Icon n="card" s={24} c="var(--blue)" /></div></div></div>
        <div style={{ textAlign: 'center', fontSize: 21, fontWeight: 500, marginTop: 18 }}>No spending to show yet</div>
        <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 10px 18px' }}>Connect a bank and Nahl maps every naira: categorised, budgeted and explained, the moment it lands.</div>
        <Card>
          <div className="label" style={{ marginBottom: 14 }}>A preview of what you'll get</div>
          {[['var(--t-coral)', 55], ['var(--t-teal)', 70], ['var(--t-blue)', 22]].map(([c, w], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < 2 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: c as string }} />
              <div style={{ flex: 1 }}><div style={{ width: 60, height: 7, borderRadius: 4, background: 'var(--input)' }} /><div style={{ height: 4, borderRadius: 2, background: 'var(--input)', marginTop: 8 }}><div style={{ width: `${w}%`, height: '100%', borderRadius: 2, background: 'var(--border)' }} /></div></div>
              <div style={{ width: 34, height: 7, borderRadius: 4, background: 'var(--input)' }} />
            </div>
          ))}
        </Card>
        <div style={{ marginTop: 18 }}><Btn onClick={() => nav.push('linkBank')}>Connect a bank <Icon n="arrowR" s={16} /></Btn></div>
        <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink3)', marginTop: 12 }}><Icon n="lock" s={12} /> Read-only via Open Banking. Nahl never moves money.</div>
      </Scroll>
      <Nudge text="Link a bank and I'll flag stale subscriptions and overspend automatically." action="Connect" onAction={() => nav.push('linkBank')} />
      <AskBar placeholder="Ask me about spending once you connect" disabled />
    </div>
  );
}

export function Spend() {
  const s = useApp();
  const wide = useWide();
  if (!s.wallet && !s.accounts.length) return <SpendFirstRun />;
  return wide ? <SpendDesk /> : <SpendFull />;
}

function SpendFull() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const st = monthStats(s);
  const sts = safeToSpend(s);
  const subs = subsSummary(s);
  const p = positions(s);
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [openCat, setOpenCat] = useState<string | null>(null);
  const accounts = [...(s.wallet ? [{ id: 'wallet', name: 'Savvy Bee wallet', balance: p.wallet }] : []), ...s.accounts.map((a) => ({ id: a.id, name: a.name, balance: a.balance }))];
  const totalAll = accounts.reduce((a, x) => a + x.balance, 0);
  const max = Math.max(...st.byDay, 1);
  const heavy = st.byDay.indexOf(max) + 1;
  const now = new Date();
  const recent = feed(s).filter((t) => t.direction === 'out' && !t.internal).slice(0, 5);

  const cards = [
    <div onClick={() => nav.push('accounts')} style={{ background: 'var(--card)', borderRadius: 18, padding: '16px 18px', height: 156, boxShadow: 'inset 0 0 0 1.5px var(--ink)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="list" s={14} />All accounts</span><span style={{ color: 'var(--ink3)', fontSize: 11.5 }}>{accounts.length} accounts</span></div>
      <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: 'var(--ink3)', marginTop: 16 }}>ALL ACCOUNTS · TOTAL</div>
      <div className="mono" style={{ fontSize: 25, fontWeight: 500, marginTop: 4 }}>{m(totalAll)}</div>
      <div style={{ marginTop: 'auto' }}><Segs h={4} parts={accounts.map((a, i) => [a.balance, ACC_COLORS[i % ACC_COLORS.length]])} /></div>
    </div>,
    ...(s.wallet ? [<div onClick={() => nav.push('wallet')} style={{ background: '#1C1917', color: '#fff', borderRadius: 18, padding: '16px 18px', height: 156, position: 'relative', overflow: 'hidden', boxShadow: 'inset 0 0 0 2px #B8893A', opacity: s.frozen ? 0.7 : 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: '#EF9F27' }} />Savvy Bee{s.frozen && <span style={{ fontSize: 11, color: '#EF9F27' }}>· Frozen</span>}</div>
      <div style={{ position: 'absolute', right: 18, top: 16, width: 32, height: 22, borderRadius: 6, background: '#E3A54A' }} />
      <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#9C9A95', marginTop: 16 }}>WALLET · SPENDABLE</div>
      <div className="mono" style={{ fontSize: 25, fontWeight: 500, marginTop: 4 }}>{m(p.wallet)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 12 }}><span className="mono" style={{ color: '#B5B0A6' }}>••{s.wallet.accountNumber.slice(-4)}</span><span style={{ color: '#EF9F27' }}>Transactable</span></div>
    </div>] : [<div onClick={() => nav.push('openWallet')} style={{ background: 'var(--card)', borderRadius: 18, padding: '16px 18px', height: 156, border: '1.5px dashed var(--border)', display: 'flex', flexDirection: 'column' }}><div style={{ fontSize: 14 }}>● Savvy Bee</div><div style={{ fontSize: 17, fontWeight: 500, marginTop: 'auto' }}>Open your wallet</div><div style={{ fontSize: 12.5, color: 'var(--ink2)' }}>Free, instant, NDIC-insured</div></div>]),
    ...s.accounts.map((a, i) => <div onClick={() => nav.push('bank', { id: a.id })} style={{ background: 'var(--card)', borderRadius: 18, padding: '16px 18px', height: 156, boxShadow: 'inset 0 0 0 1px var(--border)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: ACC_COLORS[(i + 1) % ACC_COLORS.length] }} />{a.name}</div>
      <div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: 'var(--ink3)', marginTop: 16 }}>SPENDABLE · VIEW ONLY</div>
      <div className="mono" style={{ fontSize: 25, fontWeight: 500, marginTop: 4 }}>{m(a.balance)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 12, color: 'var(--ink3)' }}><span className="mono">••{a.accountNumber.slice(-4)}</span><span>{a.status === 'reauth' ? 'Reconnect' : 'via Mono'}</span></div>
    </div>),
  ];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative' }}>
      <RootHeader title="Spending" right={<><button onClick={() => nav.push('activity')} style={{ border: 'none', background: 'var(--input)', borderRadius: 18, padding: '8px 14px', fontSize: 13.5, color: 'var(--ink)', cursor: 'pointer', fontFamily: 'inherit' }}>{monthName()} ▾</button><ThemeBtn /></>} />
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', paddingBottom: 70 }}>
        <Carousel items={cards} width={268} />
        <div style={{ padding: '0 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {([['Transfer', 'arrowR', () => nav.push('transfer'), true], ['Pay Bills', 'receipt', () => nav.push('bills')], ['Airtime & Data', 'phone', () => nav.push('bills', { cat: 'airtime' })], ['Request', 'arrowL', () => nav.push('wallet', { request: true })]] as [string, string, () => void, boolean?][]).map(([label, icon, fn, dark]) => (
              <div key={label} className="press" onClick={fn} style={{ background: dark ? '#1C1917' : 'var(--card)', color: dark ? '#fff' : 'var(--ink)', borderRadius: 16, padding: '14px 4px 12px', textAlign: 'center', boxShadow: dark ? 'none' : 'inset 0 0 0 1px var(--border)' }}>
                <div style={{ width: 34, height: 34, borderRadius: 17, background: dark ? '#3A3835' : 'var(--input)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n={icon} s={16} c={dark ? '#fff' : 'var(--ink)'} /></div>
                <div style={{ fontSize: 12.5, fontWeight: 500, marginTop: 8, lineHeight: 1.2 }}>{label}</div>
              </div>
            ))}
          </div>

          <Card style={{ marginTop: 16 }}>
            <div className="label" style={{ marginBottom: 6 }}>Where your money sits</div>
            {accounts.map((a, i) => (
              <div key={a.id} className="press" onClick={() => (a.id === 'wallet' ? nav.push('wallet') : nav.push('bank', { id: a.id }))} style={{ padding: '9px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: ACC_COLORS[i % ACC_COLORS.length] }} /><span style={{ flex: 1 }}>{a.name}</span><span className="mono">{m(a.balance)}</span></div>
                <div style={{ marginTop: 7 }}><Progress pct={(a.balance / Math.max(1, totalAll)) * 100} color={ACC_COLORS[i % ACC_COLORS.length]} h={3} /></div>
              </div>
            ))}
          </Card>

          <Label>Total across all accounts</Label>
          <div className="mono" style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em' }}>{m(totalAll)}</div>
          <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 6 }}>↗ {fmt(st.spent)} spent this month across all accounts · <span onClick={() => nav.push('safe')} style={{ color: 'var(--amber)', cursor: 'pointer' }}>{fmt(sts.value, { short: true })} safe to spend</span></div>

          <Card onClick={() => nav.push('moneyGraph')} style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="label">This month's flow</div><Icon n="chev" s={15} c="var(--ink3)" /></div>
            <div style={{ margin: '12px 0 4px' }}><Segs h={7} parts={[[st.spent, 'var(--ink)'], [st.saved, 'var(--blue)'], [st.invested, 'var(--indigo)'], [st.inflow, 'var(--teal)']]} /></div>
            <Legend items={[[`In ${fmt(st.inflow, { short: true })}`, 'var(--teal)'], [`Spent ${fmt(st.spent, { short: true })}`, 'var(--ink)'], [`Saved ${fmt(st.saved, { short: true })}`, 'var(--blue)'], [`Invested ${fmt(st.invested, { short: true })}`, 'var(--indigo)']]} />
          </Card>

          <Card onClick={() => nav.push('heatmap')} style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="label">Spending heatmap</div><Icon n="chev" s={15} c="var(--ink3)" /></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4, marginTop: 12 }}>
              {st.byDay.map((v, i) => <div key={i} style={{ aspectRatio: '1', borderRadius: 4, background: i + 1 > now.getDate() ? 'var(--input)' : `rgba(184,134,11,${0.1 + (v / max) * 0.85})` }} />)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink3)', marginTop: 10 }}><span>{new Date(now.getFullYear(), now.getMonth(), heavy).toLocaleDateString('en-GB', { weekday: 'short' })} {heavy} was your heaviest day</span><span>Less ▪▪▪▪ More</span></div>
          </Card>

          <div style={{ marginTop: 12 }}>
            <NahlCard actions={<><PillBtn onClick={() => nav.push('subs')}>Review subscriptions</PillBtn><PillBtn variant="outline" onClick={() => nav.go('nahl')}>Ask Nahl</PillBtn></>}>
              {st.over[0] ? <>You're <span style={{ color: 'var(--red)' }}>{fmt(st.over[0].spent - st.over[0].limit, { short: true })} over on {st.over[0].cat.toLowerCase()}</span> but under everywhere else. Net, you're in good shape. </> : 'Every rail is on track. '}
              {subs.unusedMonthly > 0 && <>Biggest opportunity: <b style={{ fontWeight: 500 }}>{fmt(subs.unusedMonthly)}/mo in unused subscriptions.</b></>}
            </NahlCard>
          </div>

          <Label right={<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ display: 'flex', background: 'var(--input)', borderRadius: 10, padding: 2 }}>{(['list', 'grid'] as const).map((v) => <button key={v} onClick={() => setView(v)} style={{ border: 'none', borderRadius: 8, padding: '3px 7px', background: view === v ? 'var(--card)' : 'transparent', cursor: 'pointer' }}><Icon n={v === 'list' ? 'list' : 'grid'} s={13} c="var(--ink2)" /></button>)}</div><LinkText onClick={() => nav.push('editBudgets')}>Edit</LinkText></div>}>Budgets</Label>
          {view === 'list' ? st.rails.map((r) => {
            const over = r.spent > r.limit;
            const rows = st.rows.filter((t) => t.category === r.cat && t.direction === 'out');
            return (
              <div key={r.cat} style={{ borderBottom: '1px solid var(--border)' }}>
                <div className="press" onClick={() => setOpenCat(openCat === r.cat ? null : r.cat)} style={{ padding: '12px 0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon n={openCat === r.cat ? 'down' : 'chev'} s={13} c="var(--ink3)" /><span style={{ flex: 1, fontSize: 14.5 }}>{r.cat}</span><span className="mono" style={{ fontSize: 13, color: over ? 'var(--red)' : 'var(--ink2)' }}>{fmt(r.spent)} / {fmt(r.limit)}</span></div>
                  <div style={{ marginTop: 8 }}><Progress pct={(r.spent / r.limit) * 100} color={over ? 'var(--red)' : 'var(--ink)'} h={3} /></div>
                </div>
                {openCat === r.cat && <div style={{ paddingBottom: 8 }}>{rows.slice(0, 4).map((t) => <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--ink2)', padding: '4px 0 4px 20px' }}><span>{t.narration} · {dayLabel(t.date)}</span><span className="mono">{fmt(t.amount)}</span></div>)}<div style={{ paddingLeft: 20, marginTop: 4 }}><LinkText onClick={() => nav.push('budget', { cat: r.cat })}>See all {rows.length} ›</LinkText></div></div>}
              </div>
            );
          }) : <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>{st.rails.map((r) => { const [ic, tone] = CAT_ICON[r.cat] ?? ['bag', 'grey']; const over = r.spent > r.limit; return (
            <Card key={r.cat} pad={14} onClick={() => nav.push('budget', { cat: r.cat })}><Tile n={ic} tone={over ? 'red' : tone} size={30} icon={14} radius={9} /><div style={{ fontSize: 14, fontWeight: 500, marginTop: 10 }}>{r.cat}</div><div className="mono" style={{ fontSize: 12, color: over ? 'var(--red)' : 'var(--ink3)', margin: '4px 0 8px' }}>{fmt(r.spent, { short: true })} / {fmt(r.limit, { short: true })}</div><Progress pct={(r.spent / r.limit) * 100} color={over ? 'var(--red)' : 'var(--ink)'} h={3} /></Card>); })}</div>}

          <Label>Explore</Label>
          <Hscroll>
            <MiniCard icon="grid" tone="amber" title="Spending heatmap" onClick={() => nav.push('heatmap')} />
            <MiniCard icon="list" tone="grey" title="All transactions" onClick={() => nav.push('activity')} />
            <MiniCard icon="data" tone="teal" title="Money flow" onClick={() => nav.push('moneyGraph')} />
            <MiniCard icon="repeat" tone="purple" title="Recurring" onClick={() => nav.push('subs')} />
            <MiniCard icon="shield" tone="blue" title="Safe to spend" onClick={() => nav.push('safe')} />
            <MiniCard icon="bank" tone="coral" title="Linked banks" onClick={() => nav.push('accounts')} />
          </Hscroll>

          <Label right={<LinkText onClick={() => nav.push('activity')}>All ›</LinkText>}>Recent</Label>
          {recent.map((t, i) => (
            <div key={t.id} className="press" onClick={() => nav.push('txn', { id: t.id })} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < recent.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--input)', display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: 500 }}>{t.narration[0]}</div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14.5, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.narration}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 3 }}><span style={{ background: 'var(--input)', borderRadius: 6, padding: '1px 6px', marginRight: 6 }}>{t.category}</span>{new Date(t.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div></div>
              <div className="mono" style={{ fontSize: 14 }}>−{m(t.amount)}</div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => nav.push('transfer')} className="press" style={{ position: 'absolute', right: 18, bottom: 128, zIndex: 5, border: 'none', borderRadius: 28, background: '#1C1917', color: '#fff', padding: '14px 20px', fontSize: 15, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 8px 20px rgba(0,0,0,.25)', cursor: 'pointer' }}><Icon n="send" s={17} c="#fff" />Send / Pay</button>
      {subs.unusedMonthly > 0 && <Nudge text={`${fmt(subs.unusedMonthly)}/mo is sitting in subscriptions you haven't opened in weeks.`} action="Review" onAction={() => nav.push('subs')} />}
      <AskBar placeholder="Ask me about your spending" />
    </div>
  );
}

// ---------------------------------------------------------------- Recurring
export function Recurring() {
  const s = useApp();
  const nav = useNav();
  const x = subsSummary(s);
  const [ok, set] = useDone('cancel-flagged');
  const today = new Date().getDate();
  const upcoming = [...x.live.map((u) => ({ n: u.name, a: u.amount, d: u.day })), ...s.commitments.map((c) => ({ n: c.name, a: c.amount, d: c.day }))]
    .map((u) => ({ ...u, in: ((u.d - today + 31) % 31) || 31 })).sort((a, b) => a.in - b.in).slice(0, 8);
  const dup = s.subs.find((u) => u.name === 'Apple Music' && !u.cancelled);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <NavHeader title="Recurring" onBack={nav.back} />
      <Scroll>
        <div className="label" style={{ marginBottom: 10 }}>Next 30 days</div>
        <Hscroll>{upcoming.map((u) => (
          <div key={u.n} style={{ flex: 'none', width: 118, background: 'var(--card)', borderRadius: 14, padding: 12, boxShadow: 'inset 0 0 0 1px var(--border)' }}>
            <div style={{ fontSize: 11.5, color: 'var(--amber)' }}>in {u.in} day{u.in === 1 ? '' : 's'}</div>
            <div style={{ fontSize: 14.5, fontWeight: 500, marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.n}</div>
            <div className="mono" style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 2 }}>{fmt(u.a)}</div>
          </div>))}</Hscroll>
        {x.unused.length > 0 && <div style={{ marginTop: 14 }}><NahlCard actions={<PillBtn done={ok} onClick={() => { store.set((d) => d.subs.forEach((u) => { if (u.lastOpenedDays >= 30) u.cancelled = true; })); set(`Cancelled. ${fmt(x.unusedMonthly * 12)} a year back.`); }}>Cancel the {x.unused.length === 2 ? 'two' : x.unused.length} flagged</PillBtn>}>
          {fmt(x.unusedMonthly)}/mo on subscriptions unused 3+ weeks, that's {fmt(x.unusedMonthly * 12)}/yr. Cancel the {x.unused.length === 2 ? 'two' : ''} I've flagged?
        </NahlCard></div>}
        <Label>Active subscriptions</Label>
        {x.live.length ? x.live.map((u, i) => {
          const flagged = u.lastOpenedDays >= 30, isDup = u.name === 'Apple Music' && dup;
          return <LRow key={u.id} last={i === x.live.length - 1} left={<div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontWeight: 500 }}>{u.name[0]}</div>}
            title={<>{u.name} {(flagged || isDup) && <span style={{ color: 'var(--amber)' }}>●</span>}</>}
            sub={isDup ? <span style={{ color: 'var(--amber)' }}>Possible duplicate of Spotify</span> : flagged ? <span style={{ color: 'var(--amber)' }}>0 opens in {u.lastOpenedDays} days</span> : u.lastOpenedDays === 0 ? 'Used today' : `Used ${u.lastOpenedDays} days ago`}
            right={`${fmt(u.amount)}/mo`} rightSub={<span className="press" onClick={() => { if (u.amount > 1_000_000) { nav.push('bills', { cat: 'tv' }); return; } store.set((d) => { const z = d.subs.find((y) => y.id === u.id); if (z) z.cancelled = true; }); toast(`${u.name} cancelled`); }} style={{ color: u.amount > 1_000_000 ? 'var(--amber)' : 'var(--red)', fontWeight: 500, cursor: 'pointer' }}>{u.amount > 1_000_000 ? 'Manage' : 'Cancel'}</span>} />;
        }) : <Empty icon="repeat" title="Nothing recurring" body="Link the bank you pay subscriptions from." />}
        {s.subs.some((u) => u.cancelled) && <><Label>Cancelled</Label>{s.subs.filter((u) => u.cancelled).map((u) => <LRow key={u.id} title={<span style={{ color: 'var(--ink3)' }}>{u.name}</span>} sub={`Saving ${fmt(u.amount * 12)} a year`} right={<span onClick={() => store.set((d) => { const z = d.subs.find((y) => y.id === u.id); if (z) z.cancelled = false; })} style={{ color: 'var(--ink2)', fontFamily: 'var(--sans)', fontSize: 12.5, cursor: 'pointer' }}>Undo</span>} />)}</>}
      </Scroll>
      <AskBar placeholder="Ask me about your spending" />
    </div>
  );
}

// ---------------------------------------------------------------- Spending heatmap
export function Heatmap() {
  const s = useApp();
  const nav = useNav();
  const st = monthStats(s);
  const [mode, setMode] = useState<'Amount' | 'Category' | 'Pace'>('Amount');
  const [sel, setSel] = useState<number | null>(null);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const max = Math.max(...st.byDay, 1);
  const active = st.byDay.filter(Boolean).length;
  const avg = st.spent / Math.max(1, now.getDate());
  const topCat = (d: number) => { const r = st.rows.filter((t) => new Date(t.date).getDate() === d && t.direction === 'out' && !t.internal); const by: Record<string, number> = {}; r.forEach((t) => { by[t.category] = (by[t.category] ?? 0) + t.amount; }); return Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0]; };
  const catColor: Record<string, string> = { 'Food delivery': '#D4537E', Transport: '#185FA5', Data: '#0D7A5F', Utilities: '#B8860B', Entertainment: '#3C3489' };
  const outliers = st.byDay.map((v, i) => [v, i + 1] as const).filter(([v]) => v > avg * 1.8).sort((a, b) => b[0] - a[0]).slice(0, 3);
  const dayRows = sel ? st.rows.filter((t) => new Date(t.date).getDate() === sel && t.direction === 'out' && !t.internal) : [];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <NavHeader title="Spending heatmap" onBack={nav.back} right={<span style={{ fontSize: 13, color: 'var(--ink2)' }}>{monthName()}</span>} />
      <Scroll>
        <Card style={{ display: 'flex', padding: 14 }}>
          {[[fmt(st.spent), 'Spent'], [fmt(Math.round(avg)), 'Per day'], [String(active), 'Active days']].map(([v, l], i) => <div key={l} style={{ flex: 1, textAlign: 'center', borderLeft: i ? '1px solid var(--border)' : 'none' }}><div className="mono" style={{ fontSize: 17, fontWeight: 500 }}>{v}</div><div className="label" style={{ fontSize: 10, marginTop: 4 }}>{l}</div></div>)}
        </Card>
        <div style={{ margin: '14px 0 8px' }}><Seg options={['Amount', 'Category', 'Pace'] as const as any} value={mode} onChange={setMode as any} /></div>
        <div style={{ fontSize: 12.5, color: 'var(--ink2)', marginBottom: 10 }}>{mode === 'Amount' ? 'Each day shaded by how much you spent.' : mode === 'Category' ? 'Each day coloured by where most of it went.' : 'Green days stayed under your daily pace; red ones went over.'}</div>
        <Card pad={12}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} style={{ fontSize: 11, color: 'var(--ink3)', textAlign: 'center' }}>{d}</div>)}
            {Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
            {st.byDay.map((v, i) => {
              const d = i + 1, future = d > now.getDate(), a = v / max;
              const bg = future ? 'transparent' : !v ? 'var(--input)' : mode === 'Amount' ? `rgba(184,134,11,${0.15 + a * 0.85})` : mode === 'Category' ? catColor[topCat(d) ?? ''] ?? 'var(--ink3)' : v > avg ? 'rgba(163,45,45,.75)' : 'rgba(13,122,95,.55)';
              const light = !future && v && (mode !== 'Amount' || a > 0.55);
              return <div key={d} className="press" onClick={() => !future && setSel(d)} style={{ aspectRatio: '0.9', borderRadius: 8, background: bg, boxShadow: sel === d ? 'inset 0 0 0 2px var(--ink)' : future ? 'inset 0 0 0 1px var(--border)' : 'none', padding: '4px 5px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', color: light ? '#fff' : 'var(--ink2)' }}>
                <span style={{ fontSize: 10.5 }}>{d}</span>{v > 0 && <span className="mono" style={{ fontSize: 9, textAlign: 'right' }}>{Math.round(v / 100_000)}k</span>}</div>;
            })}
          </div>
          {mode === 'Category' ? <Legend items={Object.entries(catColor)} /> : <div style={{ display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center', fontSize: 11.5, color: 'var(--ink3)', marginTop: 12 }}>Less {[0.2, 0.45, 0.7, 0.95].map((x) => <span key={x} style={{ width: 12, height: 12, borderRadius: 3, background: `rgba(184,134,11,${x})` }} />)} More</div>}
        </Card>
        {sel ? <><Label>{sel} {monthName()} · {fmt(st.byDay[sel - 1])}</Label>{dayRows.length ? dayRows.map((t, i) => <LRow key={t.id} icon={(CAT_ICON[t.category] ?? ['bag'])[0]} tone={(CAT_ICON[t.category] ?? ['', 'grey'])[1]} title={t.narration} sub={t.category} right={fmt(t.amount)} last={i === dayRows.length - 1} onClick={() => nav.push('txn', { id: t.id })} />) : <div style={{ fontSize: 14, color: 'var(--ink2)' }}>A no-spend day. Nice.</div>}</>
          : <><Label>What stands out</Label>{outliers.map(([v, d]) => <LRow key={d} icon="flame" tone="amber" title={`${new Date(now.getFullYear(), now.getMonth(), d).toLocaleDateString('en-GB', { weekday: 'short' })} ${d} · ${topCat(d) ?? 'Mixed'}`} sub={`${(v / avg).toFixed(1)}× your daily average`} right={fmt(v)} onClick={() => setSel(d)} />)}
            <LRow icon="leaf" tone="teal" title={`${now.getDate() - active} no-spend days`} sub="Each one adds to your momentum" last /></>}
      </Scroll>
      <AskBar placeholder="Ask me about your spending" />
    </div>
  );
}

// ---------------------------------------------------------------- Edit budgets
export function EditBudgets() {
  const s = useApp();
  const nav = useNav();
  const st = monthStats(s);
  const [lim, setLim] = useState<Record<string, number>>(() => Object.fromEntries(st.rails.map((r) => [r.cat, r.limit])));
  const total = Object.values(lim).reduce((a, b) => a + b, 0);
  const over = st.rails.filter((r) => r.spent > lim[r.cat]).length;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <NavHeader title="Edit budgets" onBack={nav.back} right={<span onClick={() => setLim(Object.fromEntries(BUDGET_RAILS.map((r) => [r.cat, r.limit])))} style={{ fontSize: 13.5, color: 'var(--ink3)', cursor: 'pointer' }}>Reset</span>} />
      <Scroll>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div className="label">Total budgeted</div><div className="mono" style={{ fontSize: 26, fontWeight: 500, marginTop: 6 }}>{fmt(total)}</div></div><div style={{ textAlign: 'right' }}><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Remaining</div><div className="mono" style={{ fontSize: 16, color: total - st.spent >= 0 ? 'var(--teal)' : 'var(--red)', marginTop: 6 }}>{fmt(total - st.spent)}</div></div></div>
          <div style={{ margin: '12px 0 8px' }}><Progress pct={(st.spent / total) * 100} color="var(--ink)" h={4} /></div>
          <div style={{ fontSize: 12.5, color: 'var(--ink2)' }}><span style={{ color: 'var(--red)' }}>●</span> {over} categor{over === 1 ? 'y' : 'ies'} over budget · {fmt(st.spent)} spent</div>
        </Card>
        <Label>Category limits</Label>
        {st.rails.map((r) => {
          const [ic, tone] = CAT_ICON[r.cat] ?? ['bag', 'grey']; const l = lim[r.cat]; const o = r.spent > l;
          return (
            <Card key={r.cat} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tile n={ic} tone={o ? 'red' : tone} size={34} icon={15} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{r.cat}</div><div style={{ fontSize: 12, color: o ? 'var(--red)' : 'var(--ink3)' }}>{fmt(r.spent)} spent · {o ? `${fmt(r.spent - l)} over` : `${fmt(l - r.spent)} left`}</div></div><LinkText onClick={() => nav.push('budget', { cat: r.cat })}>Details ›</LinkText></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '14px 0 10px' }}>
                <IconBtn icon="minus" onClick={() => setLim((x) => ({ ...x, [r.cat]: Math.max(1_000_00, x[r.cat] - 1_000_00) }))} />
                <div style={{ flex: 1, textAlign: 'center' }}><div className="label" style={{ fontSize: 10 }}>Monthly limit</div><div className="mono" style={{ fontSize: 22, fontWeight: 500 }}>{fmt(l)}</div></div>
                <IconBtn icon="plus" onClick={() => setLim((x) => ({ ...x, [r.cat]: x[r.cat] + 1_000_00 }))} />
              </div>
              <Progress pct={(r.spent / l) * 100} color={o ? 'var(--red)' : 'var(--ink)'} h={3} />
            </Card>
          );
        })}
      </Scroll>
      <Footer><Btn onClick={() => { store.set((d) => { d.budgets = lim; }); toast('Budgets saved'); nav.back(); }}>Done</Btn></Footer>
    </div>
  );
}

export function BudgetDetail({ cat }: { cat: string }) {
  const s = useApp();
  const nav = useNav();
  const st = monthStats(s);
  const r = st.rails.find((x) => x.cat === cat) ?? st.rails[0];
  const rows = st.rows.filter((t) => t.category === r.cat && t.direction === 'out');
  const merchants = Object.entries(rows.reduce((a, t) => { a[t.narration] = (a[t.narration] ?? 0) + t.amount; return a; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
  const over = r.spent > r.limit;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <NavHeader title={r.cat} sub={monthName()} onBack={nav.back} />
      <Scroll>
        <div className="mono" style={{ fontSize: 32, fontWeight: 500 }}>{fmt(r.spent)}<span style={{ fontSize: 15, color: 'var(--ink3)' }}> / {fmt(r.limit)}</span></div>
        <div style={{ margin: '10px 0' }}><Progress pct={(r.spent / r.limit) * 100} color={over ? 'var(--red)' : 'var(--ink)'} h={5} /></div>
        <div style={{ fontSize: 13.5, color: over ? 'var(--red)' : 'var(--teal)' }}>{over ? `${fmt(r.spent - r.limit)} over with ${st.daysLeft} days left` : `${fmt(r.limit - r.spent)} left · ${fmt(Math.round((r.limit - r.spent) / Math.max(1, st.daysLeft)))}/day`}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><Stat value={rows.length} label="transactions" /><Stat value={fmt(Math.round(r.spent / Math.max(1, rows.length)), { short: true })} label="average" /><Stat value={merchants[0]?.[0].split(' ')[0] ?? '—'} label="top merchant" /></div>
        <Label>Where it went</Label>
        <ListCard>{merchants.map(([n, v], i) => <LRow key={n} title={n} right={fmt(v)} rightSub={`${Math.round((v / r.spent) * 100)}%`} last={i === merchants.length - 1} />)}</ListCard>
        <div style={{ marginTop: 14 }}><NahlCard>{over ? `Most of the overspend is ${merchants[0]?.[0]}. Cooking twice more a week would bring this back under.` : `On pace. Keep it under ${fmt(Math.round((r.limit - r.spent) / Math.max(1, st.daysLeft)))} a day and you'll finish inside the budget.`}</NahlCard></div>
        <div style={{ marginTop: 14 }}><Btn variant="light" onClick={() => nav.push('editBudgets')}>Change the limit</Btn></div>
      </Scroll>
    </div>
  );
}

/** All accounts: the wallet plus every linked bank. */
export function Accounts() {
  const s = useApp();
  const nav = useNav();
  const p = positions(s);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <NavHeader title="All accounts" onBack={nav.back} right={<IconBtn icon="plus" onClick={() => nav.push('linkBank')} />} />
      <Scroll>
        <div className="label">Total</div>
        <div className="mono" style={{ fontSize: 32, fontWeight: 500, margin: '6px 0 18px' }}>{fmt(p.wallet + p.external)}</div>
        <ListCard>
          {s.wallet ? <LRow icon="wallet" tone="amber" title="Savvy Bee Wallet" sub={`Transactable · ${s.wallet.accountNumber}`} right={fmt(p.wallet)} chevron onClick={() => nav.push('wallet')} /> : <LRow icon="wallet" tone="amber" title="Open your Savvy Bee Wallet" sub="Free, instant, NDIC-insured" chevron onClick={() => nav.push('openWallet')} />}
          {s.accounts.map((a, i) => <LRow key={a.id} icon="bank" tone="teal" title={a.name} sub={`View only · ••${a.accountNumber.slice(-4)}${a.status === 'reauth' ? ' · reconnect' : ''}`} right={fmt(a.balance)} chevron last={i === s.accounts.length - 1} onClick={() => nav.push('bank', { id: a.id })} />)}
        </ListCard>
        <div style={{ marginTop: 16 }}><Btn variant="light" icon="plus" onClick={() => nav.push('linkBank')}>Link another bank</Btn></div>
      </Scroll>
    </div>
  );
}

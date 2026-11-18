import { useMemo, useState } from 'react';
import { store, useApp } from '../store';
import { monthStats, safeToSpend, subsSummary, feed, fmt, monthName, dayLabel, ordinal, tierOf, limitLeft } from '../engine';
import { TIERS } from '../config';
import { Icon } from '../ui/icons';
import { Card, Header, Row, Scroll, Tile, Btn, Pill, Section, Empty, BankBadge, toast } from '../ui/kit';
import { useNav } from '../nav';
import { useMoney, AskBar } from './shared';
import { Carousel } from './home';
import { MonoWidget } from './mono';
import { mono } from '../rails/mock';
import { syncBank, unlinkBank } from '../services';
import type { Txn } from '../model';

const CAT_ICON: Record<string, [string, string]> = {
  Food: ['flame', 'coral'], Transport: ['arrowR', 'blue'], Shopping: ['card', 'purple'], 'Data & airtime': ['phone', 'teal'], Entertainment: ['nahl', 'amber'],
  Bills: ['receipt', 'grey'], Subscriptions: ['repeat', 'purple'], Income: ['arrowDown', 'teal'], Transfers: ['arrowR', 'grey'], Savings: ['arrowUp', 'teal'], Investing: ['invest', 'blue'], Hive: ['hive', 'purple'],
};

export function Spend() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const st = monthStats(s);
  const sts = safeToSpend(s);
  const subs = subsSummary(s);
  const over = st.over[0];

  const cards = [
    s.wallet ? (
      <div onClick={() => nav.push('wallet')} style={{ background: '#1C1917', color: '#fff', borderRadius: 18, padding: '18px 20px', height: 168, position: 'relative', overflow: 'hidden', boxShadow: 'inset 0 0 0 2px #B8893A' }}>
        <svg width="150" height="150" viewBox="0 0 24 24" style={{ position: 'absolute', right: -20, top: 6, opacity: .35 }}><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" stroke="#6B6860" strokeWidth=".6" fill="none" /></svg>
        <div style={{ position: 'absolute', right: 20, top: 18, width: 34, height: 24, borderRadius: 6, background: '#E3A54A' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: '#EF9F27' }} />Savvy Bee</div>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '.1em', color: '#9C9A95', marginTop: 18 }}>WALLET · SPENDABLE</div>
        <div className="mono" style={{ fontSize: 29, fontWeight: 500, marginTop: 4 }}>{m(sts.wallet)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
          <span className="mono" style={{ fontSize: 13, color: '#B5B0A6' }}>••{s.wallet.accountNumber.slice(-4)}</span>
          <span style={{ fontSize: 12.5, color: '#EF9F27' }}>Transactable</span>
        </div>
      </div>
    ) : (
      <div onClick={() => nav.push('kyc')} style={{ background: 'var(--card)', borderRadius: 18, padding: '18px 20px', height: 168, border: '1.5px dashed var(--border)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: '#EF9F27' }} />Savvy Bee</div>
        <div style={{ fontSize: 18, fontWeight: 500, marginTop: 'auto' }}>Get your account number</div>
        <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 4 }}>Verify BVN or NIN to open your wallet</div>
      </div>
    ),
    ...s.accounts.map((a) => (
      <div onClick={() => nav.push('bank', { id: a.id })} style={{ background: 'var(--card)', borderRadius: 18, padding: '18px 20px', height: 168, boxShadow: 'inset 0 0 0 1px var(--border)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: a.status === 'reauth' ? 'var(--red)' : '#E07B39' }} />{a.name}</div>
        <div className="mono" style={{ fontSize: 11, letterSpacing: '.1em', color: 'var(--ink3)', marginTop: 18 }}>VIEW ONLY</div>
        <div className="mono" style={{ fontSize: 29, fontWeight: 500, marginTop: 4 }}>{m(a.balance)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 12.5, color: 'var(--ink3)' }}><span className="mono">••{a.accountNumber.slice(-4)}</span><span>{a.status === 'reauth' ? 'Reconnect' : 'via Mono'}</span></div>
      </div>
    )),
    <div onClick={() => nav.push('linkBank')} style={{ borderRadius: 18, height: 168, border: '1.5px dashed var(--border)', display: 'grid', placeItems: 'center', color: 'var(--ink2)' }}><div style={{ textAlign: 'center' }}><Icon n="plus" s={22} /><div style={{ fontSize: 14, marginTop: 6 }}>Link a bank</div></div></div>,
  ];

  const actions: [string, string, () => void, boolean?][] = [
    ['Transfer', 'arrowR', () => nav.push('transfer'), true],
    ['Pay Bills', 'receipt', () => nav.push('bills')],
    ['Airtime & Data', 'phone', () => nav.push('bills', { cat: 'airtime' })],
    ['Request', 'arrowL', () => nav.push('wallet', { request: true })],
  ];
  const flow: [string, number, string][] = [['In', st.inflow, 'var(--saved)'], ['Spent', st.spent, 'var(--ink)'], ['Saved', st.saved, 'var(--blue)'], ['Invested', st.invested, 'var(--indigo)']];
  const flowTotal = flow.reduce((a, f) => a + f[1], 0) || 1;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 22px 0', flex: 'none' }}>
        <div style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>Spending</div>
        <Pill>{monthName()}</Pill>
      </div>
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ marginLeft: -14 }}><Carousel items={cards} width={276} /></div>
        <div style={{ padding: '0 20px 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            {actions.map(([label, icon, fn, dark]) => (
              <div key={label} className="press" onClick={fn} style={{ background: dark ? '#1C1917' : 'var(--card)', color: dark ? '#fff' : 'var(--ink)', borderRadius: 16, padding: '16px 4px 14px', textAlign: 'center', boxShadow: dark ? 'none' : 'inset 0 0 0 1px var(--border)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 18, background: dark ? '#3A3835' : 'var(--input)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n={icon} s={17} c={dark ? '#fff' : 'var(--ink)'} /></div>
                <div style={{ fontSize: 13, fontWeight: 500, marginTop: 10, lineHeight: 1.25 }}>{label}</div>
              </div>
            ))}
          </div>

          <div className="label" style={{ marginTop: 26 }}>Spent this month</div>
          <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', margin: '6px 0 8px' }}>{m(st.spent)}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: st.under >= 0 ? 'var(--teal)' : 'var(--red)' }}>
            <Icon n={st.under >= 0 ? 'arrowUp' : 'arrowDown'} s={15} />{fmt(Math.abs(st.under))} {st.under >= 0 ? 'under' : 'over'} budget with {st.daysLeft} days left
          </div>

          <Card onClick={() => nav.push('transactions')} style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div className="label">This month's flow</div><Icon n="chev" s={16} c="var(--ink3)" /></div>
            <div style={{ display: 'flex', gap: 3, height: 9, margin: '14px 0 12px' }}>{flow.filter((f) => f[1]).map(([l, v, c]) => <div key={l} style={{ flex: v / flowTotal, background: c, borderRadius: 3 }} />)}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px' }}>
              {flow.map(([l, v, c]) => <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} /><span style={{ color: 'var(--ink2)' }}>{l}</span><span className="mono">{s.hide ? '••' : fmt(v, { short: true })}</span></div>)}
            </div>
          </Card>

          {(over || subs.unusedMonthly > 0) && (
            <div className="press" onClick={() => nav.go('nahl', )} style={{ marginTop: 14, background: 'var(--card)', borderRadius: 16, padding: 18, boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}><Tile n="robot" tone="coral" size={30} icon={15} radius={15} /><div style={{ fontSize: 16, fontWeight: 500 }}>Nahl</div></div>
              <div style={{ fontSize: 15.5, lineHeight: 1.55 }}>
                {over ? <>You're <span style={{ color: 'var(--red)' }}>{fmt(over.spent - over.limit, { short: true })} over on {over.cat.toLowerCase()}</span> but under everywhere else{st.under >= 0 ? ', net, you\'re in good shape.' : '.'} </> : <>Every budget rail is on track. </>}
                {subs.unusedMonthly > 0 && <>Biggest opportunity: <b style={{ fontWeight: 500 }}>{fmt(subs.unusedMonthly)}/mo in unused subscriptions.</b></>}
              </div>
            </div>
          )}

          <Section right={<span onClick={() => nav.push('safe')} className="press" style={{ fontSize: 13, color: 'var(--ink2)' }}>How it works</span>}>Safe to spend</Section>
          <Card onClick={() => nav.push('safe')}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <div className="mono" style={{ fontSize: 28, fontWeight: 500 }}>{m(sts.value)}</div>
              <div style={{ fontSize: 13, color: 'var(--ink3)' }}>until payday on the {ordinal(s.payday)}</div>
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 8, lineHeight: 1.5 }}>Wallet {fmt(sts.wallet, { short: true })} − {sts.due.length} bills {fmt(sts.bills, { short: true })} − floor {fmt(sts.floor, { short: true })}</div>
          </Card>

          <Section>Tools</Section>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            {([['Budgets', 'target', 'budgets', `${st.rails.length} rails`], ['Heatmap', 'calendar', 'heatmap', `${st.byDay.filter(Boolean).length} days`], ['Subscriptions', 'repeat', 'subs', `${fmt(subs.monthly, { short: true })}/mo`]] as const).map(([t, i, r, sub]) => (
              <Card key={t} onClick={() => nav.push(r)} pad={14}><Icon n={i} s={20} c="var(--ink2)" /><div style={{ fontSize: 14, fontWeight: 500, marginTop: 12 }}>{t}</div><div className="mono" style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 3 }}>{sub}</div></Card>
            ))}
          </div>

          <Section right={<span onClick={() => nav.push('transactions')} className="press" style={{ fontSize: 13, color: 'var(--ink2)' }}>See all</span>}>Recent</Section>
          <TxnList rows={feed(s).slice(0, 6)} />
          {s.bills.length > 0 && <>
            <Section>Bill payments</Section>
            {s.bills.slice(0, 3).map((b, i, a) => <Row key={b.id} last={i === a.length - 1} onClick={() => nav.push('receipt', { id: b.id })} left={<Tile n={b.category === 'electricity' ? 'bolt' : b.category === 'tv' ? 'tv' : b.category === 'internet' ? 'wifi' : 'phone'} tone={b.status === 'delivered' ? 'teal' : b.status === 'pending' ? 'amber' : 'red'} size={38} icon={17} radius={10} />} title={b.biller} sub={`${b.status === 'delivered' ? 'Delivered' : b.status === 'pending' ? 'Processing' : b.status === 'reversed' ? 'Reversed' : 'Failed'} · ${dayLabel(b.date)}`} right={fmt(-b.amount)} />)}
          </>}
        </div>
      </div>
      <AskBar placeholder="Ask me about your spending" />
    </div>
  );
}

export function TxnList({ rows, showSource = true }: { rows: Txn[]; showSource?: boolean }) {
  const s = useApp();
  const m = useMoney();
  const src = (id: string) => (id === 'wallet' ? 'Wallet' : s.accounts.find((a) => a.id === id)?.name ?? 'Bank');
  if (!rows.length) return <Empty icon="receipt" title="Nothing yet" body="Transactions from your wallet and linked banks land here, categorised on arrival." />;
  return <>{rows.map((t, i) => {
    const [ic, tone] = CAT_ICON[t.category] ?? ['receipt', 'grey'];
    return <Row key={t.id} last={i === rows.length - 1} left={<Tile n={ic} tone={tone} size={38} icon={16} radius={10} />} title={t.narration} sub={`${t.category}${showSource ? ` · ${src(t.source)}` : ''} · ${dayLabel(t.date)}`} right={<span style={{ color: t.direction === 'in' ? 'var(--teal)' : 'var(--ink)' }}>{t.direction === 'in' ? '+' : '−'}{m(t.amount).replace('−', '')}</span>} />;
  })}</>;
}

export function Transactions({ search }: { search?: boolean }) {
  const s = useApp();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [f, setF] = useState('All');
  const all = feed(s);
  const srcs = ['All', 'Wallet', ...s.accounts.map((a) => a.name)];
  const rows = all.filter((t) => (f === 'All' || (f === 'Wallet' ? t.source === 'wallet' : s.accounts.find((a) => a.id === t.source)?.name === f)) && (!q || `${t.narration} ${t.category}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Transactions" sub="Every account, one feed" onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input)', borderRadius: 14, padding: '0 14px', height: 46, marginBottom: 12 }}>
          <Icon n="search" s={18} c="var(--ink3)" /><input autoFocus={search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search merchants or categories" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: 'var(--ink)' }} />
        </div>
        <div className="noscroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 8 }}>{srcs.map((x) => <span key={x} onClick={() => setF(x)} className="press" style={{ padding: '7px 13px', borderRadius: 20, fontSize: 13, whiteSpace: 'nowrap', background: f === x ? 'var(--ink)' : 'var(--card)', color: f === x ? 'var(--bg)' : 'var(--ink2)', boxShadow: 'inset 0 0 0 1px var(--border)' }}>{x}</span>)}</div>
        <TxnList rows={rows} />
      </Scroll>
    </div>
  );
}

export function Budgets() {
  const s = useApp();
  const nav = useNav();
  const st = monthStats(s);
  const elapsed = (st.daysInMonth - st.daysLeft) / st.daysInMonth;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Budgets" sub={`${monthName()} · ${st.daysLeft} days left`} onBack={nav.back} />
      <Scroll>
        <Card>
          <div className="label">Total</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}><div className="mono" style={{ fontSize: 28, fontWeight: 500 }}>{fmt(st.spent)}</div><div className="mono" style={{ color: 'var(--ink3)' }}>of {fmt(st.budget)}</div></div>
          <div style={{ fontSize: 14, color: st.under >= 0 ? 'var(--teal)' : 'var(--red)', marginTop: 6 }}>{fmt(Math.abs(st.under))} {st.under >= 0 ? 'left' : 'over'}</div>
        </Card>
        <Section>Five rails, live against the month</Section>
        {st.rails.map((r) => {
          const pct = Math.min(1, r.spent / r.limit), overB = r.spent > r.limit, ahead = !overB && pct > elapsed + 0.1;
          return (
            <div key={r.cat} style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><div style={{ fontSize: 15.5, fontWeight: 500, color: overB ? 'var(--red)' : 'var(--ink)' }}>{r.cat}</div><div className="mono" style={{ fontSize: 13.5 }}><span style={{ color: overB ? 'var(--red)' : 'var(--ink)' }}>{fmt(r.spent)}</span><span style={{ color: 'var(--ink3)' }}> / {fmt(r.limit)}</span></div></div>
              <div style={{ position: 'relative', height: 8, borderRadius: 4, background: 'var(--input)', marginTop: 8 }}>
                <div style={{ width: `${pct * 100}%`, height: '100%', borderRadius: 4, background: overB ? 'var(--red)' : ahead ? 'var(--amber)' : 'var(--ink)' }} />
                <div title="Where you should be today" style={{ position: 'absolute', left: `${elapsed * 100}%`, top: -3, width: 2, height: 14, background: 'var(--ink3)' }} />
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 6 }}>{overB ? `${fmt(r.spent - r.limit)} over` : `${fmt(r.limit - r.spent)} left · ${fmt(Math.round((r.limit - r.spent) / Math.max(1, st.daysLeft)))}/day`}{ahead ? ' · running ahead of the month' : ''}</div>
            </div>
          );
        })}
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', lineHeight: 1.5 }}>The tick on each rail is where you'd be if you spent evenly through the month.</div>
      </Scroll>
    </div>
  );
}

export function Heatmap() {
  const s = useApp();
  const nav = useNav();
  const st = monthStats(s);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const offset = (first + 6) % 7; // Monday first
  const max = Math.max(...st.byDay, 1);
  const [sel, setSel] = useState<number | null>(null);
  const avg = st.spent / Math.max(1, now.getDate());
  const outliers = st.byDay.map((v, i) => [v, i + 1] as const).filter(([v]) => v > avg * 1.8).sort((a, b) => b[0] - a[0]).slice(0, 3);
  const dayRows = sel ? st.rows.filter((t) => new Date(t.date).getDate() === sel && t.direction === 'out' && !t.internal) : [];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Spending heatmap" sub={monthName()} onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i} className="mono" style={{ fontSize: 11, color: 'var(--ink3)', textAlign: 'center' }}>{d}</div>)}
          {Array.from({ length: offset }, (_, i) => <div key={'e' + i} />)}
          {st.byDay.map((v, i) => {
            const future = i + 1 > now.getDate();
            const a = v / max;
            return <div key={i} className="press" onClick={() => !future && setSel(i + 1)} style={{ aspectRatio: '1', borderRadius: 8, background: future ? 'transparent' : v ? `rgba(184,134,11,${0.12 + a * 0.85})` : 'var(--input)', boxShadow: sel === i + 1 ? 'inset 0 0 0 2px var(--ink)' : future ? 'inset 0 0 0 1px var(--border)' : 'none', display: 'grid', placeItems: 'center' }}>
              <span className="mono" style={{ fontSize: 11, color: a > 0.6 ? '#fff' : 'var(--ink2)' }}>{i + 1}</span></div>;
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 10, fontSize: 11.5, color: 'var(--ink3)' }}>less {[0.15, 0.4, 0.65, 0.95].map((a) => <span key={a} style={{ width: 12, height: 12, borderRadius: 3, background: `rgba(184,134,11,${a})` }} />)} more</div>
        {sel ? (
          <><Section>{ordinal(sel)} · {fmt(st.byDay[sel - 1])}</Section><TxnList rows={dayRows} /></>
        ) : (
          <><Section>Outliers name themselves</Section>
            {outliers.length ? outliers.map(([v, d]) => <Row key={d} onClick={() => setSel(d)} title={`${ordinal(d)} ${monthName()}`} sub={`${(v / avg).toFixed(1)}× your daily average`} right={fmt(v)} />) : <div style={{ fontSize: 14, color: 'var(--ink2)' }}>No big days yet. Your average is {fmt(Math.round(avg))} a day.</div>}
            <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 10 }}>Tap any day to see what happened.</div></>
        )}
      </Scroll>
    </div>
  );
}

export function Subscriptions() {
  const s = useApp();
  const nav = useNav();
  const x = subsSummary(s);
  const today = new Date().getDate();
  const next = [...x.live].sort((a, b) => ((a.day - today + 31) % 31) - ((b.day - today + 31) % 31));
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Subscriptions" sub={`${fmt(x.monthly)} a month · ${fmt(x.monthly * 12)} a year`} onBack={nav.back} />
      <Scroll>
        {x.unused.length > 0 && <Card style={{ boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)' }}>
          <div style={{ fontSize: 15.5, lineHeight: 1.5 }}>You haven't opened <b style={{ fontWeight: 500 }}>{x.unused.map((u) => u.name).join(' or ')}</b> in over a month. Cancelling saves <b style={{ fontWeight: 500 }}>{fmt(x.unusedMonthly * 12)} a year</b>.</div>
        </Card>}
        <Section>Renews next</Section>
        {next.length ? next.map((u, i) => {
          const days = (u.day - today + 31) % 31 || 31;
          const stale = u.lastOpenedDays >= 30;
          return <Row key={u.id} last={i === next.length - 1} left={<Tile n="repeat" tone={stale ? 'red' : 'purple'} size={38} icon={16} radius={10} />} title={u.name}
            sub={<>{days === 1 ? 'Tomorrow' : `In ${days} days`} · {u.source} · <span style={{ color: stale ? 'var(--red)' : 'var(--ink3)' }}>{u.lastOpenedDays === 0 ? 'used today' : `opened ${u.lastOpenedDays}d ago`}</span></>}
            right={fmt(u.amount)} rightSub={<span className="press" onClick={() => { store.set((d) => { const z = d.subs.find((y) => y.id === u.id); if (z) z.cancelled = true; }); toast(`${u.name} cancelled. Saves ${fmt(u.amount * 12)} a year.`); }} style={{ color: 'var(--red)' }}>Cancel</span>} />;
        }) : <Empty icon="repeat" title="No subscriptions spotted" body="Link the bank or card you pay them from and they'll show up here." />}
        {s.subs.some((u) => u.cancelled) && <><Section>Cancelled</Section>{s.subs.filter((u) => u.cancelled).map((u) => <Row key={u.id} title={<span style={{ color: 'var(--ink3)' }}>{u.name}</span>} sub={`Saving ${fmt(u.amount * 12)} a year`} right={<span style={{ color: 'var(--ink3)' }}>{fmt(u.amount)}</span>} />)}</>}
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 14, lineHeight: 1.5 }}>Cancelling here stops Savvy Bee tracking it. Live, the merchant cancellation happens in the merchant's app; we remind you and watch for the next charge.</div>
      </Scroll>
    </div>
  );
}

export function SafeExplainer() {
  const s = useApp();
  const nav = useNav();
  const x = safeToSpend(s);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Safe to spend" onBack={nav.back} />
      <Scroll>
        <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em' }}>{fmt(x.value)}</div>
        <div style={{ fontSize: 15, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 10 }}>What you can spend from your wallet before payday on the {ordinal(s.payday)} without missing a bill or going under your Safety Floor. Worked out after your bills, not before them.</div>
        <Card style={{ marginTop: 20 }}>
          <Row title="Wallet balance" right={fmt(x.wallet)} />
          {x.due.map((c) => <Row key={c.id} title={c.name} sub={`Due on the ${ordinal(c.day)}${c.kind === 'goal' ? ' · goal transfer' : ''}`} right={fmt(-c.amount)} />)}
          <Row title="Safety Floor" sub="The line Nahl never lets you cross" right={fmt(-x.floor)} />
          <Row last title={<b style={{ fontWeight: 500 }}>Safe to spend</b>} right={<b style={{ fontWeight: 500 }}>{fmt(x.value)}</b>} />
        </Card>
        <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 14, lineHeight: 1.5 }}>Linked banks are view only, so they don't count here. Move money into your wallet to make it spendable.</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <Btn variant="light" onClick={() => nav.push('floor')}>Change floor</Btn>
          <Btn variant="light" onClick={() => nav.push('fund')}>Add money</Btn>
        </div>
      </Scroll>
    </div>
  );
}

export function LinkBank() {
  const s = useApp();
  const nav = useNav();
  const [sel, setSel] = useState<string | null>(null);
  const linked = s.accounts.map((a) => a.bankCode);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Link a bank" sub="Read-only through Mono" onBack={nav.back} />
      <Scroll>
        <div style={{ fontSize: 14.5, color: 'var(--ink2)', lineHeight: 1.55, marginBottom: 18 }}>Linked banks show up as view only. Nahl reads balances and transactions to plan; nothing can move money out of them.</div>
        {mono.institutions().map((b) => (
          <Row key={b.code} onClick={() => !linked.includes(b.code) && setSel(b.code)} left={<BankBadge name={b.name} />} title={b.name} sub={b.type} right={linked.includes(b.code) ? <span style={{ color: 'var(--teal)', fontSize: 12 }}>Linked</span> : <Icon n="chev" s={16} c="var(--ink3)" />} />
        ))}
      </Scroll>
      <MonoWidget bankCode={sel} open={!!sel} onClose={() => setSel(null)} onLinked={(id) => { toast('Bank linked'); nav.replace('bank', { id }); }} />
    </div>
  );
}

export function BankDetail({ id }: { id: string }) {
  const s = useApp();
  const nav = useNav();
  const a = s.accounts.find((x) => x.id === id);
  const [busy, setBusy] = useState(false);
  const [reauth, setReauth] = useState(false);
  const st = useMemo(() => a ? a.txns.filter((t) => t.direction === 'out' && !t.internal).reduce((x, t) => x + t.amount, 0) : 0, [a]);
  if (!a) return <div style={{ flex: 1 }}><Header onBack={nav.back} /><Empty icon="bank" title="Account unlinked" body="This bank is no longer linked." /></div>;
  const sync = async () => { setBusy(true); try { await syncBank(a.id); toast(`${a.name} synced`); } catch (e: any) { toast(e.message); } setBusy(false); };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title={a.name} sub={`View only · ••${a.accountNumber.slice(-4)}`} onBack={nav.back} right={<button onClick={sync} style={{ border: 'none', background: 'none' }} aria-label="Sync"><Icon n="refresh" s={20} style={{ animation: busy ? 'spin 1s linear infinite' : undefined }} /></button>} />
      <Scroll>
        {a.status === 'reauth' && <Card style={{ boxShadow: 'inset 0 0 0 1px var(--red)', marginBottom: 14 }}>
          <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--red)' }}>Reconnect {a.name}</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 4, lineHeight: 1.5 }}>{a.name} asks you to log in again every so often. Until you do, the balance below may be out of date.</div>
          <div style={{ marginTop: 12 }}><Btn onClick={() => setReauth(true)}>Reconnect</Btn></div>
        </Card>}
        <div className="label">Balance</div>
        <div className="mono" style={{ fontSize: 38, fontWeight: 500, letterSpacing: '-0.03em', margin: '6px 0' }}>{fmt(a.balance)}</div>
        <div style={{ fontSize: 13, color: 'var(--ink3)' }}>Synced {dayLabel(a.lastSynced).toLowerCase()} at {new Date(a.lastSynced).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · spent {fmt(st)} this month</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <Btn variant="primary" icon="arrowDown" onClick={() => nav.push('fund', { from: a.id })} disabled={!s.wallet}>Move to wallet</Btn>
        </div>
        {!s.wallet && <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 8 }}>Open your wallet first (verify BVN or NIN).</div>}
        <Section>Transactions</Section>
        <TxnList rows={[...a.txns].sort((x, y) => y.date.localeCompare(x.date))} showSource={false} />
        <div style={{ marginTop: 24 }}><Btn variant="danger" onClick={async () => { await unlinkBank(a.id); toast(`${a.name} unlinked`); nav.back(); }}>Unlink {a.name}</Btn></div>
      </Scroll>
      <MonoWidget bankCode={reauth ? a.bankCode : null} open={reauth} onClose={() => setReauth(false)} onLinked={() => toast(`${a.name} reconnected`)} />
    </div>
  );
}

export function TierCard() {
  const s = useApp();
  const nav = useNav();
  const t = tierOf(s.user);
  const cap = TIERS[t].maxBalance;
  return (
    <Card onClick={t < 3 ? () => nav.push('kyc') : undefined}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><div className="label">Account level</div><div style={{ fontSize: 17, fontWeight: 500, marginTop: 4 }}>{TIERS[t].name}</div></div>
        {t < 3 && <Pill tone="amber">Upgrade <Icon n="chev" s={12} /></Pill>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
        <div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Send per day</div><div className="mono" style={{ fontSize: 14.5, marginTop: 2 }}>{fmt(TIERS[t].dailyLimit)}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{fmt(limitLeft(s))} left today</div></div>
        <div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Max balance</div><div className="mono" style={{ fontSize: 14.5, marginTop: 2 }}>{cap === null ? 'No cap' : fmt(cap)}</div></div>
      </div>
    </Card>
  );
}


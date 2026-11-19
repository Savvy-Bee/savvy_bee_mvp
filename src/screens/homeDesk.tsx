// Desktop Home: an Origin-style dashboard. Same data and design tokens as the mobile Home, arranged in cards.
import { useState, type ReactNode } from 'react';
import { store, useApp } from '../store';
import { positions, safeToSpend, fmt, monthStats, feed, monthName, ordinal } from '../engine';
import { Icon } from '../ui/icons';
import { Tile } from '../ui/kit';
import { walk, Ring } from '../ui/kit2';
import { useNav } from '../nav';
import { useMoney } from './shared';
import { STEPS, stepDone } from './onboarding';
import { CAT_ICON } from './spend2';
import { setNahlOpen } from '../ui/layout';

const COLORS = { wallet: 'var(--ink)', saved: 'var(--saved)', invested: 'var(--blue)', hive: 'var(--indigo)' };
const BANK_COLORS = ['#E07B39', 'var(--indigo)', 'var(--teal)', 'var(--blue)'];

export const Panel = ({ children, style, pad = 24 }: { children: ReactNode; style?: React.CSSProperties; pad?: number }) => (
  <div style={{ background: 'var(--card)', borderRadius: 20, boxShadow: 'inset 0 0 0 1px var(--border)', padding: pad, ...style }}>{children}</div>
);
export const Cap = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
    <span className="mono" style={{ fontSize: 12, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ink2)' }}>{children}</span>{right}
  </div>
);

/** Smooth area chart used for net worth. Scales to its container width. */
function AreaChart({ data, h = 190 }: { data: number[]; h?: number }) {
  const W = 800, min = Math.min(...data), max = Math.max(...data), r = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * W, 14 + (1 - (v - min) / r) * (h - 28)] as const);
  // Catmull-Rom to cubic Bezier, for a smooth line through every point.
  const f = (v: number) => v.toFixed(1);
  let line = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    line += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" height={h} preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs><linearGradient id="nwfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#B8893A" stopOpacity=".22" /><stop offset="1" stopColor="#B8893A" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${W},${h} L0,${h} Z`} fill="url(#nwfill)" />
      <path d={line} fill="none" stroke="#B8893A" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** Cumulative spend this month (solid to today) against an even budget pace (dashed). */
export function SpendChart({ byDay, budget, today, H = 110 }: { byDay: number[]; budget: number; today: number; H?: number }) {
  const W = 280, n = byDay.length;
  let acc = 0; const cum = byDay.slice(0, today).map((v) => (acc += v));
  const max = Math.max(budget, acc) * 1.05 || 1;
  const x = (i: number) => (i / (n - 1)) * W, y = (v: number) => H - (v / max) * (H - 8);
  const line = cum.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
        <line x1={0} y1={H} x2={W} y2={y(budget)} stroke="var(--ink3)" strokeDasharray="3 4" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        <line x1={0} y1={H} x2={W} y2={H} stroke="var(--border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <path d={line} fill="none" stroke="var(--blue)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, letterSpacing: '.1em', color: 'var(--ink3)', marginTop: 8 }}>{['01', '08', '15', '22', String(n)].map((d) => <span key={d}>{d}</span>)}</div>
    </div>
  );
}

const RANGES = { '1W': [7, 1600, 2400], '1M': [16, 5600, 9000], '3M': [24, 10000, 16000], 'YTD': [30, 27000, 40000], 'ALL': [36, 30000, 46000] } as const;
type Range = keyof typeof RANGES;

export function HomeDesk() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  const sts = safeToSpend(s);
  const st = monthStats(s);
  const [range, setRange] = useState<Range>('1M');
  const [tab, setTab] = useState<'savvy' | 'banks'>('savvy');
  const todo = STEPS.filter((x) => !stepDone(s, x.key));

  // Demo trend ending at today's real total.
  const [n, drift, noise] = RANGES[range];
  const raw = walk(n, 0, drift, noise, n);
  const series = raw.map((v) => p.total / 100 - (raw[raw.length - 1] - v));
  const change = Math.round((series[series.length - 1] - series[0]) * 100);
  const changePct = ((change / Math.max(1, p.total - change)) * 100).toFixed(1);

  const savvyRows: [string, number, string, () => void][] = [
    ['Wallet', p.wallet, COLORS.wallet, () => nav.push('wallet')], ['Saved', p.saved, COLORS.saved, () => nav.go('save')],
    ['Invested', p.invested, COLORS.invested, () => nav.go('invest')], ['Hive', p.hive, COLORS.hive, () => nav.go('hive')],
  ];
  const bankRows: [string, number, string, () => void][] = s.accounts.map((a, i) => [a.name, a.balance, BANK_COLORS[i % 4], () => nav.push('bank', { id: a.id })]);
  const rows = tab === 'savvy' ? savvyRows : bankRows;
  const rowTotal = rows.reduce((a, r) => a + r[1], 0) || 1;
  const out = st.spent + st.saved + st.invested;
  const recent = feed(s).filter((t) => !t.internal).slice(0, 4);
  const today = new Date().getDate();

  return (
    <div className="noscroll" style={{ flex: 1, overflowY: 'auto', paddingBottom: 32 }}>
      <div className="dash">
        {/* ---------------- left column ---------------- */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
          <Panel pad={0}>
            <div style={{ padding: '22px 24px 0' }}>
              <Cap right={<button onClick={() => store.set((d) => { d.hide = !d.hide; })} aria-label="Hide amounts" style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><Icon n={s.hide ? 'eyeOff' : 'eye'} s={18} c="var(--ink3)" /></button>}>Net worth</Cap>
              <div style={{ display: 'flex', alignItems: 'flex-start', marginTop: 22 }}>
                <div style={{ flex: 1 }}>
                  <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em' }}>{m(p.total)}</div>
                  <div className="mono" style={{ fontSize: 12.5, color: change >= 0 ? 'var(--teal)' : 'var(--red)', marginTop: 6 }}>{s.hide ? '••••' : `${change >= 0 ? '+' : ''}${fmt(change)} (${changePct}%)`} <span style={{ color: 'var(--ink3)' }}>· {range === '1W' ? 'past week' : range === '1M' ? 'past month' : range === '3M' ? 'past 3 months' : range === 'YTD' ? 'this year' : 'since you joined'}</span></div>
                </div>
                <button onClick={() => nav.push('fund')} aria-label="Add money" className="press" style={{ width: 40, height: 40, borderRadius: 20, border: 'none', background: 'var(--ink)', color: 'var(--bg)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><Icon n="plus" s={20} c="var(--bg)" /></button>
              </div>
            </div>
            <div style={{ marginTop: 18 }}><AreaChart data={series} /></div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '18px 0 6px' }}>
              {(Object.keys(RANGES) as Range[]).map((r) => (
                <button key={r} onClick={() => setRange(r)} style={{ height: 32, minWidth: 52, borderRadius: 16, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 500, background: range === r ? 'var(--card)' : 'var(--input)', color: range === r ? 'var(--ink)' : 'var(--ink2)', boxShadow: range === r ? 'inset 0 0 0 1.5px var(--ink)' : 'none' }}>{r}</button>
              ))}
            </div>
            <div style={{ display: 'flex', marginTop: 14 }}>
              {([['savvy', 'Savvy Bee', p.savvy], ['banks', 'Linked banks', p.external]] as const).map(([k, label, v]) => (
                <button key={k} onClick={() => setTab(k)} style={{ flex: 1, border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '12px 0 14px', borderBottom: `2px solid ${tab === k ? 'var(--ink)' : 'var(--border)'}`, color: 'var(--ink)' }}>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>{label}</div>
                  <div className="mono" style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 3 }}>{m(v)}</div>
                </button>
              ))}
            </div>
            <div style={{ padding: '20px 24px 6px' }}>
              <div style={{ display: 'flex', gap: 3, height: 10 }}>{rows.filter((r) => r[1] > 0).map(([l, v, c]) => <div key={l} style={{ flex: v, background: c, borderRadius: 3 }} />)}</div>
            </div>
            <div style={{ padding: '0 24px 8px' }}>
              {rows.length ? rows.map(([l, v, c, go], i) => (
                <div key={l} onClick={go} className="press" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '15px 0', borderBottom: i < rows.length - 1 ? '1px solid var(--border)' : 'none', cursor: 'pointer' }}>
                  <span style={{ width: 12, height: 12, borderRadius: 6, background: c }} />
                  <span style={{ flex: 1, fontSize: 15.5 }}>{l}</span>
                  <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{Math.round((v / rowTotal) * 100)}%</span>
                  <span className="mono" style={{ fontSize: 15, width: 120, textAlign: 'right' }}>{m(v)}</span>
                  <Icon n="chev" s={14} c="var(--ink3)" />
                </div>
              )) : <div onClick={() => nav.push('linkBank')} className="press" style={{ padding: '18px 0', fontSize: 14.5, color: 'var(--ink2)', cursor: 'pointer' }}>No banks linked yet. <span style={{ color: 'var(--amber)' }}>Connect one</span></div>}
            </div>
          </Panel>

          <Panel>
            <Cap right={<button onClick={() => nav.push('moneyGraph')} className="mono" style={{ border: '1px solid var(--ink)', background: 'none', borderRadius: 16, padding: '6px 14px', fontSize: 11.5, letterSpacing: '.12em', cursor: 'pointer', color: 'var(--ink)' }}>MONEY GRAPH</button>}>Favorites</Cap>
            <div className="dash-favs">
              <Fav label="Net cash flow" onClick={() => nav.push('moneyGraph')}>
                <div className="mono" style={{ fontSize: 24, fontWeight: 500, color: st.inflow - out >= 0 ? 'var(--teal)' : 'var(--red)' }}>{s.hide ? '••••' : fmt(st.inflow - out, { sign: true, short: true })}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 4 }}>{monthName()} so far</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 64, marginTop: 'auto' }}>
                  {[[st.inflow, 'var(--teal)', 'In'], [out, 'var(--ink)', 'Out']].map(([v, c, l]) => (
                    <div key={l as string} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                      <div style={{ height: `${Math.max(6, ((v as number) / Math.max(st.inflow, out, 1)) * 100)}%`, background: c as string, borderRadius: 6, opacity: 0.9 }} />
                      <div className="mono" style={{ fontSize: 10.5, color: 'var(--ink3)', marginTop: 6, letterSpacing: '.08em' }}>{(l as string).toUpperCase()} {s.hide ? '' : fmt(v as number, { short: true })}</div>
                    </div>
                  ))}
                </div>
              </Fav>
              <Fav label="Safe to spend" onClick={() => nav.push('safe')}>
                <div className="mono" style={{ fontSize: 24, fontWeight: 500 }}>{m(sts.value)}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 4 }}>until payday on the {ordinal(s.payday)}</div>
                <div style={{ marginTop: 'auto' }}>
                  <div style={{ display: 'flex', gap: 3, height: 8 }}>{[[sts.value, 'var(--teal)'], [sts.bills, 'var(--amber2)'], [sts.floor, 'var(--external)']].map(([v, c], i) => <div key={i} style={{ flex: (v as number) || 0.001, background: c as string, borderRadius: 3 }} />)}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink3)', marginTop: 8 }}><span>Free</span><span>Bills {s.hide ? '' : fmt(sts.bills, { short: true })}</span><span>Floor</span></div>
                </div>
              </Fav>
              <Fav label="Budgets" onClick={() => nav.push('budgets')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 2 }}>
                  <Ring pct={Math.min(100, (st.spent / Math.max(1, st.budget)) * 100)} size={64} stroke={6} color={st.over.length ? 'var(--coral)' : 'var(--gold-line)'}><span className="mono" style={{ fontSize: 12.5 }}>{Math.round((st.spent / Math.max(1, st.budget)) * 100)}%</span></Ring>
                  <div><div className="mono" style={{ fontSize: 20, fontWeight: 500 }}>{m(Math.max(0, st.under))}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>left of {s.hide ? '••' : fmt(st.budget, { short: true })}</div></div>
                </div>
                <div style={{ marginTop: 'auto', fontSize: 12.5, color: st.over.length ? 'var(--coral)' : 'var(--ink2)' }}>{st.over.length ? `${st.over.map((r) => r.cat).join(', ')} over` : `${st.daysLeft} days left, on track`}</div>
              </Fav>
            </div>
          </Panel>

          <Panel>
            <Cap>Understand your money</Cap>
            <div className="dash-tools">
              {([['sliders', 'blue', 'Life scenarios', 'Model a what-if', 'scenarios'], ['calendar', 'purple', 'Goal forecast', 'What lands on time', 'forecast'], ['trophy', 'amber', 'Milestones', 'Your private wins', 'milestones'], ['doc', 'coral', 'Quarterly audit', 'A calm look back', 'audit']] as const).map(([i, t, title, sub, r]) => (
                <div key={r} onClick={() => nav.push(r)} className="press" style={{ borderRadius: 16, boxShadow: 'inset 0 0 0 1px var(--border)', padding: 16, cursor: 'pointer' }}>
                  <Tile n={i} tone={t} size={36} icon={16} radius={10} />
                  <div style={{ fontSize: 14.5, fontWeight: 500, marginTop: 14 }}>{title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 3 }}>{sub}</div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* ---------------- right column ---------------- */}
        <div className="dash-right">
          {todo.length > 0 ? (
            <div onClick={() => nav.push('kyc', { step: todo[0].key === 'bank' ? undefined : todo[0].key })} className="press dash-setup" style={{ background: 'var(--t-amber)', borderRadius: 20, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer', boxShadow: 'inset 0 0 0 1px rgba(184,134,11,.18)' }}>
              <Ring pct={((8 - todo.length) / 8) * 100} size={52} stroke={4} color="var(--amber)" track="rgba(184,134,11,.18)"><span className="mono" style={{ fontSize: 12 }}>{8 - todo.length}/8</span></Ring>
              <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>Unlock your full cockpit</div><div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 2 }}>Next: {todo[0].label.toLowerCase()}</div></div>
              <Icon n="chev" s={18} c="var(--ink)" />
            </div>
          ) : (
            <div onClick={() => nav.push('floor')} className="press dash-setup" style={{ background: 'var(--t-teal)', borderRadius: 20, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' }}>
              <Tile n="shield" tone="teal" size={44} icon={20} radius={22} />
              <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>Safety Floor holding</div><div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 2 }}>{fmt(Math.max(0, sts.wallet - sts.bills - s.user.floor), { short: true })} clear of your floor</div></div>
              <Icon n="chev" s={18} c="var(--ink)" />
            </div>
          )}

          <div className="dash-nahl" style={{ background: '#1C1917', color: '#F8F6F1', borderRadius: 20, padding: '22px 22px 20px' }}>
            <div className="mono" style={{ fontSize: 11, letterSpacing: '.14em', color: '#EF9F27' }}>NAHL · TODAY'S BRIEFING</div>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.35, marginTop: 12 }}>Momentum's up to <span style={{ whiteSpace: 'nowrap' }}>+₦85,000/month</span> and net worth rose <span style={{ whiteSpace: 'nowrap' }}>₦4,800</span> overnight.</div>
            <div style={{ fontSize: 14, color: '#C9C6BF', lineHeight: 1.5, marginTop: 8 }}>One bill needs eyes, and two subscriptions haven't been opened in a month.</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 18 }}>
              <button onClick={() => nav.push('briefing')} className="press" style={{ border: 'none', background: '#F8F6F1', color: '#1C1917', borderRadius: 18, padding: '9px 16px', fontSize: 13.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Open briefing</button>
              <button onClick={() => setNahlOpen(true)} className="mono" style={{ border: 'none', background: 'none', color: '#F8F6F1', fontSize: 11.5, letterSpacing: '.12em', textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer', padding: 0 }}>ASK NAHL</button>
            </div>
          </div>

          <Panel pad={22} style={{ gridArea: 'spend' }}>
            <Cap right={<button onClick={() => nav.go('spend')} aria-label="Open spending" style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><Icon n="chev" s={18} c="var(--ink)" /></button>}>Spending</Cap>
            <div style={{ fontSize: 14, color: 'var(--ink2)', marginTop: 18 }}>Spent this month</div>
            <div className="mono" style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 4 }}>{m(st.spent)}</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink3)', margin: '4px 0 18px' }}>Dashed line is your {fmt(st.budget, { short: true })} budget pace</div>
            <SpendChart byDay={st.byDay} budget={st.budget} today={today} />
            <div style={{ fontSize: 14, color: 'var(--ink2)', margin: '22px 0 6px' }}>Latest transactions</div>
            {recent.map((t) => { const [ic, tone] = CAT_ICON[t.category] ?? (t.direction === 'in' ? ['arrowDown', 'teal'] : ['bag', 'grey']); return (
              <div key={t.id} onClick={() => nav.push('txn', { id: t.id })} className="press" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', cursor: 'pointer' }}>
                <Tile n={ic} tone={tone} size={30} icon={14} radius={9} />
                <span style={{ flex: 1, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.narration}</span>
                <span className="mono" style={{ fontSize: 13.5, color: t.direction === 'in' ? 'var(--teal)' : 'var(--ink)' }}>{s.hide ? '••' : `${t.direction === 'in' ? '+' : '−'}${fmt(t.amount, { short: true })}`}</span>
              </div>
            ); })}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Fav({ label, children, onClick }: { label: string; children: ReactNode; onClick: () => void }) {
  return (
    <div onClick={onClick} className="press" style={{ borderRadius: 16, boxShadow: 'inset 0 0 0 1px var(--border)', padding: 18, minHeight: 190, display: 'flex', flexDirection: 'column', cursor: 'pointer' }}>
      <div className="mono" style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ink2)', marginBottom: 14 }}>{label}</div>
      {children}
    </div>
  );
}

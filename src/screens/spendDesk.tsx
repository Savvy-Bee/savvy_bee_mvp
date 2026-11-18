// Desktop Spend: Origin-style spending page. Same data as the mobile Spend screen, laid out as a dashboard.
import { useApp } from '../store';
import { positions, safeToSpend, fmt, monthStats, feed, monthName, subsSummary, dayLabel } from '../engine';
import { Icon } from '../ui/icons';
import { Tile } from '../ui/kit';
import { useNav } from '../nav';
import { useMoney } from './shared';
import { CAT_ICON } from './spend2';
import { Panel, Cap, SpendChart } from './homeDesk';
import { setNahlOpen } from '../ui/layout';

const ACC = ['#1C1917', '#E07B39', 'var(--indigo)', 'var(--teal)', 'var(--blue)'];
const pill = { border: '1px solid var(--ink)', background: 'none', borderRadius: 16, padding: '6px 14px', fontSize: 11.5, letterSpacing: '.12em', cursor: 'pointer', color: 'var(--ink)' } as const;

export function SpendDesk() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  const st = monthStats(s);
  const sts = safeToSpend(s);
  const subs = subsSummary(s);
  const today = new Date().getDate();
  const accounts = [...(s.wallet ? [{ id: 'wallet', name: 'Savvy Bee wallet', balance: p.wallet, note: 'Transactable', reauth: false }] : []),
    ...s.accounts.map((a) => ({ id: a.id, name: a.name, balance: a.balance, note: 'View only · Mono', reauth: a.status === 'reauth' }))];
  const totalAll = accounts.reduce((a, x) => a + x.balance, 0);
  const srcName = (src: string) => (src === 'wallet' ? 'Savvy Bee' : s.accounts.find((a) => a.id === src)?.name ?? 'Bank');
  const txns = feed(s).filter((t) => !t.internal).slice(0, 9);
  const pct = Math.round((st.spent / Math.max(1, st.budget)) * 100);
  const paceToday = (st.budget / st.daysInMonth) * today;
  const vsPace = st.spent - paceToday;
  const max = Math.max(...st.byDay, 1);
  const now = new Date();
  const firstDow = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const upcoming = [...subs.live.map((u) => ({ n: u.name, a: u.amount, d: u.day })), ...s.commitments.map((c) => ({ n: c.name, a: c.amount, d: c.day }))]
    .map((u) => ({ ...u, in: ((u.d - today + 31) % 31) || 31 })).sort((a, b) => a.in - b.in).slice(0, 4);
  const go = (id: string) => (id === 'wallet' ? nav.push('wallet') : nav.push('bank', { id }));

  return (
    <div className="noscroll" style={{ flex: 1, overflowY: 'auto', paddingBottom: 32 }}>
      <div className="dash">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
          {/* Spent this month */}
          <Panel>
            <Cap right={<button onClick={() => nav.push('heatmap')} className="mono" style={pill}>HEATMAP</button>}>Spending · {monthName()}</Cap>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24, marginTop: 22, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 14, color: 'var(--ink2)' }}>Spent this month</div>
                <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', marginTop: 4 }}>{m(st.spent)}</div>
                <div className="mono" style={{ fontSize: 12.5, marginTop: 6, color: vsPace > 0 ? 'var(--coral)' : 'var(--teal)' }}>{s.hide ? '••••' : `${fmt(Math.abs(vsPace), { short: true })} ${vsPace > 0 ? 'ahead of' : 'under'} budget pace`} <span style={{ color: 'var(--ink3)' }}>· {pct}% of {fmt(st.budget, { short: true })} with {st.daysLeft} days left</span></div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {([['Transfer', 'arrowR', () => nav.push('transfer'), true], ['Pay bills', 'receipt', () => nav.push('bills')], ['Airtime & data', 'phone', () => nav.push('bills', { cat: 'airtime' })], ['Request', 'arrowL', () => nav.push('wallet', { request: true })]] as [string, string, () => void, boolean?][]).map(([label, icon, fn, dark]) => (
                  <button key={label} onClick={fn} className="press" style={{ height: 38, borderRadius: 19, border: dark ? 'none' : '1px solid var(--border)', background: dark ? 'var(--ink)' : 'var(--card)', color: dark ? 'var(--bg)' : 'var(--ink)', padding: '0 14px', fontSize: 13.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}><Icon n={icon} s={14} c={dark ? 'var(--bg)' : 'var(--ink)'} />{label}</button>
                ))}
              </div>
            </div>
            <div style={{ marginTop: 26 }}><SpendChart byDay={st.byDay} budget={st.budget} today={today} H={170} /></div>
            <div style={{ display: 'flex', gap: 18, fontSize: 12.5, color: 'var(--ink2)', marginTop: 14 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 2, background: 'var(--blue)' }} />Spent so far</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, borderTop: '2px dashed var(--ink3)' }} />Even budget pace</span>
            </div>
          </Panel>

          {/* Budgets */}
          <Panel>
            <Cap right={<button onClick={() => nav.push('editBudgets')} className="mono" style={pill}>EDIT</button>}>Budgets</Cap>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', columnGap: 32, marginTop: 8 }}>
              {st.rails.map((r) => {
                const [ic, tone] = CAT_ICON[r.cat] ?? ['bag', 'grey'];
                const over = r.spent > r.limit;
                return (
                  <div key={r.cat} onClick={() => nav.push('budget', { cat: r.cat })} className="press" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
                    <Tile n={ic} tone={over ? 'red' : tone} size={36} icon={16} radius={10} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span style={{ fontSize: 15 }}>{r.cat}</span><span className="mono" style={{ fontSize: 13, color: over ? 'var(--red)' : 'var(--ink2)' }}>{s.hide ? '••' : `${fmt(r.spent, { short: true })} / ${fmt(r.limit, { short: true })}`}</span></div>
                      <div style={{ height: 6, borderRadius: 3, background: 'var(--input)', marginTop: 9, overflow: 'hidden' }}><div style={{ width: `${Math.min(100, (r.spent / r.limit) * 100)}%`, height: '100%', background: over ? 'var(--red)' : 'var(--ink)', borderRadius: 3 }} /></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* Transactions */}
          <Panel pad={0}>
            <div style={{ padding: '22px 24px 0' }}><Cap right={<button onClick={() => nav.push('activity')} className="mono" style={pill}>SEE ALL</button>}>Transactions</Cap></div>
            <div style={{ padding: '6px 24px 10px' }}>
              <div className="mono" style={{ display: 'grid', gridTemplateColumns: '90px minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1fr) 110px', gap: 12, fontSize: 10.5, letterSpacing: '.12em', color: 'var(--ink3)', padding: '12px 0 10px', borderBottom: '1px solid var(--border)' }}>
                <span>DATE</span><span>NAME</span><span>CATEGORY</span><span>ACCOUNT</span><span style={{ textAlign: 'right' }}>AMOUNT</span>
              </div>
              {txns.map((t, i) => {
                const [ic, tone] = CAT_ICON[t.category] ?? (t.direction === 'in' ? ['arrowDown', 'teal'] : ['bag', 'grey']);
                return (
                  <div key={t.id} onClick={() => nav.push('txn', { id: t.id })} className="press" style={{ display: 'grid', gridTemplateColumns: '90px minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1fr) 110px', gap: 12, alignItems: 'center', padding: '11px 0', borderBottom: i < txns.length - 1 ? '1px solid var(--border)' : 'none', cursor: 'pointer', fontSize: 14 }}>
                    <span style={{ color: 'var(--ink3)', fontSize: 13 }}>{dayLabel(t.date)}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}><Tile n={ic} tone={tone} size={28} icon={13} radius={8} /><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.narration}</span></span>
                    <span><span style={{ fontSize: 12, background: 'var(--input)', borderRadius: 6, padding: '3px 8px', color: 'var(--ink2)' }}>{t.category}</span></span>
                    <span style={{ color: 'var(--ink2)', fontSize: 13 }}>{srcName(t.source)}</span>
                    <span className="mono" style={{ textAlign: 'right', color: t.direction === 'in' ? 'var(--teal)' : 'var(--ink)' }}>{s.hide ? '••' : `${t.direction === 'in' ? '+' : '−'}${fmt(t.amount)}`}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        {/* ---------------- right column ---------------- */}
        <div className="dash-right flow">
          <Panel pad={22}>
            <Cap right={<button onClick={() => nav.push('linkBank')} aria-label="Link a bank" style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><Icon n="plus" s={18} c="var(--ink)" /></button>}>Accounts</Cap>
            <div className="mono" style={{ fontSize: 26, fontWeight: 500, marginTop: 18 }}>{m(totalAll)}</div>
            <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2 }}>Across {accounts.length} account{accounts.length === 1 ? '' : 's'}</div>
            <div style={{ display: 'flex', gap: 3, height: 8, margin: '16px 0 6px' }}>{accounts.map((a, i) => <div key={a.id} style={{ flex: a.balance || 0.001, background: ACC[i % ACC.length], borderRadius: 3 }} />)}</div>
            {accounts.map((a, i) => (
              <div key={a.id} onClick={() => go(a.id)} className="press" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < accounts.length - 1 ? '1px solid var(--border)' : 'none', cursor: 'pointer' }}>
                <span style={{ width: 10, height: 10, borderRadius: 5, background: ACC[i % ACC.length] }} />
                <div style={{ flex: 1 }}><div style={{ fontSize: 14.5 }}>{a.name}</div><div style={{ fontSize: 11.5, color: a.reauth ? 'var(--red)' : 'var(--ink3)' }}>{a.reauth ? 'Reconnect needed' : a.note}</div></div>
                <span className="mono" style={{ fontSize: 14 }}>{m(a.balance)}</span>
              </div>
            ))}
          </Panel>

          <div onClick={() => nav.push('safe')} className="press" style={{ background: 'var(--t-teal)', borderRadius: 20, padding: '20px 22px', cursor: 'pointer' }}>
            <div className="mono" style={{ fontSize: 11, letterSpacing: '.14em', color: 'var(--teal)' }}>SAFE TO SPEND</div>
            <div className="mono" style={{ fontSize: 28, fontWeight: 500, marginTop: 8 }}>{m(sts.value)}</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 4, lineHeight: 1.45 }}>After {fmt(sts.bills, { short: true })} of bills due before payday and your {fmt(sts.floor, { short: true })} Safety Floor.</div>
          </div>

          <div style={{ background: '#1C1917', color: '#F8F6F1', borderRadius: 20, padding: '22px 22px 20px' }}>
            <div className="mono" style={{ fontSize: 11, letterSpacing: '.14em', color: '#EF9F27' }}>NAHL · ON YOUR SPENDING</div>
            <div style={{ fontSize: 16.5, fontWeight: 500, lineHeight: 1.4, marginTop: 12 }}>
              {st.over[0] ? `You're ${fmt(st.over[0].spent - st.over[0].limit, { short: true })} over on ${st.over[0].cat.toLowerCase()} but under everywhere else.` : 'Every budget is on track this month.'}
            </div>
            {subs.unusedMonthly > 0 && <div style={{ fontSize: 14, color: '#C9C6BF', lineHeight: 1.5, marginTop: 8 }}>Biggest opportunity: {fmt(subs.unusedMonthly)}/mo in subscriptions you haven't opened in weeks.</div>}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 18 }}>
              <button onClick={() => nav.push('subs')} className="press" style={{ border: 'none', background: '#F8F6F1', color: '#1C1917', borderRadius: 18, padding: '9px 16px', fontSize: 13.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Review subscriptions</button>
              <button onClick={() => setNahlOpen(true)} className="mono" style={{ border: 'none', background: 'none', color: '#F8F6F1', fontSize: 11.5, letterSpacing: '.12em', textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer', padding: 0 }}>ASK NAHL</button>
            </div>
          </div>

          <Panel pad={22}>
            <Cap right={<button onClick={() => nav.push('heatmap')} aria-label="Open heatmap" style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><Icon n="chev" s={18} c="var(--ink)" /></button>}>Daily spend</Cap>
            <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5, marginTop: 16, maxWidth: 320, fontSize: 10, color: 'var(--ink3)', textAlign: 'center' }}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}
              {Array.from({ length: firstDow }, (_, i) => <span key={'b' + i} />)}
              {st.byDay.map((v, i) => <div key={i} title={`${i + 1}: ${fmt(v)}`} style={{ aspectRatio: '1', borderRadius: 5, background: i + 1 > today ? 'var(--input)' : `rgba(184,134,11,${0.08 + (v / max) * 0.85})` }} />)}
            </div>
          </Panel>

          <Panel pad={22}>
            <Cap right={<button onClick={() => nav.push('subs')} aria-label="Open recurring" style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}><Icon n="chev" s={18} c="var(--ink)" /></button>}>Coming up</Cap>
            {upcoming.map((u, i) => (
              <div key={u.n} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < upcoming.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 500 }}>{u.n[0]}</div>
                <div style={{ flex: 1 }}><div style={{ fontSize: 14 }}>{u.n}</div><div style={{ fontSize: 11.5, color: 'var(--amber)' }}>in {u.in} day{u.in === 1 ? '' : 's'}</div></div>
                <span className="mono" style={{ fontSize: 13.5 }}>{m(u.a)}</span>
              </div>
            ))}
          </Panel>
        </div>
      </div>
    </div>
  );
}

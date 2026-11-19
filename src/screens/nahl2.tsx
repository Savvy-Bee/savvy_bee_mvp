// Nahl (43): first run, chat with "how I worked this out", daily briefing, history. Hive (44): five tabs.
import { useEffect, useRef, useState } from 'react';
import { store, useApp } from '../store';
import { ask, CHIPS, type NahlAnswer, type NahlAction } from '../nahl';
import { fmt, positions, monthStats, subsSummary, safeToSpend } from '../engine';
import { Icon, BeeMark } from '../ui/icons';
import { Card, Tile, Spinner, toast, Scroll } from '../ui/kit';
import { IconBtn, Seg, Chips, NahlCard, PillBtn, Label, LinkText, Nudge, ListCard, LRow, Avatar, AvatarStack, Tag, Dark, Ring, Segs, Legend, NavHeader, Progress } from '../ui/kit2';
import { pauseGoal } from '../services';
import { useNav } from '../nav';
import { AskBar, useDone } from './shared';
import { GROUP_GOALS, CLUBS, ASSETS, MARKET } from '../data/demo';

const Page = ({ children }: { children: React.ReactNode }) => <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{children}</div>;
interface Msg { who: 'me' | 'nahl'; q?: string; a?: NahlAnswer; done?: string[]; time?: string; data?: string[] }
let history: Msg[] = [];
let reached = true;

function NahlFirstRun() {
  const s = useApp();
  const nav = useNav();
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 18px 10px' }}><Tile n="robot" tone="coral" size={34} icon={16} radius={17} /><div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>Nahl</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Your money companion</div></div><button onClick={() => store.set((d) => { d.dark = !d.dark; })} style={{ width: 38, height: 38, borderRadius: 19, border: 'none', background: 'var(--input)', display: 'grid', placeItems: 'center' }} aria-label="Theme"><Icon n={s.dark ? 'moon' : 'sun'} s={18} c="var(--ink2)" /></button></div>
      <Scroll>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}><div style={{ width: 84, height: 84, borderRadius: 22, background: 'var(--t-coral)', display: 'grid', placeItems: 'center' }}><div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--card)', display: 'grid', placeItems: 'center' }}><Icon n="robot" s={24} c="var(--coral)" /></div></div></div>
        <div style={{ textAlign: 'center', fontSize: 22, fontWeight: 500, marginTop: 16 }}>Hi, I'm Nahl</div>
        <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 10px 18px' }}>I plan with you, flag the risky move before you make it, and keep a floor under every decision. Connect an account and I get to work.</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}><Tile n="robot" tone="coral" size={24} icon={12} radius={12} /><div style={{ background: 'var(--card)', borderRadius: '4px 16px 16px 16px', padding: 14, fontSize: 14, lineHeight: 1.55, boxShadow: 'inset 0 0 0 1px var(--border)' }}>Once your money's connected, ask me things like <span style={{ color: 'var(--coral)' }}>"where did my salary go?"</span> or <span style={{ color: 'var(--coral)' }}>"can I afford this?"</span>, and I answer in plain language.</div></div>
        <Card style={{ marginTop: 16, padding: '12px 16px 4px' }}>
          <div className="label">Give me something to work with</div>
          {[['wallet', 'amber', 'Open a Savvy Bee Wallet', 'Instant NDIC-insured account', 'openWallet'], ['bank', 'teal', 'Connect a bank', 'So I can read your real spending', 'linkBank'], ['arrowUp', 'blue', 'Set a first goal', "And I'll build the plan to reach it", 'goalNew']].map(([i, t, a, b, r], k) => <LRow key={a} icon={i} tone={t} title={a} sub={b} chevron onClick={() => nav.push(r)} last={k === 2} />)}
        </Card>
      </Scroll>
      <div style={{ margin: '0 16px 6px', background: 'var(--input)', borderRadius: 16, padding: '10px 10px 10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}><Icon n="lock" s={15} c="var(--ink3)" /><div style={{ flex: 1, fontSize: 13.5, color: 'var(--ink3)' }}>Connect an account to start chatting</div><button onClick={() => nav.push('linkBank')} style={{ border: 'none', borderRadius: 16, background: '#1C1917', color: '#fff', padding: '8px 14px', fontSize: 13, cursor: 'pointer' }}>Connect</button></div>
      <AskBar placeholder="Connect an account to start chatting" disabled onClick={() => nav.push('linkBank')} />
    </Page>
  );
}

export function Nahl() {
  const s = useApp();
  if (!s.wallet && !s.accounts.length) return <NahlFirstRun />;
  return <NahlChat />;
}

function dataUsed(q: string, s: ReturnType<typeof store.get>) {
  const p = positions(s), m = monthStats(s), sts = safeToSpend(s);
  const base = [`Your ${fmt(m.inflow, { short: true })} income this month`, `${fmt(m.saved, { short: true })} already saved`, `Safe to spend: ${fmt(sts.value, { short: true })} after ${sts.due.length} bills`, `Safety Floor ${fmt(s.user.floor)}`];
  if (/invest|gtco|buy/i.test(q)) base.push(`Portfolio ${fmt(p.invested, { short: true })}, +2.1% this week`);
  if (/eat|spend|salary/i.test(q)) base.push(`${m.rows.length} transactions across ${s.accounts.length + 1} accounts`);
  if (/subs|cancel/i.test(q)) base.push(`${subsSummary(s).live.length} subscriptions and when each was last opened`);
  return base;
}

function NahlChat() {
  const s = useApp();
  const nav = useNav();
  const [msgs, setMsgs] = useState<Msg[]>(history);
  const [q, setQ] = useState('');
  const [thinking, setThinking] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [how, setHow] = useState<number | null>(null);
  const [showReach, setReach] = useState(reached);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { history = msgs; end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, thinking]);
  const time = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const morning: Msg = { who: 'nahl', time: '09:39', a: { text: `Morning. Your Financial Momentum is +₦85,000/month and accelerating. You're 4.2 months from your first ₦1M. Spending less this week is the main thing pushing it up.` } };
  const all = msgs.length ? msgs : [morning];
  const send = (text: string) => {
    if (!text.trim()) return;
    const route: Record<string, string> = { 'Run a life scenario': 'scenarios', 'Show my money graph': 'moneyGraph', "How's my portfolio?": 'portfolio', 'Open my briefing': 'briefing' };
    if (route[text]) { nav.push(route[text]); return; }
    const base = msgs.length ? msgs : [morning];
    setMsgs([...base, { who: 'me', q: text, time: time() }]); setQ(''); setThinking(true);
    setTimeout(() => { setMsgs((m) => [...m, { who: 'nahl', a: /invest more/i.test(text) ? { text: `You're ₦5k over on food, but your savings streak and a +2.1% portfolio week leave you ₦18,200 net positive. You could move ₦40k to your Parthian Partners fund and still keep your emergency buffer intact. Want me to set it up?`, actions: [{ label: 'Set it up', kind: 'open', route: 'confirmInvest' }] } : ask(text, store.get()), time: time(), data: dataUsed(text, store.get()) }]); setThinking(false); }, 700);
  };
  const act = (i: number, a: NahlAction) => {
    if (a.kind === 'pause_goal' && a.goalId) { pauseGoal(a.goalId, a.cycles ?? 1); toast(`Paused for ${a.cycles} cycle${a.cycles === 1 ? '' : 's'}`); }
    if (a.kind === 'cancel_subs') { store.set((d) => { d.subs.forEach((x) => { if (x.lastOpenedDays >= 30) x.cancelled = true; }); }); toast('Unused subscriptions cancelled'); }
    if (a.kind === 'open' && a.route) nav.push(a.route, a.route === 'confirmInvest' ? { amount: 40_000 } : undefined);
    setMsgs((m) => m.map((x, k) => (k === i ? { ...x, done: [...(x.done ?? []), a.label] } : x)));
  };
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 16px 10px', borderBottom: '1px solid var(--border)', flex: 'none' }}>
        <Tile n="robot" tone="coral" size={34} icon={16} radius={17} />
        <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>Nahl</div><div style={{ fontSize: 11.5, color: 'var(--teal)' }}>● Your financial co-pilot</div></div>
        <IconBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} /><IconBtn icon="history" onClick={() => nav.push('nahlHistory')} /><IconBtn icon="plus" onClick={() => { setMsgs([]); setReach(false); }} />
      </div>
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        {showReach && <Dark style={{ padding: 16, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#EF9F27' }}>NAHL REACHED OUT</div><button onClick={() => { reached = false; setReach(false); }} aria-label="Dismiss" style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 10, margin: -10 }}><Icon n="x" s={14} c="#9C9A95" /></button></div>
          <div style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.45, margin: '8px 0 12px' }}>Momentum's up to +₦85,000/month and accelerating, and net worth rose ₦4,800 overnight. One bill needs eyes.</div>
          <button onClick={() => nav.push('briefing')} style={{ border: 'none', borderRadius: 18, background: '#fff', color: '#1C1917', padding: '8px 14px', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>Open today's briefing →</button>
        </Dark>}
        {all.map((m, i) => m.who === 'me' ? (
          <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', margin: '10px 0' }}><div style={{ background: '#1C1917', color: '#fff', borderRadius: '16px 16px 4px 16px', padding: '10px 14px', fontSize: 14.5, maxWidth: '80%' }}>{m.q}</div></div>
        ) : (
          <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '10px 0' }} className="screen-in">
            <Tile n="robot" tone="coral" size={24} icon={12} radius={12} />
            <div style={{ flex: 1 }}>
              <div style={{ background: 'var(--card)', borderRadius: '4px 16px 16px 16px', padding: 14, boxShadow: 'inset 0 0 0 1px var(--border)' }}>
                <div style={{ fontSize: 14.5, lineHeight: 1.6 }}>{m.a!.parts ? m.a!.parts.map((p, k) => <span key={k} style={{ color: p.tone === 'red' ? 'var(--red)' : p.tone === 'green' ? 'var(--teal)' : 'inherit', fontWeight: p.tone === 'bold' ? 500 : 400 }}>{p.t}</span>) : m.a!.text}</div>
                {m.data && <div style={{ marginTop: 10 }}><button onClick={() => setHow(how === i ? null : i)} style={{ border: 'none', background: 'none', padding: 0, fontSize: 12.5, color: 'var(--amber)', display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}><Icon n="bulb" s={13} c="var(--amber)" />How I worked this out <Icon n={how === i ? 'arrowUp' : 'down'} s={11} c="var(--amber)" /></button>
                  {how === i && <div style={{ background: 'var(--input)', borderRadius: 10, padding: 10, marginTop: 8 }}><div className="label" style={{ fontSize: 9.5, marginBottom: 4 }}>Data I used</div>{m.data.map((d) => <div key={d} style={{ fontSize: 12.5, color: 'var(--ink2)', padding: '2px 0' }}>• {d}</div>)}</div>}</div>}
                {open === i && m.a!.maths && <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 8 }}>{m.a!.maths.map(([l, v]) => <div key={l} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12.5, padding: '3px 0' }}><span style={{ color: 'var(--ink2)' }}>{l}</span><span className="mono">{v}</span></div>)}</div>}
                {(m.a!.actions?.length || m.a!.maths) && <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  {m.a!.actions?.map((a) => <PillBtn key={a.label} done={m.done?.includes(a.label)} onClick={() => act(i, a)}>{a.label}</PillBtn>)}
                  {m.a!.maths && <PillBtn variant="light" onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Hide the maths' : 'Show the maths'}</PillBtn>}
                </div>}
              </div>
              {m.time && <div style={{ fontSize: 11, color: 'var(--ink3)', marginTop: 4 }}>{m.time}</div>}
            </div>
          </div>
        ))}
        {!msgs.length && <><div className="label" style={{ margin: '16px 0 8px' }}>Try a question</div>{[...CHIPS, 'Can I afford to invest more this month?'].map((c) => <div key={c} className="press" onClick={() => send(c)} style={{ background: 'var(--card)', borderRadius: 14, padding: '12px 14px', marginBottom: 8, fontSize: 14, boxShadow: 'inset 0 0 0 1px var(--border)', display: 'flex', justifyContent: 'space-between' }}>{c}<Icon n="arrowR" s={15} c="var(--ink3)" /></div>)}</>}
        {thinking && <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ink3)', fontSize: 13.5, margin: '10px 0' }}><Spinner s={14} c="var(--ink3)" /> Working out the maths…</div>}
        <div ref={end} />
      </div>
      <div className="noscroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '6px 16px', flex: 'none' }}>{['Run a life scenario', 'Show my money graph', "How's my portfolio?", 'Open my briefing'].map((c) => <button key={c} onClick={() => send(c)} style={{ flex: 'none', border: 'none', borderRadius: 18, padding: '8px 13px', fontSize: 13, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', color: 'var(--ink)', cursor: 'pointer', fontFamily: 'inherit' }}>{c}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} style={{ padding: '6px 16px 8px', flex: 'none' }}>
        <div style={{ height: 50, borderRadius: 25, background: 'var(--input)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px 0 14px' }}>
          <Icon n="plus" s={18} c="var(--ink2)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask Nahl anything..." style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 16, color: 'var(--ink)' }} />
          <button type="submit" style={{ width: 38, height: 38, borderRadius: 19, border: 'none', background: q.trim() ? '#1C1917' : 'transparent', display: 'grid', placeItems: 'center', cursor: 'pointer' }} aria-label="Send">{q.trim() ? <Icon n="arrowUp" s={17} c="#fff" /> : <Icon n="mic" s={18} c="var(--ink2)" />}</button>
        </div>
      </form>
    </Page>
  );
}

export function Briefing() {
  const s = useApp();
  const nav = useNav();
  const p = positions(s);
  const [tab, setTab] = useState<'Today' | 'This week'>('Today');
  const [rem, setRem] = useDone('remind-dstv');
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 16px 10px' }}><IconBtn icon="back" onClick={nav.back} /><div style={{ fontSize: 20, fontWeight: 500 }}>Daily briefing</div></div>
      <Scroll>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5 }}>Good morning. Here's your money {tab === 'Today' ? 'today' : 'this week'}, a 30-second read before you start.</div>
        <div className="mono" style={{ fontSize: 32, fontWeight: 500, margin: '10px 0 4px' }}>{fmt(p.total)}</div>
        <div style={{ fontSize: 13, color: 'var(--teal)' }}>↑ Up {tab === 'Today' ? '₦4,800 overnight' : '₦21,300 this week'} <span style={{ color: 'var(--ink3)' }}>· DANGCEM gained</span></div>
        <div style={{ margin: '14px 0' }}><Seg options={['Today', 'This week'] as any} value={tab} onChange={setTab as any} /></div>
        {tab === 'Today' ? <>
          <Card style={{ marginBottom: 10 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Tile n="arrowUp" tone="teal" size={26} icon={13} radius={8} /><span className="label" style={{ color: 'var(--teal)' }}>Net worth</span></div><div style={{ fontSize: 14.5, lineHeight: 1.5, marginTop: 8 }}>{fmt(p.total)}, up ₦4,800 overnight. DANGCEM gained after hours.</div></Card>
          <Card style={{ marginBottom: 10 }}><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Tile n="alert" tone="red" size={26} icon={13} radius={8} /><span className="label" style={{ color: 'var(--red)' }}>Needs attention</span></div><div style={{ fontSize: 14.5, lineHeight: 1.5, margin: '8px 0 10px' }}>DSTV ₦24,500 debits in 2 days. Your current balance covers it.</div><PillBtn variant="outline" done={rem} onClick={() => setRem('I will remind you tomorrow morning')}>Remind me tomorrow</PillBtn></Card>
          <Card><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Tile n="trophy" tone="amber" size={26} icon={13} radius={8} /><span className="label" style={{ color: 'var(--amber)' }}>A win</span></div><div style={{ fontSize: 14.5, lineHeight: 1.5, marginTop: 8 }}>You're 18 days ahead on rent and 11 weeks into your savings streak.</div></Card>
        </> : <>
          <Card style={{ marginBottom: 10 }}><div className="label">This week</div><div style={{ display: 'flex', gap: 14, marginTop: 10 }}>{[['In', '₦0', 'var(--teal)'], ['Out', '₦31,240', 'var(--ink)'], ['Saved', '₦15,000', 'var(--blue)']].map(([l, v, c]) => <div key={l}><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{l}</div><div className="mono" style={{ fontSize: 16, color: c }}>{v}</div></div>)}</div></Card>
          <ListCard>{[['calendar', 'blue', 'Coming up', 'Salary Friday · IKEDC on the 20th · DSTV on the 21st'], ['flame', 'coral', 'Heaviest day', 'Saturday: ₦12,400, mostly food delivery'], ['repeat', 'purple', 'Subscriptions', `${fmt(subsSummary(s).unusedMonthly)}/mo still unused`], ['hive', 'teal', 'Hive', 'Lagos Devs Ajo contribution due Friday']].map(([i, t, a, b], k) => <LRow key={a} icon={i} tone={t} title={a} sub={b} last={k === 3} />)}</ListCard>
        </>}
      </Scroll>
      <AskBar placeholder="Ask Nahl about this screen..." />
    </Page>
  );
}

export function NahlHistory() {
  const nav = useNav();
  const past = [['Can I afford Detty December?', 'Yes, with one change: pause Rent for two cycles', 'Today'], ['What is eating my salary?', 'Food delivery is ₦5.4k over budget', 'Yesterday'], ['Is my rent goal on track?', 'On track, done by February', '3 days ago'], ['Should I join Yaba Traders Esusu?', 'Fits your cash flow; watch slow weeks', 'Last week'], ['Why did my momentum slow?', 'Utilities ran ₦12k higher than usual', '2 weeks ago']];
  return (
    <Page>
      <NavHeader title="Past conversations" onBack={nav.back} />
      <Scroll><ListCard>{past.map(([q, a, d], i) => <LRow key={q} icon="chat" tone="coral" title={q} sub={`${a} · ${d}`} chevron onClick={() => { history = []; nav.back(); }} last={i === past.length - 1} />)}</ListCard>
        <div style={{ fontSize: 12, color: 'var(--ink3)', textAlign: 'center', marginTop: 14 }}>Conversations are private to you and never shared with your circles.</div></Scroll>
    </Page>
  );
}

// ---------------------------------------------------------------- 44 The Hive
type HT = 'Circles' | 'Group Goals' | 'Invest Together' | 'Co-Own' | 'Marketplace';
export function Hive({ tab: start }: { tab?: HT }) {
  const s = useApp();
  const nav = useNav();
  const [tab, setTab] = useState<HT>(start ?? 'Circles');
  const [q, setQ] = useState('');
  const [nudge, setNudge] = useDone('nudge-tunde');
  const [why, setWhy] = useState(false);
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 16px 10px', flex: 'none' }}>
        <BeeMark s={22} /><div style={{ flex: 1 }}><div style={{ fontSize: 19, fontWeight: 500 }}>The Hive</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>Money, together</div></div>
        <IconBtn icon={s.dark ? 'moon' : 'sun'} onClick={() => store.set((d) => { d.dark = !d.dark; })} /><IconBtn icon="userPlus" dot onClick={() => nav.push('invite')} /><IconBtn icon="settings" onClick={() => nav.push('trust')} /><IconBtn icon="plusCircle" onClick={() => nav.push('newGroup', { kind: tab === 'Circles' ? 'circle' : 'goal' })} />
      </div>
      <div style={{ padding: '0 16px 4px', flex: 'none' }}><Chips options={['Circles', 'Group Goals', 'Invest Together', 'Co-Own', 'Marketplace'] as HT[]} value={tab} onChange={setTab} /></div>
      <Scroll style={{ paddingTop: 10 }}>
        {tab === 'Circles' && !s.wallet && !s.accounts.length && <div style={{ textAlign: 'center', padding: '30px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ width: 70, height: 70, borderRadius: 20, background: 'var(--t-purple)', display: 'grid', placeItems: 'center' }}><Icon n="hive" s={28} c="var(--indigo)" /></div></div>
          <div style={{ fontSize: 20, fontWeight: 500, marginTop: 14 }}>No circles yet</div>
          <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 0 18px' }}>Join a vetted ajo, start one with people you trust, or pool for a shared goal. Every naira sits in regulated escrow.</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}><PillBtn onClick={() => setTab('Marketplace')}>Find a circle</PillBtn><PillBtn variant="outline" onClick={() => nav.push('newGroup', { kind: 'circle' })}>Start one</PillBtn></div>
        </div>}
        {tab === 'Circles' && (s.wallet || s.accounts.length > 0) && <>
          <div style={{ display: 'flex', gap: 10 }}>
            <Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('cycle')}><div style={{ fontSize: 11, color: 'var(--amber)' }}>● DUE IN 2 DAYS</div><div className="mono" style={{ fontSize: 20, fontWeight: 500, marginTop: 6 }}>₦20,000</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>to Lagos Devs Ajo</div></Card>
            <Card pad={14} style={{ flex: 1 }} onClick={() => nav.push('circle')}><div style={{ fontSize: 11, color: 'var(--teal)' }}>● YOUR PAYOUT</div><div className="mono" style={{ fontSize: 20, fontWeight: 500, marginTop: 6 }}>₦240,000</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>your turn · Apr 12</div></Card>
          </div>
          <div style={{ marginTop: 12 }}><NahlCard tag="Group register" actions={<><PillBtn done={nudge} onClick={() => setNudge('A gentle nudge went to Tunde, with an eased amount')}>Send a gentle nudge</PillBtn><PillBtn variant="outline" onClick={() => setWhy(!why)}>Why</PillBtn></>}>
            Tunde is <b style={{ fontWeight: 500 }}>2 days behind</b> on the Detty December pool. His cash flow is tight this week, so I'd suggest a gentle nudge, not pressure.
            {why && <div style={{ fontSize: 12.5, color: 'var(--ink2)', marginTop: 10 }}>I can see the group's contribution timing, not anyone's balance. Tunde usually pays within 3 days; pressure tends to make members drop out, a nudge with a smaller amount keeps the pool whole.</div>}
          </NahlCard></div>
          <Label right={<LinkText onClick={() => nav.push('newGroup', { kind: 'circle' })}>New circle ›</LinkText>}>Your circles</Label>
          <Card onClick={() => nav.push('circle')}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--t-amber)', display: 'grid', placeItems: 'center' }}><BeeMark s={22} /></div><div style={{ flex: 1 }}><div style={{ fontSize: 15.5, fontWeight: 500 }}>Lagos Devs Ajo <Tag tone="teal">Healthy</Tag></div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>₦20k / week · 8 members</div></div></div>
            <div style={{ display: 'flex', gap: 4, margin: '12px 0 8px' }}>{Array.from({ length: 8 }, (_, i) => <div key={i} style={{ width: i === 3 ? 18 : 8, height: 8, borderRadius: 4, background: i < 3 ? 'var(--teal)' : i === 3 ? '#B8860B' : 'var(--border)' }} />)}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}><span style={{ color: 'var(--ink2)' }}>You're #4 in rotation</span><span>Payout Apr 12</span></div>
            <div className="press" onClick={(e) => { e.stopPropagation(); nav.push('decision'); }} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 13 }}><Icon n="check" s={14} c="var(--blue)" /><span style={{ flex: 1 }}>Pay out this cycle, or invest the pot? 2 of 8 voted</span><span style={{ color: 'var(--blue)' }}>Vote ›</span></div>
          </Card>
          <Card style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => nav.push('loop')}><Tile n="repeat" tone="purple" size={36} icon={16} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>The compound loop</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>How payouts flow back into your plan</div></div><Icon n="chev" s={15} c="var(--ink3)" /></Card>
        </>}
        {tab === 'Group Goals' && <>
          <Label style={{ marginTop: 6 }} right={<LinkText onClick={() => nav.push('newGroup', { kind: 'goal' })}>New goal ›</LinkText>}>Group goals</Label>
          {GROUP_GOALS.map((g) => <Card key={g.id} onClick={() => nav.push('groupGoal', { id: g.id })} style={{ marginBottom: 10, display: 'flex', gap: 14, alignItems: 'center' }}><Ring pct={(g.pooled / g.target) * 100} size={56} stroke={5} color={g.color} /><div style={{ flex: 1 }}><div style={{ fontSize: 15.5, fontWeight: 500 }}>{g.name}</div><div className="mono" style={{ fontSize: 12.5, color: 'var(--ink3)' }}>₦{g.pooled.toLocaleString('en-NG')} of {fmt(g.target * 100, { short: true })}</div><div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}><AvatarStack names={g.names} extra={g.extra} /><span style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{g.who}</span></div></div><div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 18, color: g.color }}>{Math.round((g.pooled / g.target) * 100)}%</div><div style={{ fontSize: 11, color: 'var(--ink3)' }}>by {g.by}</div></div></Card>)}
          <div style={{ background: 'var(--input)', borderRadius: 16, padding: 16, marginTop: 6 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Start something together</div><div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 12px' }}>A trip, a rent pool, a rotating ajo, or a family project. Nahl keeps everyone's Safety Floor protected.</div><div style={{ display: 'flex', gap: 8 }}><PillBtn icon="plus" onClick={() => nav.push('newGroup', { kind: 'goal' })}>Group goal</PillBtn><PillBtn variant="outline" onClick={() => nav.push('newGroup', { kind: 'circle' })}>Savvy Circle</PillBtn></div></div>
          <Card style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => nav.push('saveTogether')}><Tile n="swap" tone="blue" size={36} icon={16} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>Turn a capsule into a group goal</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Your history carries over</div></div><Icon n="chev" s={15} c="var(--ink3)" /></Card>
        </>}
        {tab === 'Invest Together' && <>
          <div style={{ background: 'var(--t-purple)', borderRadius: 16, padding: 16 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Invest as a club</div><div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 6 }}>Pool with people you trust, invest in NGX stocks and funds together, and split the returns by contribution. Every member sees every trade.</div></div>
          <Label>Your clubs</Label>
          {CLUBS.map((c) => <Card key={c.id} onClick={() => nav.push('club', { id: c.id })} style={{ marginBottom: 10 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><div><div style={{ fontSize: 15.5, fontWeight: 500 }}>{c.name}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{c.style}</div></div><span style={{ fontSize: 13, color: 'var(--teal)' }}>+{c.ytd}% YTD</span></div><div style={{ margin: '10px 0' }}><span className="mono" style={{ fontSize: 20, fontWeight: 500 }}>{fmt(c.pooled * 100)}</span> <span style={{ fontSize: 12, color: 'var(--ink3)' }}>pooled · {c.members} members</span></div><Segs h={5} parts={c.mix} /><Legend items={c.legend.map((l, i) => [l, c.mix[i]?.[1] ?? 'var(--ink3)'])} /></Card>)}
          <PillBtn variant="outline" icon="plus" onClick={() => nav.push('newGroup', { kind: 'goal' })}>Start a club</PillBtn>
        </>}
        {tab === 'Co-Own' && <>
          <div style={{ background: 'var(--t-amber)', borderRadius: 16, padding: 16 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Own it together</div><div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 6 }}>Buy a share of something real (land, equipment, a generator for the estate) with a transparent split of cost, ownership and returns.</div></div>
          <Label>Your co-owned assets</Label>
          {ASSETS.map((a) => <div key={a.id} className="press" onClick={() => nav.push('coown', { id: a.id })} style={{ borderRadius: 18, overflow: 'hidden', background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', marginBottom: 12 }}><div style={{ height: 100, background: a.bg, display: 'grid', placeItems: 'center', position: 'relative' }}><Icon n={a.icon} s={30} c={a.tone === 'teal' ? 'var(--teal)' : 'var(--amber)'} /><span style={{ position: 'absolute', right: 12, top: 12, fontSize: 11.5, background: 'var(--card)', borderRadius: 10, padding: '3px 8px', color: a.tone === 'teal' ? 'var(--teal)' : 'var(--amber)' }}>{a.share} yours</span></div><div style={{ padding: 14, display: 'flex', justifyContent: 'space-between' }}><div><div style={{ fontSize: 15, fontWeight: 500 }}>{a.name}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{a.line}</div></div><div className="mono" style={{ fontSize: 15 }}>{fmt(a.value * 100)}</div></div></div>)}
        </>}
        {tab === 'Marketplace' && <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--card)', borderRadius: 24, padding: '0 16px', height: 46, boxShadow: 'inset 0 0 0 1px var(--border)' }}><Icon n="search" s={16} c="var(--ink3)" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a circle to join..." style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 16, color: 'var(--ink)' }} /></div>
          <div style={{ fontSize: 12.5, color: 'var(--ink3)', lineHeight: 1.5, margin: '12px 0' }}>Every group here is vetted by Nahl for health before you can join. Aggregate reliability only, never anyone's private data.</div>
          {MARKET.filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase())).map((m) => <Card key={m.id} style={{ marginBottom: 10 }} onClick={() => nav.push('groupPreview', { id: m.id })}><div style={{ display: 'flex', gap: 12 }}><div style={{ width: 40, height: 40, borderRadius: 12, background: `var(--t-${m.tone === 'purple' ? 'purple' : m.tone})`, display: 'grid', placeItems: 'center' }}>{m.icon === 'hex' ? <BeeMark s={20} /> : <Icon n={m.icon} s={18} c={`var(--${m.tone === 'purple' ? 'indigo' : m.tone})`} />}</div><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{m.name} <Tag tone={m.ontime === 'New group' ? 'purple' : 'teal'}>{m.ontime}</Tag></div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2 }}>{m.line}</div></div></div><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}><span style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{m.spots}</span><PillBtn onClick={() => nav.push('join', { id: m.id })}>Request to join</PillBtn></div></Card>)}
        </>}
      </Scroll>
      <Nudge text="Musa's contribution to the Family Rent Pool is due in 2 days." action="View" onAction={() => nav.push('cycle')} />
      <AskBar placeholder="Want me to weigh in for the group?" tag="GROUP" onClick={() => nav.push('register')} />
    </Page>
  );
}

export { Progress, Avatar };

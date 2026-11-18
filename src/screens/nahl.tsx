import { useEffect, useRef, useState } from 'react';
import { store, useApp } from '../store';
import { ask, CHIPS, type NahlAnswer, type NahlAction } from '../nahl';
import { Icon } from '../ui/icons';
import { Tile, Spinner, toast } from '../ui/kit';
import { pauseGoal } from '../services';
import { useNav } from '../nav';

interface Msg { who: 'me' | 'nahl'; q?: string; a?: NahlAnswer; done?: string[] }

let history: Msg[] = [];

export function Nahl() {
  const s = useApp();
  const nav = useNav();
  const [msgs, setMsgs] = useState<Msg[]>(history);
  const [q, setQ] = useState('');
  const [thinking, setThinking] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { history = msgs; end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, thinking]);
  const n = s.accounts.length + (s.wallet ? 1 : 0);

  const send = (text: string) => {
    if (!text.trim()) return;
    setMsgs((m) => [...m, { who: 'me', q: text }]); setQ(''); setThinking(true);
    setTimeout(() => { setMsgs((m) => [...m, { who: 'nahl', a: ask(text, store.get()) }]); setThinking(false); }, 700);
  };
  const act = (i: number, a: NahlAction) => {
    if (a.kind === 'pause_goal' && a.goalId) { pauseGoal(a.goalId, a.cycles ?? 1); toast(`Paused for ${a.cycles} cycle${a.cycles === 1 ? '' : 's'}. You can resume it in Save.`); }
    if (a.kind === 'cancel_subs') { store.set((d) => { d.subs.forEach((x) => { if (x.lastOpenedDays >= 30) x.cancelled = true; }); }); toast('Unused subscriptions cancelled'); }
    if (a.kind === 'open' && a.route) nav.push(a.route);
    setMsgs((m) => m.map((x, k) => (k === i ? { ...x, done: [...(x.done ?? []), a.label] } : x)));
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 20px 12px', borderBottom: '1px solid var(--border)', flex: 'none' }}>
        <Tile n="robot" tone="coral" size={38} icon={18} radius={19} />
        <div style={{ flex: 1 }}><div style={{ fontSize: 17, fontWeight: 500 }}>Nahl</div><div className="mono" style={{ fontSize: 11, letterSpacing: '.08em', color: 'var(--ink3)' }}>READING {n} ACCOUNT{n === 1 ? '' : 'S'}</div></div>
        {msgs.length > 0 && <button onClick={() => setMsgs([])} style={{ border: 'none', background: 'none', fontSize: 13.5, color: 'var(--ink2)' }}>Clear</button>}
      </div>
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 18px' }}>
        {msgs.length === 0 && <div className="screen-in">
          <div style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2, marginTop: 10 }}>Ask in plain words.<br />Get the maths, then the fix.</div>
          <div style={{ fontSize: 15, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 12 }}>I read every account you connect (salary, bills, subscriptions, goals, holdings) and work out what a decision actually costs before you make it. I never move money without you.</div>
          <div className="label" style={{ margin: '26px 0 10px' }}>Try a question</div>
          {CHIPS.map((c) => <div key={c} className="press" onClick={() => send(c)} style={{ background: 'var(--card)', borderRadius: 14, padding: '13px 16px', marginBottom: 8, fontSize: 15, boxShadow: 'inset 0 0 0 1px var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{c}<Icon n="arrowR" s={16} c="var(--ink3)" /></div>)}
        </div>}
        {msgs.map((m, i) => m.who === 'me' ? (
          <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', margin: '10px 0' }}><div style={{ background: 'var(--ink)', color: 'var(--bg)', borderRadius: '18px 18px 4px 18px', padding: '10px 14px', fontSize: 15, maxWidth: '80%' }}>{m.q}</div></div>
        ) : (
          <div key={i} className="screen-in" style={{ background: 'var(--card)', borderRadius: '4px 18px 18px 18px', padding: 16, margin: '10px 0', boxShadow: 'inset 0 0 0 1px var(--border)' }}>
            <div style={{ fontSize: 15.5, lineHeight: 1.6 }}>
              {m.a!.parts ? m.a!.parts.map((p, k) => <span key={k} style={{ color: p.tone === 'red' ? 'var(--red)' : p.tone === 'green' ? 'var(--teal)' : 'inherit', fontWeight: p.tone === 'bold' ? 500 : 400 }}>{p.t}</span>) : m.a!.text}
            </div>
            {open === i && m.a!.maths && <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              {m.a!.maths.map(([l, v]) => <div key={l} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, padding: '4px 0' }}><span style={{ color: 'var(--ink2)' }}>{l}</span><span className="mono">{v}</span></div>)}
              <div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 8 }}>Computed from your accounts, not guessed.</div>
            </div>}
            {(m.a!.actions?.length || m.a!.maths) && <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              {m.a!.actions?.map((a) => {
                const done = m.done?.includes(a.label);
                return <button key={a.label} disabled={done} onClick={() => act(i, a)} className="press" style={{ border: 'none', borderRadius: 20, padding: '9px 14px', fontSize: 14, background: done ? 'var(--t-teal)' : 'var(--ink)', color: done ? 'var(--teal)' : 'var(--bg)', display: 'flex', alignItems: 'center', gap: 6 }}>{done && <Icon n="check" s={14} />}{done ? 'Done' : a.label}</button>;
              })}
              {m.a!.maths && <button onClick={() => setOpen(open === i ? null : i)} className="press" style={{ border: 'none', borderRadius: 20, padding: '9px 14px', fontSize: 14, background: 'var(--input)', color: 'var(--ink)' }}>{open === i ? 'Hide the maths' : 'Show the maths'}</button>}
            </div>}
          </div>
        ))}
        {thinking && <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ink3)', fontSize: 14, margin: '10px 0' }}><Spinner s={14} c="var(--ink3)" /> Working out the maths…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} style={{ padding: '8px 16px', flex: 'none' }}>
        <div style={{ height: 52, borderRadius: 26, background: 'var(--input)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px 0 18px' }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask Nahl anything..." style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15.5, color: 'var(--ink)' }} />
          <button type="submit" disabled={!q.trim()} style={{ width: 40, height: 40, borderRadius: 20, border: 'none', background: q.trim() ? 'var(--ink)' : 'transparent', display: 'grid', placeItems: 'center' }} aria-label="Send">{q.trim() ? <Icon n="arrowUp" s={18} c="var(--bg)" /> : <Icon n="mic" s={18} c="var(--ink2)" />}</button>
        </div>
      </form>
    </div>
  );
}

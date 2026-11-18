import { useState } from 'react';
import { store, useApp, uid } from '../store';
import { fmt, goalEta, ordinal, walletBalance, positions } from '../engine';
import { Icon } from '../ui/icons';
import { Card, Header, Row, Scroll, Btn, Field, Footer, Empty, Tile, Section, Toggle, toast, Pill } from '../ui/kit';
import { useNav } from '../nav';
import { useMoney } from './shared';
import { moveToGoal, withdrawFromGoal, pauseGoal } from '../services';

const COLORS = ['#185FA5', '#3A8566', '#3C3489', '#B8860B', '#D4537E'];

export function Save() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  const auto = s.goals.filter((g) => g.monthly > 0 && !g.pausedCycles);
  const nextDay = new Date(); nextDay.setMonth(nextDay.getMonth() + (new Date().getDate() >= s.payday ? 1 : 0)); nextDay.setDate(s.payday + 1);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 22px 0', flex: 'none' }}>
        <div style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>Save</div>
        <button onClick={() => nav.push('goalNew')} className="press" style={{ border: 'none', background: 'var(--ink)', color: 'var(--bg)', borderRadius: 20, padding: '8px 14px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}><Icon n="plus" s={15} />New capsule</button>
      </div>
      <Scroll style={{ paddingTop: 16 }}>
        <div className="label">Saved across {s.goals.length} capsule{s.goals.length === 1 ? '' : 's'}</div>
        <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', margin: '6px 0 4px' }}>{m(p.saved)}</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)' }}>Nothing ever saves you below your {fmt(s.user.floor)} floor.</div>

        {auto.length > 0 && <Card style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tile n="calendar" tone="teal" size={34} icon={16} radius={9} /><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Payday auto-save</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>Runs the day after salary lands · you'll see it the night before</div></div></div>
          <div style={{ marginTop: 12 }}>{auto.map((g) => <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '5px 0' }}><span style={{ color: 'var(--ink2)' }}>{g.name}</span><span className="mono">{fmt(g.monthly)}</span></div>)}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, paddingTop: 8, marginTop: 4, borderTop: '1px solid var(--border)' }}><span>Total each month</span><span className="mono">{fmt(auto.reduce((a, g) => a + g.monthly, 0))}</span></div>
        </Card>}

        <Section>Capsules</Section>
        {s.goals.length ? s.goals.map((g) => {
          const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
          const locked = g.lockedUntil && new Date(g.lockedUntil) > new Date();
          return (
            <Card key={g.id} onClick={() => nav.push('goal', { id: g.id })} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: g.color }} /><span style={{ fontSize: 16, fontWeight: 500 }}>{g.name}</span>{locked && <Icon n="lock" s={14} c="var(--ink3)" />}</div>
                <span className="mono" style={{ fontSize: 13, color: 'var(--ink3)' }}>{pct}%</span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: 'var(--input)', margin: '12px 0 10px' }}><div style={{ width: `${pct}%`, height: '100%', borderRadius: 3, background: g.color }} /></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span className="mono">{m(g.saved)} <span style={{ color: 'var(--ink3)' }}>of {fmt(g.target, { short: true })}</span></span>
                <span style={{ color: g.pausedCycles ? 'var(--amber)' : 'var(--ink3)' }}>{g.pausedCycles ? `Paused ${g.pausedCycles} cycle${g.pausedCycles > 1 ? 's' : ''}` : g.monthly ? `${fmt(g.monthly, { short: true })} on the ${ordinal(g.day)}` : 'No rule yet'}</span>
              </div>
            </Card>
          );
        }) : <Empty icon="target" title="No capsules yet" body="Open one for rent, school fees or an emergency buffer, set the rule and let it run." action={<Btn onClick={() => nav.push('goalNew')}>Open a capsule</Btn>} />}

        <Section>Savings rules</Section>
        <RuleRow title="Round-ups" body="Round every wallet spend up to the next ₦100" k="roundup" />
        <RuleRow title="Inflow sweep" body="Move 10% of money in to Emergency buffer" k="sweep" />
        <RuleRow title="₦500 every takeout" body="Each Food spend sends ₦500 to a capsule" k="takeout" />
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 10, lineHeight: 1.5 }}>Nahl proposes new rules from what it sees. Rules never run if they'd take you under your floor.</div>
      </Scroll>
    </div>
  );
}

const rules: Record<string, boolean> = {};
function RuleRow({ title, body, k }: { title: string; body: string; k: string }) {
  const [on, setOn] = useState(rules[k] ?? k === 'roundup');
  return <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{title}</div><div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 2 }}>{body}</div></div><Toggle on={on} onChange={(v) => { rules[k] = v; setOn(v); toast(`${title} ${v ? 'on' : 'off'}`); }} /></div>;
}

export function GoalDetail({ id }: { id: string }) {
  const s = useApp();
  const nav = useNav();
  const g = s.goals.find((x) => x.id === id);
  const [mode, setMode] = useState<'add' | 'take' | null>(null);
  const [amt, setAmt] = useState('');
  const [err, setErr] = useState('');
  if (!g) return <div style={{ flex: 1 }}><Header onBack={nav.back} /><Empty icon="target" title="Capsule closed" body="" /></div>;
  const eta = goalEta(g);
  const locked = g.lockedUntil && new Date(g.lockedUntil) > new Date();
  const v = Number(amt.replace(/\D/g, '')) * 100;
  const doIt = () => { setErr(''); try { if (mode === 'add') moveToGoal(g.id, v); else withdrawFromGoal(g.id, v); toast(mode === 'add' ? `${fmt(v)} saved to ${g.name}` : `${fmt(v)} back in your wallet`); setMode(null); setAmt(''); } catch (e: any) { setErr(e.message); } };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title={g.name} sub={locked ? `Vault · locked until ${new Date(g.lockedUntil!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Capsule'} onBack={nav.back} />
      <Scroll>
        <div className="mono" style={{ fontSize: 38, fontWeight: 500, letterSpacing: '-0.03em' }}>{fmt(g.saved)}</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)', marginTop: 4 }}>of {fmt(g.target)} · {Math.round((g.saved / g.target) * 100)}%</div>
        <div style={{ height: 8, borderRadius: 4, background: 'var(--input)', margin: '16px 0' }}><div style={{ width: `${Math.min(100, (g.saved / g.target) * 100)}%`, height: '100%', borderRadius: 4, background: g.color }} /></div>
        <Card>
          <Row title="Rule" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{g.monthly ? `${fmt(g.monthly)} on the ${ordinal(g.day)}` : 'None'}</span>} />
          <Row title="Finishes" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{eta.date ? eta.date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : 'Add a rule'}</span>} />
          {g.due && <Row title="Needed by" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{new Date(g.due).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>} />}
          <Row last title="Status" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14, color: g.pausedCycles ? 'var(--amber)' : 'var(--teal)' }}>{g.pausedCycles ? `Paused for ${g.pausedCycles} cycle${g.pausedCycles > 1 ? 's' : ''}` : 'Running'}</span>} />
        </Card>
        {mode ? <div style={{ marginTop: 22 }}>
          <Field label={mode === 'add' ? 'Move from wallet' : 'Move to wallet'} mono prefix="₦" value={amt ? Number(amt).toLocaleString('en-NG') : ''} onChange={(x) => setAmt(x.replace(/\D/g, ''))} placeholder="0" inputMode="numeric" autoFocus error={err} hint={mode === 'add' ? `${fmt(walletBalance(s.ledger))} in your wallet` : undefined} />
          <div style={{ display: 'flex', gap: 10 }}><Btn variant="light" onClick={() => setMode(null)}>Cancel</Btn><Btn disabled={!v} onClick={doIt}>{mode === 'add' ? 'Save' : 'Withdraw'}</Btn></div>
        </div> : <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <Btn icon="plus" onClick={() => setMode('add')} disabled={!s.wallet}>Add money</Btn>
          <Btn variant="light" onClick={() => setMode('take')} disabled={!!locked || !g.saved}>{locked ? 'Locked' : 'Withdraw'}</Btn>
        </div>}
        {g.monthly > 0 && <div style={{ marginTop: 12 }}>{g.pausedCycles ? <Btn variant="ghost" onClick={() => { pauseGoal(g.id, 0); toast('Rule resumed'); }}>Resume the rule</Btn> : <Btn variant="ghost" onClick={() => { pauseGoal(g.id, 1); toast('Paused for one cycle'); }}>Pause for one cycle</Btn>}</div>}
        {!locked && <div style={{ marginTop: 4 }}><Btn variant="ghost" onClick={() => { store.set((d) => { const x = d.goals.find((y) => y.id === g.id)!; x.lockedUntil = new Date(Date.now() + 90 * 86400_000).toISOString(); }); toast('Locked in a 90-day vault'); }}>Lock in a 90-day vault</Btn></div>}
      </Scroll>
    </div>
  );
}

export function GoalNew({ name = '', target: preset }: { name?: string; target?: number }) {
  const nav = useNav();
  const [n, setN] = useState(name);
  const [t, setT] = useState(preset ? String(preset) : '');
  const [mo, setMo] = useState('');
  const [day, setDay] = useState(2);
  const target = Number(t) * 100, monthly = Number(mo) * 100;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="New capsule" onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>{['Rent', 'School fees', 'Emergency buffer', 'Japa fund', 'Wedding'].map((x) => <Pill key={x} onClick={() => setN(x)}>{x}</Pill>)}</div>
        <Field label="Name" value={n} onChange={setN} placeholder="Rent 2027" big={false} />
        <Field label="Target" mono prefix="₦" value={t ? Number(t).toLocaleString('en-NG') : ''} onChange={(x) => setT(x.replace(/\D/g, ''))} placeholder="1,200,000" inputMode="numeric" big={false} />
        <Field label="Save every month (optional)" mono prefix="₦" value={mo ? Number(mo).toLocaleString('en-NG') : ''} onChange={(x) => setMo(x.replace(/\D/g, ''))} placeholder="45,000" inputMode="numeric" big={false}
          hint={monthly && target ? `Done in about ${Math.ceil(target / monthly)} months.` : undefined} />
        {monthly > 0 && <><div className="label" style={{ marginBottom: 10 }}>On the</div><div style={{ display: 'flex', gap: 8 }}>{[2, 15, 25, 28].map((d) => <Pill key={d} tone={day === d ? 'amber' : 'grey'} onClick={() => setDay(d)}>{ordinal(d)}</Pill>)}</div></>}
      </Scroll>
      <Footer><Btn disabled={!n || !target} onClick={() => {
        const id = uid('g');
        store.set((d) => {
          d.goals.push({ id, name: n, target, saved: 0, color: COLORS[d.goals.length % COLORS.length], monthly, day, pausedCycles: 0 });
          if (monthly) d.commitments.push({ id: uid('c'), name: `${n} transfer`, amount: monthly, day, kind: 'goal', goalId: id });
        });
        toast(`${n} opened`); nav.replace('goal', { id });
      }}>Open capsule</Btn></Footer>
    </div>
  );
}


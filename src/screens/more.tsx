import { useState } from 'react';
import { store, useApp } from '../store';
import { fmt, positions, tierOf, initials, dayLabel } from '../engine';
import { TIERS } from '../config';
import { Icon } from '../ui/icons';
import { Card, Header, Row, Scroll, Btn, Empty, Tile, Section, Toggle, toast, Pill } from '../ui/kit';
import { useNav } from '../nav';
import { useMoney } from './shared';
import { STEPS, stepDone, StepBvn, StepNin, StepEmail, StepAddress, StepProfile, StepBank, StepGoal, StepFace, StepFloor } from './onboarding';

// ---------------- Hive ----------------
export function Hive() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 22px 0', flex: 'none' }}><div style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>Hive</div></div>
      <Scroll style={{ paddingTop: 16 }}>
        <div className="label">Your share across circles</div>
        <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', margin: '6px 0 4px' }}>{m(p.hive)}</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5 }}>Ajo and esusu, with the trust written down. Contributions sit in escrow; the rotation and every on-time record are a matter of fact.</div>
        <Section>Circles</Section>
        {s.circles.length ? s.circles.map((c) => {
          const paid = c.members.filter((x) => x.paid).length;
          return (
            <Card key={c.id} onClick={() => nav.push('circle', { id: c.id })} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Tile n={c.kind === 'ajo' ? 'repeat' : 'target'} tone={c.kind === 'ajo' ? 'purple' : 'teal'} size={40} icon={18} radius={11} />
                <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>{c.name}</div><div style={{ fontSize: 13, color: 'var(--ink3)' }}>{c.kind === 'ajo' ? `Ajo · ${fmt(c.contribution)} monthly · you're ${c.position}${['th', 'st', 'nd', 'rd'][c.position ?? 0] ?? 'th'} in line` : `Group goal · ${fmt(c.target ?? 0, { short: true })}`}</div></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 13 }}>
                <span style={{ color: 'var(--ink2)' }}>{paid}/{c.members.length} paid this cycle</span>
                <span className="mono">{fmt(c.held)} in escrow</span>
              </div>
            </Card>
          );
        }) : <Empty icon="hive" title="No circles yet" body="Start an ajo or a group goal with people you already trust." />}
        <Card style={{ background: 'var(--input)', boxShadow: 'none', marginTop: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Coming next in this build</div>
          <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 4, lineHeight: 1.5 }}>Create and join circles, escrow via the wallet partner, and the Nahl group register. Circles here are demo data.</div>
        </Card>
      </Scroll>
    </div>
  );
}

export function CircleDetail({ id }: { id: string }) {
  const s = useApp();
  const nav = useNav();
  const c = s.circles.find((x) => x.id === id);
  if (!c) return <div style={{ flex: 1 }}><Header onBack={nav.back} /></div>;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title={c.name} sub={c.kind === 'ajo' ? 'Contribution circle' : 'Group goal'} onBack={nav.back} />
      <Scroll>
        <Card>
          <Row title="In escrow" right={fmt(c.held)} />
          <Row title="Your share" right={fmt(c.myShare)} />
          {c.kind === 'ajo' ? <Row last title="Next payout" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{c.nextPayout ? new Date(c.nextPayout).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—'}</span>} />
            : <Row last title="Target" right={`${fmt(c.target ?? 0)} · ${Math.round((c.held / (c.target ?? 1)) * 100)}%`} />}
        </Card>
        <Section>{c.kind === 'ajo' ? 'Rotation' : 'Contributors'}</Section>
        {c.members.map((x, i) => <Row key={x.name} last={i === c.members.length - 1} left={<div className="mono" style={{ width: 36, height: 36, borderRadius: 18, background: x.me ? 'var(--t-amber)' : 'var(--input)', color: x.me ? 'var(--amber)' : 'var(--ink2)', display: 'grid', placeItems: 'center', fontSize: 12 }}>{initials(x.name)}</div>}
          title={x.me ? `${x.name} (you)` : x.name} sub={c.kind === 'ajo' ? `Payout #${i + 1}` : undefined} right={<span style={{ fontFamily: 'var(--sans)', fontSize: 13, color: x.paid ? 'var(--teal)' : 'var(--red)' }}>{x.paid ? 'Paid' : 'Behind'}</span>} />)}
        <Card style={{ marginTop: 16, boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><Tile n="robot" tone="coral" size={26} icon={13} radius={13} /><div style={{ fontSize: 14, fontWeight: 500 }}>Nahl · group register</div></div>
          <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>{c.members.filter((x) => !x.paid).map((x) => x.name).join(', ') || 'Nobody'} {c.members.some((x) => !x.paid) ? `is behind this cycle. The rules give ${c.kind === 'ajo' ? '3 days before the payout moves' : 'until the month end'}.` : 'is behind. Everyone is current.'}</div>
        </Card>
      </Scroll>
    </div>
  );
}

// ---------------- Invest (parked: read-only) ----------------
export function Invest() {
  const s = useApp();
  const m = useMoney();
  const p = positions(s);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 22px 0', flex: 'none' }}><div style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em' }}>Invest</div></div>
      <Scroll style={{ paddingTop: 16 }}>
        <div className="label">Portfolio value</div>
        <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', margin: '6px 0 4px' }}>{m(p.invested)}</div>
        <div style={{ fontSize: 14, color: 'var(--ink2)' }}>NGX equities and funds</div>
        <Section>Holdings</Section>
        {s.holdings.length ? s.holdings.map((h, i) => {
          const val = Math.round(h.units * h.price), gain = val - h.cost;
          return <Row key={h.ticker} last={i === s.holdings.length - 1} left={<div className="mono" style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--t-blue)', color: 'var(--blue)', display: 'grid', placeItems: 'center', fontSize: 10.5 }}>{h.ticker.slice(0, 4)}</div>} title={h.name} sub={`${h.units} units · ₦${(h.price / 100).toFixed(2)}`} right={fmt(val)} rightSub={<span style={{ color: gain >= 0 ? 'var(--teal)' : 'var(--red)' }}>{fmt(gain, { sign: true })}</span>} />;
        }) : <Empty icon="invest" title="No holdings" body="Investing opens after Spend and Save." />}
        <Card style={{ background: 'var(--input)', boxShadow: 'none', marginTop: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Parked for this MVP</div>
          <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 4, lineHeight: 1.5 }}>Screener, order tickets with full cost, risk profile and rebalance come once a broker partner is signed. Holdings shown are demo data.</div>
        </Card>
      </Scroll>
    </div>
  );
}

// ---------------- Notifications ----------------
export function Notifications() {
  const s = useApp();
  const nav = useNav();
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Notifications" onBack={() => { store.set((d) => d.notes.forEach((n) => { n.read = true; })); nav.back(); }} />
      <Scroll>
        {s.notes.length ? s.notes.map((n, i) => (
          <div key={n.id} style={{ display: 'flex', gap: 12, padding: '14px 0', borderBottom: i < s.notes.length - 1 ? '1px solid var(--border)' : 'none' }}>
            <Tile n={n.tone === 'good' ? 'check' : n.tone === 'warn' ? 'alert' : 'bell'} tone={n.tone === 'good' ? 'teal' : n.tone === 'warn' ? 'red' : 'amber'} size={36} icon={16} radius={18} />
            <div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{n.title}</div>{!n.read && <span style={{ width: 7, height: 7, borderRadius: 4, background: 'var(--amber2)', marginTop: 7, flex: 'none' }} />}</div><div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 3, lineHeight: 1.45 }}>{n.body}</div><div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 4 }}>{dayLabel(n.date)}</div></div>
          </div>
        )) : <Empty icon="bell" title="All quiet" body="Nahl speaks up here before something breaks." />}
      </Scroll>
    </div>
  );
}

// ---------------- Settings ----------------
export function Settings() {
  const s = useApp();
  const nav = useNav();
  const t = tierOf(s.user);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Profile & settings" onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <div className="mono" style={{ width: 58, height: 58, borderRadius: 29, background: 'var(--t-amber)', color: 'var(--amber)', display: 'grid', placeItems: 'center', fontSize: 19 }}>{initials(s.user.name)}</div>
          <div><div style={{ fontSize: 18, fontWeight: 500 }}>{s.user.name || 'Add your name'}</div><div className="mono" style={{ fontSize: 13, color: 'var(--ink3)' }}>+234 {s.user.phone}</div></div>
        </div>
        <Card onClick={() => nav.push('kyc')}><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><div><div className="label">Account level</div><div style={{ fontSize: 16, fontWeight: 500, marginTop: 4 }}>{TIERS[t].name}</div><div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 2 }}>{TIERS[t].needs}</div></div><Icon n="chev" s={18} c="var(--ink3)" /></div></Card>
        <Section>Identity</Section>
        <Row title="BVN" right={s.user.bvn || <Pill tone="amber" onClick={() => nav.push('kyc', { step: 'bvn' })}>Verify</Pill>} />
        <Row title="NIN" right={s.user.nin || <Pill tone="amber" onClick={() => nav.push('kyc', { step: 'nin' })}>Verify</Pill>} />
        <Row title="Address" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 13, color: s.user.addressStatus === 'verified' ? 'var(--teal)' : 'var(--ink3)' }}>{s.user.addressStatus === 'none' ? 'Not added' : s.user.addressStatus === 'in_review' ? 'In review' : 'Verified'}</span>} onClick={() => nav.push('kyc', { step: 'address' })} />
        <Row last title="Email" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 13 }}>{s.user.email || 'Not added'}</span>} onClick={() => nav.push('kyc', { step: 'email' })} />
        <Section>Safety</Section>
        <Row title="Safety Floor" sub="The balance Nahl protects" right={fmt(s.user.floor)} onClick={() => nav.push('floor')} />
        <div style={{ display: 'flex', alignItems: 'center', padding: '13px 0', borderBottom: '1px solid var(--border)' }}><div style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>Face ID for payments</div><Toggle on={s.user.faceId} onChange={(v) => store.set((d) => { d.user.faceId = v; if (!d.user.pin) d.user.pin = '1234'; })} /></div>
        <div style={{ display: 'flex', alignItems: 'center', padding: '13px 0', borderBottom: '1px solid var(--border)' }}><div style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>Dark mode</div><Toggle on={s.dark} onChange={(v) => store.set((d) => { d.dark = v; })} /></div>
        <div style={{ display: 'flex', alignItems: 'center', padding: '13px 0' }}><div style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>Hide balances</div><Toggle on={s.hide} onChange={(v) => store.set((d) => { d.hide = v; })} /></div>
        <Section>Linked banks</Section>
        {s.accounts.map((a) => <Row key={a.id} title={a.name} sub={`View only · ••${a.accountNumber.slice(-4)}`} onClick={() => nav.push('bank', { id: a.id })} right={<Icon n="chev" s={16} c="var(--ink3)" />} />)}
        <Row last title="Link another bank" onClick={() => nav.push('linkBank')} right={<Icon n="plus" s={16} c="var(--ink3)" />} />
        <div style={{ marginTop: 24 }}><Btn variant="danger" onClick={() => { store.reset(); toast('Signed out'); }}>Sign out and reset</Btn></div>
        <div className="mono" style={{ textAlign: 'center', fontSize: 10.5, color: 'var(--ink3)', marginTop: 16, letterSpacing: '.08em' }}>SAVVY BEE MVP · RAILS: MOCK</div>
      </Scroll>
    </div>
  );
}

// ---------------- KYC centre (finish setup from inside the app) ----------------
const STEP_COMP: Record<string, any> = { bvn: StepBvn, nin: StepNin, email: StepEmail, address: StepAddress, profile: StepProfile, bank: StepBank, goal: StepGoal, face: StepFace };

export function Kyc({ step }: { step?: string }) {
  const s = useApp();
  const nav = useNav();
  const [cur, setCur] = useState<string | null>(step ?? null);
  if (cur) { const C = STEP_COMP[cur]; return <C onDone={() => { setCur(null); if (step) nav.back(); }} onSkip={() => (step ? nav.back() : setCur(null))} onBack={() => (step ? nav.back() : setCur(null))} />; }
  const t = tierOf(s.user);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Finish setting up" onBack={nav.back} />
      <Scroll>
        <Card style={{ marginBottom: 18 }}>
          <div className="label">You are on</div>
          <div style={{ fontSize: 20, fontWeight: 500, marginTop: 4 }}>{TIERS[t].name}</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 14 }}>{[1, 2, 3].map((k) => <div key={k} style={{ flex: 1, height: 5, borderRadius: 3, background: k <= t ? 'var(--gold-line)' : 'var(--border)' }} />)}</div>
          <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 12, lineHeight: 1.5 }}>
            {t === 0 && 'Verify your BVN or NIN to open your Savvy Bee Wallet and get an account number (Tier 1: send ₦50k a day, hold up to ₦300k).'}
            {t === 1 && 'Verify the other one of BVN and NIN for Tier 2: send ₦200k a day, hold up to ₦500k.'}
            {t === 2 && 'Add proof of address for Tier 3: send ₦5m a day, no balance cap.'}
            {t === 3 && 'Fully verified. Highest limits, no balance cap.'}
          </div>
        </Card>
        <div style={{ background: 'var(--card)', borderRadius: 18, padding: '2px 16px', boxShadow: 'inset 0 0 0 1px var(--border)' }}>
          {STEPS.map((x, i) => {
            const ok = stepDone(s, x.key);
            const review = x.key === 'address' && s.user.addressStatus === 'in_review';
            return <div key={x.key} className={ok ? '' : 'press'} onClick={() => !ok && setCur(x.key)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: i < 7 ? '1px solid var(--border)' : 'none' }}>
              <Tile n={ok ? 'check' : x.icon} tone={ok ? 'teal' : x.tone} size={36} icon={16} radius={10} />
              <div style={{ flex: 1, fontSize: 15.5, color: ok ? 'var(--ink2)' : 'var(--ink)' }}>{x.label}</div>
              <div className="mono" style={{ fontSize: 12, color: review ? 'var(--amber)' : ok ? 'var(--teal)' : 'var(--ink3)' }}>{review ? 'In review' : ok ? 'Done' : x.time}</div>
            </div>;
          })}
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 14, lineHeight: 1.5 }}>Limits follow the CBN three-tier KYC framework. Final figures come from the account-issuing partner.</div>
      </Scroll>
    </div>
  );
}

export function FloorScreen() {
  const nav = useNav();
  return <StepFloor inApp onDone={() => { toast('Safety Floor saved'); nav.back(); }} onSkip={nav.back} onBack={nav.back} />;
}

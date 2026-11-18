// Circles and the Hive's trust layer: Group preview, Circle Join (4 steps), Savvy Circle, Cycle States,
// Group decision, Compound loop, Invite, Nahl Group Register, Trust & escrow, stress preview.
import { useState } from 'react';
import { store, useApp } from '../store';
import { fmt } from '../engine';
import { Icon, BeeMark } from '../ui/icons';
import { Card, Tile, Btn, Footer, Scroll, toast, Sheet } from '../ui/kit';
import { NavHeader, IconBtn, Seg, Chips, NahlCard, PillBtn, Label, ListCard, LRow, Stat, Progress, Avatar, AvatarStack, Tag, Info, Dark, Table, RadioCard, Segs, Legend } from '../ui/kit2';
import { useNav } from '../nav';
import { AskBar, useDone, Approve } from './shared';
import { AUDIT_LOG, MARKET } from '../data/demo';

const Sun = () => { const s = useApp(); return <IconBtn icon={s.dark ? 'moon' : 'sun'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const Page = ({ children }: { children: React.ReactNode }) => <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{children}</div>;
const HexTile = ({ size = 52 }: { size?: number }) => <div style={{ width: size, height: size, borderRadius: size * 0.27, background: 'var(--t-amber)', display: 'grid', placeItems: 'center', flex: 'none' }}><BeeMark s={size * 0.5} /></div>;

// ---------------------------------------------------------------- 20 Group preview
export function GroupPreview({ id = 'yaba' }: { id?: string }) {
  const nav = useNav();
  const g = MARKET.find((x) => x.id === id) ?? MARKET[0];
  const hist = [1, 1, 1, 1, 0.7, 1, 1, 1, 1, 0.75, 1, 1, 1, 1];
  return (
    <Page>
      <NavHeader title="Group preview" onBack={nav.back} right={<IconBtn icon="userPlus" onClick={() => nav.push('invite', { name: g.name })} />} />
      <Scroll>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <HexTile />
          <div><div style={{ fontSize: 19, fontWeight: 500 }}>{g.name}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>Rotating savings · semi-private · est. 2023</div><div style={{ display: 'flex', gap: 6, marginTop: 6 }}><Tag tone="teal">{g.ontime}</Tag><Tag tone="amber">{g.spots}</Tag></div></div>
        </div>
        <div style={{ marginTop: 16 }}><NahlCard title="Nahl's read">Well-run, low default history, escrow-backed. Suits a steady saver. ₦50k/week fits your cash flow, but it's your tightest commitment yet, so I'd watch your floor in slow weeks.</NahlCard></div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Stat value="94%" label="On-time rate, all members" tone="var(--teal)" /><Stat value="0" label="Defaults in 14 cycles" /><Stat value="10" label="Members · escrow-held" /></div>
        <Label>The rules, up front</Label>
        <Table rows={[['Contribution', '₦50,000 / week'], ['Members', '10'], ['Each payout', '₦500,000'], ['Payout order', 'Fixed rotation'], ['If someone misses', 'Escrow buffer + replace']]} />
        <Label>Contribution history</Label>
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 70 }}>{hist.map((h, i) => <div key={i} style={{ flex: 1, height: `${h * 100}%`, borderRadius: 3, background: h < 1 ? '#B8860B' : 'var(--teal)' }} />)}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink3)', marginTop: 10 }}><span>14 cycles completed · ₦2.24M paid out</span><span><span style={{ color: 'var(--teal)' }}>■</span> on-time <span style={{ color: '#B8860B' }}>■</span> late</span></div>
        </Card>
        <Label>Governance</Label>
        {[['user', '<b>Admin:</b> Bisi O. coordinates, but cannot move funds. Escrow does that automatically.'], ['check', '<b>Decisions:</b> rule changes need a 7-of-10 vote, recorded to the shared audit log.'], ['scale', '<b>Disputes:</b> Nahl mediates first; unresolved cases follow the pre-agreed arbitration rule.']].map(([i, t]) => (
          <Card key={i} style={{ marginBottom: 8, display: 'flex', gap: 12 }}><Icon n={i} s={17} c="var(--blue)" style={{ marginTop: 2 }} /><div style={{ fontSize: 13.5, lineHeight: 1.5 }} dangerouslySetInnerHTML={{ __html: t.replace(/<b>/g, '<b style="font-weight:500">') }} /></Card>
        ))}
      </Scroll>
      <Footer><Btn onClick={() => nav.push('join', { id })}>Request to join</Btn></Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- 24 Circle Join (4 steps)
export function CircleJoin({ id = 'yaba' }: { id?: string }) {
  const nav = useNav();
  const s = useApp();
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [agree, setAgree] = useState(false);
  const [approve, setApprove] = useState(false);
  const g = MARKET.find((x) => x.id === id) ?? MARKET[0];
  const done = step === 4;
  return (
    <Page>
      <NavHeader title="Join circle" onBack={() => (step && !done ? setStep(step - 1) : nav.back())} close={!step || done} right={<Sun />} />
      <Scroll>
        <Dark style={{ padding: 18 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ fontSize: 11, background: '#3A3835', borderRadius: 12, padding: '3px 9px' }}><Icon n="shield" s={11} c="#fff" /> PayRep escrow</span><span style={{ fontSize: 11.5, color: '#9C9A95' }}>Ada invited you</span></div>
          <div style={{ fontSize: 19, fontWeight: 500, margin: '10px 0 12px' }}>{g.name}</div>
          <div style={{ display: 'flex', gap: 18 }}>{[['₦50k', 'per week'], ['10', 'members'], ['₦500k', 'each payout']].map(([a, b]) => <div key={b}><div className="mono" style={{ fontSize: 16 }}>{a}</div><div style={{ fontSize: 10.5, color: '#9C9A95' }}>{b}</div></div>)}</div>
        </Dark>
        <div style={{ display: 'flex', gap: 6, margin: '16px 0' }}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? 'var(--gold-line)' : 'var(--border)' }} />)}</div>
        {step === 0 && <>
          <div style={{ fontSize: 20, fontWeight: 500 }}>The terms, in full</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>A circle is a real commitment. Here's exactly what you're agreeing to before anything is signed.</div>
          <Table rows={[['You contribute', '₦50,000 / week'], ['For', '10 weeks'], ['Your payout position', '#7 of 10', 'var(--amber)'], ['Your payout lands', 'Week 7 · ₦500,000', 'var(--teal)'], ['Total you pay in', '₦500,000']]} />
          <div style={{ marginTop: 12 }}><Info icon="shield">Every naira sits in a <b style={{ fontWeight: 500 }}>regulated PayRep escrow</b>, not an organiser's personal account. No one can run off with the pool.</Info></div>
        </>}
        {step === 1 && <>
          <div style={{ fontSize: 20, fontWeight: 500 }}>Your Safety Floor check</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>Nahl runs your next ten weeks with this circle in them before you commit.</div>
          <Card><div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: 14 }}>Lowest balance in 10 weeks</span><span className="mono" style={{ color: 'var(--teal)' }}>₦212,000</span></div><div style={{ margin: '10px 0 6px' }}><Progress pct={72} color="var(--teal)" h={5} /></div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Your floor is {fmt(s.user.floor)}. You stay {fmt(21_200_000 - s.user.floor, { short: true })} above it in the tightest week.</div></Card>
          <div style={{ marginTop: 12 }}><NahlCard tag="Passed" tagTone="teal">You can carry this. Week 4 is your tightest because rent lands the same week; I'll remind you two days before.</NahlCard></div>
        </>}
        {step === 2 && <>
          <div style={{ fontSize: 20, fontWeight: 500 }}>How you'll pay</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>Contributions come from your Savvy Bee Wallet into escrow every Friday.</div>
          <RadioCard on={auto} title="Auto-pay each cycle" sub="Never miss one. Skips automatically if it would breach your floor, and tells you." onClick={() => setAuto(true)} right="Recommended" />
          <RadioCard on={!auto} title="I'll pay manually" sub="We remind you two days before each cycle closes" onClick={() => setAuto(false)} />
        </>}
        {step === 3 && <>
          <div style={{ fontSize: 20, fontWeight: 500 }}>Sign the circle</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, margin: '6px 0 14px' }}>Your signature goes on the shared audit log. Members see that you joined, never your balance.</div>
          <Table rows={[['First contribution', 'This Friday · ₦50,000'], ['Payment', auto ? 'Auto-pay from wallet' : 'Manual'], ['Escrow', 'PayRep MFB'], ['Exit rule', 'Only with a vetted replacement']]} />
          <div className="press" onClick={() => setAgree(!agree)} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, fontSize: 13.5, lineHeight: 1.45 }}><div style={{ width: 20, height: 20, borderRadius: 6, boxShadow: 'inset 0 0 0 1.5px var(--ink)', background: agree ? 'var(--ink)' : 'transparent', display: 'grid', placeItems: 'center', flex: 'none' }}>{agree && <Icon n="check" s={13} c="var(--bg)" w={2.5} />}</div>I agree to the circle rules, including the escrow buffer and replacement rule if I miss.</div>
        </>}
        {done && <div style={{ textAlign: 'center', padding: '20px 0' }}><div style={{ width: 64, height: 64, borderRadius: 32, background: 'var(--t-teal)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n="check" s={30} c="var(--teal)" w={2} /></div><div style={{ fontSize: 22, fontWeight: 500, marginTop: 16 }}>You're in</div><div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 8 }}>Bisi will confirm your seat. Your first ₦50,000 goes into escrow on Friday; your payout lands in week 7.</div></div>}
      </Scroll>
      <Footer>
        {step < 3 && <Btn onClick={() => setStep(step + 1)}>Continue</Btn>}
        {step === 3 && <Btn icon="lock" disabled={!agree} onClick={() => setApprove(true)}>Sign · Face ID</Btn>}
        {done && <Btn onClick={() => nav.replace('circle')}>Open the circle</Btn>}
      </Footer>
      <Approve open={approve} onClose={() => setApprove(false)} onOk={() => { setApprove(false); setStep(4); }} title={`Join ${g.name}`} />
    </Page>
  );
}

// ---------------------------------------------------------------- 25 Savvy Circle
const ROT = ['BK', 'ID', 'CN', 'You', 'FB', 'KE', 'SA', 'TA'];
const PAID = [['Bola K.', '100% on-time', true], ['Chidi N.', '96% on-time', true], ['You (Ope)', '100% on-time', false], ['Tunde A.', '88% on-time', false]] as const;
export function SavvyCircle() {
  const nav = useNav();
  const [pay, setPay] = useState(false);
  const [paid, setPaid] = useDone('circle-paid-4');
  const [miss, setMiss] = useState(false);
  return (
    <Page>
      <NavHeader title="Lagos Devs Ajo" onBack={nav.back} right={<><Sun /><IconBtn icon="plus" onClick={() => nav.push('invite', { name: 'Lagos Devs Ajo' })} /></>} />
      <Scroll>
        <Dark>
          <div style={{ display: 'flex', gap: 8 }}><span style={{ fontSize: 11, background: '#3A3835', borderRadius: 12, padding: '3px 9px' }}>Regulated escrow</span><span style={{ fontSize: 11, background: '#3A3835', borderRadius: 12, padding: '3px 9px' }}>Cycle 4 of 8</span></div>
          <div style={{ fontSize: 20, fontWeight: 500, margin: '12px 0' }}>Lagos Devs Ajo</div>
          <div style={{ display: 'flex', gap: 22 }}>{[['₦20k', 'per week'], ['8', 'members'], ['₦160k', 'each payout']].map(([a, b]) => <div key={b}><div className="mono" style={{ fontSize: 18 }}>{a}</div><div style={{ fontSize: 10.5, color: '#9C9A95' }}>{b}</div></div>)}</div>
        </Dark>
        <Label right={<span style={{ fontSize: 12.5, color: 'var(--ink2)' }}>You're #4</span>}>Payout rotation</Label>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {ROT.map((r, i) => { const st = i < 3 ? 'paid' : i === 3 ? 'you' : 'next'; const c = st === 'paid' ? 'var(--teal)' : st === 'you' ? 'var(--coral)' : 'var(--border)'; return (
            <div key={r} style={{ textAlign: 'center' }}><svg width="34" height="34" viewBox="0 0 24 24"><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" fill={st === 'you' ? 'var(--t-coral)' : st === 'paid' ? 'var(--t-teal)' : 'var(--card)'} stroke={c} strokeWidth="1.3" /><text x="12" y="14.5" textAnchor="middle" fontSize="6.5" fill={st === 'next' ? 'var(--ink3)' : c} fontFamily="monospace">{r}</text></svg><div style={{ width: 5, height: 5, borderRadius: 3, background: st === 'next' ? 'var(--border)' : c, margin: '4px auto 0' }} /></div>); })}
        </div>
        <Legend items={[['Paid out', 'var(--teal)'], ['This cycle', '#B8860B'], ['You', 'var(--coral)']]} />
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <Card pad={14} style={{ flex: 1 }}><div className="label" style={{ fontSize: 10 }}>Your payout</div><div style={{ fontSize: 20, fontWeight: 500, marginTop: 4 }}>Apr 12</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>in 4 weeks · ₦160,000</div></Card>
          <Card pad={14} style={{ flex: 1 }}><div className="label" style={{ fontSize: 10 }}>You've paid</div><div className="mono" style={{ fontSize: 20, fontWeight: 500, marginTop: 4 }}>₦{paid ? '80,000' : '60,000'}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{paid ? 4 : 3} of 8 cycles</div></Card>
        </div>
        <Label right={<span style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{paid ? 3 : 2} of 8</span>}>This cycle · who's paid</Label>
        <ListCard>{PAID.map(([n, r, p], i) => { const isPaid = p || (n.startsWith('You') && paid); return <LRow key={n} left={<Avatar name={n} size={34} />} title={n} sub={r} right={<span style={{ fontFamily: 'var(--sans)', fontSize: 12, padding: '3px 10px', borderRadius: 12, background: isPaid ? 'var(--t-teal)' : 'var(--input)', color: isPaid ? 'var(--teal)' : 'var(--ink3)' }}>{isPaid ? 'Paid' : 'Pending'}</span>} last={i === PAID.length - 1} />; })}</ListCard>
        <Label>Circle health & trust</Label>
        <Card style={{ marginBottom: 8, display: 'flex', gap: 12 }}><Tile n="data" tone="teal" size={34} icon={15} radius={10} /><div><div style={{ fontSize: 14.5, fontWeight: 500 }}>94% on-time across the circle</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Aggregate only, no member's private record is shown</div></div></Card>
        <Card style={{ marginBottom: 8 }} onClick={() => setMiss(!miss)}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Tile n="doc" tone="blue" size={34} icon={15} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>What happens if someone misses</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Agreed by everyone when the circle started</div></div><Icon n={miss ? 'down' : 'chev'} s={15} c="var(--ink3)" /></div>
          {miss && <div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 12 }}>1. A 48-hour grace window, no penalty.<br />2. If unpaid, the escrow buffer covers the gap so the payout is whole.<br />3. The member owes the buffer, not the person being paid.<br />4. Two misses in a row opens a vetted replacement from the waitlist.</div>}
        </Card>
        <Card onClick={() => nav.push('stress')} style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Tile n="invest" tone="amber" size={34} icon={15} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>Run a stress preview</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>See what a default would do, before it happens</div></div><Icon n="chev" s={15} c="var(--ink3)" /></Card>
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}><Btn variant="light" onClick={() => nav.push('cycle')}>Cycle 4 states</Btn><Btn variant="light" onClick={() => nav.push('decision')}>Open vote</Btn></div>
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}><Btn variant="light" icon="chat" onClick={() => nav.push('register')}>Group chat</Btn><Btn variant="light" icon="shield" onClick={() => nav.push('trust')}>Escrow</Btn></div>
      </Scroll>
      <Footer><Btn disabled={paid} onClick={() => setPay(true)}>{paid ? 'Paid for cycle 4' : 'Pay this cycle · ₦20,000'}</Btn></Footer>
      <Approve open={pay} onClose={() => setPay(false)} onOk={() => { setPay(false); setPaid('₦20,000 paid into escrow for cycle 4'); }} title="Lagos Devs Ajo · cycle 4" amount="₦20,000" />
    </Page>
  );
}

// ---------------------------------------------------------------- 26 Cycle states
type CS = 'Due' | 'Contributed' | 'All in' | 'Payout day' | 'Missed' | 'Default' | 'Exit' | 'Replaced';
export function CycleStates() {
  const nav = useNav();
  const [st, setSt] = useState<CS>('Due');
  const [approve, setApprove] = useState(false);
  const inCount: Record<CS, number> = { Due: 6, Contributed: 7, 'All in': 10, 'Payout day': 10, Missed: 6, Default: 10, Exit: 7, Replaced: 7 };
  const n = inCount[st];
  const red = st === 'Missed' || st === 'Default';
  const H: Record<CS, { icon: string; tone: string; t: string; b: string; tag: string; tagTone?: string; nahl: string; cta: [string, () => void][]; disabled?: boolean }> = {
    Due: { icon: 'clock', tone: 'amber', t: 'Your ₦50,000 is due', b: 'Contribution for cycle 4 closes in 2 days. Pays into escrow, not to a person.', tag: 'Watching your floor', nahl: 'You can comfortably cover this now, and it leaves your buffer untouched. Want me to auto-pay future cycles so you never miss one?', cta: [['🔒 Pay ₦50,000 · Face ID', () => setApprove(true)]] },
    Contributed: { icon: 'check', tone: 'teal', t: "You're paid up for cycle 4", b: "Waiting on 3 more members. You'll be notified the moment the pool is complete.", tag: 'On track', tagTone: 'teal', nahl: "Nicely early. Bola and Chidi are in; I've nudged the last three gently. Nothing more for you to do this cycle.", cta: [['Waiting on 3 members', () => {}]], disabled: true },
    'All in': { icon: 'box', tone: 'blue', t: 'All 10 are in, ₦500k ready', b: 'The full pool is escrowed and verified. This cycle pays out to you.', tag: 'Neutral organiser', tagTone: 'grey', nahl: "Everyone contributed on time. The escrow is complete and reconciled, so I'll release the ₦500,000 to you now.", cta: [['Release payout to me', () => setSt('Payout day')]] },
    'Payout day': { icon: 'arrowDown', tone: 'teal', t: "Payout day, it's yours", b: 'Your ₦500,000 has landed in your Savvy Bee wallet. Cycle 5 begins next week.', tag: 'Compound loop', tagTone: 'grey', nahl: 'Congratulations. Want me to split this the smart way, topping up your emergency buffer and moving the rest to your Invest plan?', cta: [['Next cycle', () => setSt('Due')], ['Put it to work', () => nav.push('loop')]] },
    Missed: { icon: 'alert', tone: 'amber', t: 'Musa missed this cycle', b: "He's in a 48-hour grace window. No penalty yet, and your payout is not at risk.", tag: 'Protecting everyone', tagTone: 'grey', nahl: "Musa's cash flow dipped this week, so I've reached out privately with a catch-up plan. If he can't clear it in 48h, the escrow buffer steps in automatically. You stay whole either way.", cta: [['Nudge Musa', () => toast('Gentle nudge sent to Musa')], ['See what happens next', () => setSt('Default')]] },
    Default: { icon: 'shield', tone: 'teal', t: 'Handled, buffer covered it', b: "Musa didn't clear the grace window, so the pre-agreed rules kicked in transparently.", tag: 'Rule-keeper', tagTone: 'grey', nahl: "Per the rules everyone agreed at the start, the escrow buffer paid Musa's ₦50k. Your payout is the full ₦500k. Musa now owes the buffer, and I've opened a replacement if he exits.", cta: [['Collect full ₦500,000', () => setSt('Payout day')]] },
    Exit: { icon: 'exit', tone: 'coral', t: 'Musa wants to exit mid-circle', b: "A ROSCA is a commitment, but people's lives change. Here's the fair path, by the rules.", tag: 'Neutral mediator', tagTone: 'grey', nahl: "Musa has already been paid in cycle 2, so he still owes 6 contributions. The rules let him exit only if a vetted replacement takes his seat and his obligation. I've found one on the waitlist; nobody is left exposed.", cta: [['View the rule', () => nav.push('trust')], ['Bring in a replacement', () => setSt('Replaced')]] },
    Replaced: { icon: 'hive', tone: 'teal', t: 'Gozie stepped in cleanly', b: "The replacement took Musa's seat, position and obligation. The circle never broke stride.", tag: 'Rule-keeper', tagTone: 'grey', nahl: "Gozie is a vetted member from the marketplace (96% on-time) and has accepted Musa's exact terms. Everyone's payout schedule is unchanged. Reliability signals are updated privately, never shown publicly.", cta: [['Continue the circle', () => nav.back()]] },
  };
  const h = H[st];
  return (
    <Page>
      <NavHeader title="Cycle 4 of 8" sub="Lagos Devs Ajo · your turn to be paid" onBack={nav.back} right={<Sun />} />
      <Scroll>
        <Chips options={['Due', 'Contributed', 'All in', 'Payout day', 'Missed', 'Default', 'Exit', 'Replaced'] as CS[]} value={st} onChange={setSt} />
        <Card style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><div className="label">This cycle · who's paid</div><span style={{ fontSize: 12.5, fontWeight: 500 }}>{st === 'Default' ? '9 paid · 1 covered' : `${n} of 10 in`}</span></div>
          <div style={{ display: 'flex', gap: 4, margin: '12px 0' }}>{Array.from({ length: 10 }, (_, i) => <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: red && i === 9 ? 'var(--red)' : i < n ? 'var(--teal)' : 'var(--input)' }} />)}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink2)', borderTop: '1px solid var(--border)', paddingTop: 10 }}><Avatar name="You" size={22} />Paid out to <b style={{ fontWeight: 500, color: 'var(--ink)' }}>You (Ope)</b> this cycle · ₦500,000</div>
        </Card>
        <Card style={{ marginTop: 12, textAlign: 'center', padding: '24px 18px', position: 'relative', overflow: 'hidden' }}>
          {st === 'Payout day' && <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>{Array.from({ length: 14 }, (_, i) => <span key={i} style={{ position: 'absolute', left: `${(i * 37) % 100}%`, top: `${(i * 23) % 30}%`, width: 6, height: 3, borderRadius: 1, background: ['#D4537E', '#185FA5', '#B8860B', '#0D7A5F'][i % 4], transform: `rotate(${i * 40}deg)` }} />)}</div>}
          <div style={{ display: 'flex', justifyContent: 'center' }}><Tile n={h.icon} tone={h.tone} size={54} icon={24} radius={27} /></div>
          <div style={{ fontSize: 19, fontWeight: 500, marginTop: 14 }}>{h.t}</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.5, marginTop: 6 }}>{h.b}</div>
          {st === 'Due' && <div style={{ marginTop: 14, textAlign: 'left' }}><Info tone="teal" icon="shield"><b style={{ fontWeight: 500, color: 'var(--teal)' }}>Floor protected:</b> paying ₦50k this week still leaves your emergency buffer fully intact.</Info></div>}
          {st === 'Payout day' && <div className="mono" style={{ fontSize: 32, fontWeight: 500, color: 'var(--teal)', marginTop: 14 }}>+₦500,000</div>}
          {st === 'Default' && <div style={{ background: 'var(--input)', borderRadius: 12, padding: 12, marginTop: 14, textAlign: 'left' }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>Musa's ₦50k gap</span><span style={{ color: 'var(--teal)' }}>Fully covered</span></div><div style={{ margin: '8px 0' }}><Progress pct={100} color="var(--teal)" h={5} /></div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Escrow buffer paid the ₦50k so your payout is still the full ₦500k. Musa owes the buffer, not you.</div></div>}
          {st === 'Replaced' && <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, background: 'var(--input)', borderRadius: 12, padding: 14, marginTop: 14 }}><div style={{ opacity: 0.5, textAlign: 'center' }}><Avatar name="Musa I" size={34} /><div style={{ fontSize: 11, marginTop: 4 }}>Musa · left</div></div><Icon n="swap" s={18} c="var(--ink3)" /><div style={{ textAlign: 'center' }}><Avatar name="Gozie O" size={34} tone="teal" /><div style={{ fontSize: 11, marginTop: 4 }}>Gozie · vetted</div></div></div>}
        </Card>
        <div style={{ marginTop: 12 }}><NahlCard tag={h.tag} tagTone={h.tagTone ?? 'grey'}>{h.nahl}</NahlCard></div>
      </Scroll>
      <Footer>
        <div style={{ display: 'flex', gap: 10 }}>{h.cta.map(([l, fn], i) => <Btn key={l} disabled={h.disabled} variant={h.cta.length > 1 && i === 0 ? 'light' : 'primary'} onClick={fn} style={h.cta.length > 1 && i === 0 ? { flex: '0 0 40%' } : undefined}>{l}</Btn>)}</div>
      </Footer>
      <Approve open={approve} onClose={() => setApprove(false)} onOk={() => { setApprove(false); setSt('Contributed'); }} title="Cycle 4 contribution" amount="₦50,000" />
    </Page>
  );
}

// ---------------------------------------------------------------- 21 Group decision
export function GroupDecision() {
  const nav = useNav();
  const [pick, setPick] = useState<number | null>(null);
  const [voted, setVoted] = useDone('vote-cycle4');
  const [why, setWhy] = useState(false);
  const [priv, setPriv] = useState(false);
  const paths = [
    { t: 'Pay Chidi this cycle', sub: 'Follow the rotation: ₦160k goes to Chidi now, as agreed. No rule change.', imp: [['CN', 'Chidi makes rent on time', 'var(--teal)'], ['BK', 'Bola loses the market upside he wanted', '#B8860B'], ['OO', 'You stay on track for your May payout', 'var(--teal)']] },
    { t: 'Invest the ₦160k pot', sub: 'Skip this payout, put the pot in the NGX club. Potential upside, but breaks the rotation.', imp: [['CN', "Chidi can't make rent, hit hardest", 'var(--red)'], ['BK', 'Bola gets the growth he proposed', 'var(--teal)'], ['OO', 'Your payout slips ~5 weeks', '#B8860B']] },
  ];
  const votes = [3 + (voted && pick === 0 ? 1 : 0), 2 + (voted && pick === 1 ? 1 : 0), 3 - (voted ? 1 : 0)];
  return (
    <Page>
      <NavHeader title="Group decision" sub="Lagos Devs Ajo · you: contributor" onBack={nav.back} right={<Sun />} />
      <Scroll>
        <Card>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Tag tone="purple">Proposal</Tag><span style={{ fontSize: 12, color: 'var(--ink3)' }}>closes in 2 days</span></div>
          <div style={{ fontSize: 17, fontWeight: 500, lineHeight: 1.35, margin: '10px 0' }}>Invest cycle 4's ₦160k pot in the NGX club instead of paying it out?</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5, color: 'var(--ink3)' }}><Avatar name="Bola K" size={22} />Raised by Bola K. · admin</div>
        </Card>
        <div style={{ marginTop: 12 }}><NahlCard tag="Neutral mediator" tagTone="grey">I won't pick a side. Here's what each choice does and who it touches. Chidi's next to be paid and has rent due this week, so this decision lands hardest on him.</NahlCard></div>
        <Label>The two paths</Label>
        {paths.map((p, i) => (
          <Card key={p.t} onClick={() => !voted && setPick(i)} style={{ marginBottom: 10, boxShadow: `inset 0 0 0 ${pick === i ? 1.5 : 1}px ${pick === i ? 'var(--ink)' : 'var(--border)'}` }}>
            <div style={{ display: 'flex', gap: 10 }}><div style={{ width: 20, height: 20, borderRadius: 10, boxShadow: `inset 0 0 0 1.5px ${pick === i ? 'var(--ink)' : 'var(--ink3)'}`, display: 'grid', placeItems: 'center', flex: 'none', marginTop: 2 }}>{pick === i && <div style={{ width: 10, height: 10, borderRadius: 5, background: 'var(--ink)' }} />}</div><div><div style={{ fontSize: 15, fontWeight: 500 }}>{p.t}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', lineHeight: 1.45, marginTop: 2 }}>{p.sub}</div></div></div>
            <div style={{ marginTop: 10, borderTop: '1px solid var(--border)', paddingTop: 6 }}>{p.imp.map(([a, t, c]) => <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', fontSize: 12.5 }}><Avatar name={a === 'OO' ? 'You' : a.split('').join(' ')} size={20} /><span style={{ flex: 1, color: 'var(--ink2)' }}>{t}</span><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} /></div>)}</div>
          </Card>
        ))}
        <Card onClick={() => setWhy(!why)}><div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}><Icon n="bulb" s={16} c="var(--amber)" /><span style={{ flex: 1 }}>Show Nahl's reasoning</span><Icon n={why ? 'down' : 'chev'} s={14} c="var(--ink3)" /></div>
          {why && <div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 10 }}>The circle's rules treat the rotation as a promise: changing who gets paid needs everyone's agreement (8 of 8). Paying out needs no rule change. I weighed each member's next 30 days of cash flow; only Chidi's breaks under the invest path. I don't share anyone's numbers, only the effect on them.</div>}</Card>
        <Label>Where the group stands</Label>
        <Card>
          {[['Pay out (rotation)', votes[0], 'var(--teal)'], ['Invest the pot', votes[1], 'var(--red)'], ['Yet to vote', votes[2], 'var(--ink3)']].map(([l, v, c]) => <div key={l as string} style={{ marginBottom: 12 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span>{l}</span><span style={{ color: c as string }}>{v} votes</span></div><div style={{ marginTop: 6 }}><Progress pct={((v as number) / 8) * 100} color={c as string} h={4} /></div></div>)}
          <div style={{ display: 'flex', gap: 8, fontSize: 12, color: 'var(--ink3)', lineHeight: 1.5 }}><Icon n="clock" s={14} />No consensus yet, {votes[2]} still to vote. Pay-out is leading, and it needs no rule change. Invest would require all 8 to agree.</div>
        </Card>
      </Scroll>
      <Footer><div style={{ display: 'flex', gap: 10 }}><Btn variant="light" icon="lock" style={{ flex: '0 0 42%' }} onClick={() => setPriv(true)}>Ask privately</Btn><Btn disabled={pick === null || voted} onClick={() => setVoted(`Vote recorded to the audit log: ${paths[pick!].t}`)}>{voted ? 'Voted' : pick === null ? 'Pick a path to vote' : 'Cast my vote'}</Btn></div></Footer>
      <Sheet open={priv} onClose={() => setPriv(false)} title="Nahl, privately">
        <Info tone="coral" icon="lock">Only you see this. The circle never sees a word.</Info>
        <div style={{ fontSize: 14.5, lineHeight: 1.55, marginTop: 14 }}>For you specifically, either path keeps your floor safe. Paying out keeps your May payout on schedule; investing delays it about 5 weeks but your share of any upside is roughly ₦9k. If you value the circle holding together, the rotation is the kinder vote.</div>
        <div style={{ marginTop: 16 }}><Btn variant="light" onClick={() => { setPriv(false); nav.push('register', { priv: true }); }}>Keep talking privately</Btn></div>
      </Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- 27 Compound loop
export function CompoundLoop() {
  const nav = useNav();
  const [promoted, setPromoted] = useDone('japan-promote');
  const [split, setSplit] = useDone('payout-split');
  const [adj, setAdj] = useState(false);
  const [a, setA] = useState([70, 60, 30]);
  return (
    <Page>
      <NavHeader title="The compound loop" onBack={nav.back} right={<Sun />} />
      <Scroll>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, background: 'var(--t-amber)', borderRadius: 14, padding: 14, textAlign: 'center' }}><Icon n="box" s={20} c="var(--amber)" /><div style={{ fontSize: 14, fontWeight: 500, marginTop: 8 }}>Your money</div><div style={{ fontSize: 11, color: 'var(--ink3)' }}>Save · Spend · Invest</div></div>
            <Icon n="swap" s={20} c="var(--blue)" />
            <div style={{ flex: 1, background: 'var(--t-coral)', borderRadius: 14, padding: 14, textAlign: 'center' }}><Icon n="hive" s={20} c="var(--coral)" /><div style={{ fontSize: 14, fontWeight: 500, marginTop: 8 }}>The Hive</div><div style={{ fontSize: 11, color: 'var(--ink3)' }}>Goals · Circles</div></div>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink2)', textAlign: 'center', lineHeight: 1.5, marginTop: 12 }}>Goals flow out to the group. Payouts flow back in. Nahl keeps both sides honest: one financial life, not two.</div>
        </Card>
        <Label>Turn a solo goal into a group one</Label>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div style={{ width: 44, height: 44, borderRadius: 22, boxShadow: 'inset 0 0 0 4px var(--input)', position: 'relative' }}><svg width="44" height="44" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}><circle cx="22" cy="22" r="20" stroke="#B8860B" strokeWidth="4" fill="none" strokeDasharray={`${0.3 * 125.6} 125.6`} strokeLinecap="round" /></svg></div><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Japan Trip capsule</div><div className="mono" style={{ fontSize: 12, color: 'var(--ink3)' }}>₦180,000 of ₦600,000 · solo</div></div><span className="mono" style={{ fontSize: 17, color: 'var(--amber)' }}>30%</span></div>
          <div style={{ background: 'var(--input)', borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 1.5, margin: '12px 0', display: 'flex', gap: 8 }}><Icon n="robot" s={14} c="var(--coral)" style={{ marginTop: 2 }} /><span>Two friends are saving for the same trip. Pool it, and you'd hit ₦600k <b style={{ fontWeight: 500 }}>4 months sooner</b>, and your ₦180k comes with you.</span></div>
          <Btn icon="swap" disabled={promoted} onClick={() => { setPromoted('Japan Trip is now a group goal'); nav.push('saveTogether'); }}>{promoted ? 'Promoted' : 'Promote to a group goal'}</Btn>
        </Card>
        <Label>A circle payout just landed</Label>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Tile n="arrowDown" tone="teal" size={38} icon={17} radius={10} /><div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>From Lagos Devs Ajo · cycle 4</div><div className="mono" style={{ fontSize: 22, fontWeight: 500 }}>+₦160,000</div></div></div>
          <div style={{ background: 'var(--card)', borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 1.5, margin: '12px 0', boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)', display: 'flex', gap: 8 }}><Icon n="robot" s={14} c="var(--coral)" style={{ marginTop: 2 }} /><span>Your payout arrived. Want me to put it to work? Here's a split that tops up your emergency buffer and moves the rest toward your Invest plan.</span></div>
          <Segs h={6} parts={[[a[0], 'var(--teal)'], [a[1], 'var(--indigo)'], [a[2], '#B8860B']]} />
          {[['Emergency buffer', 'var(--teal)'], ['Invest, NGX plan', 'var(--indigo)'], ['Keep in wallet', '#B8860B']].map(([l, c], i) => (
            <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 0', fontSize: 14 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} /><span style={{ flex: 1 }}>{l}</span>
              {adj ? <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><IconBtn icon="minus" onClick={() => { const n = [...a]; n[i] = Math.max(0, n[i] - 10); n[2] = 160 - n[0] - n[1]; if (i === 2) { n[0] += 10; } setA(n); }} /><span className="mono">₦{a[i]},000</span></span> : <span className="mono">₦{a[i]},000</span>}</div>
          ))}
          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}><Btn disabled={split} onClick={() => setSplit('Split done: buffer topped up, ₦60k queued for your NGX plan')}>{split ? 'Split applied' : 'Accept split'}</Btn><Btn variant="light" style={{ flex: '0 0 32%' }} onClick={() => setAdj(!adj)}>{adj ? 'Done' : 'Adjust'}</Btn></div>
        </Card>
        <Label>Your plan already knows your groups</Label>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span>This month's allocation</span><span style={{ color: 'var(--ink3)' }}>of ₦320,000 income</span></div>
          <div style={{ margin: '12px 0 4px' }}><Segs h={6} parts={[[140, 'var(--blue)'], [40, 'var(--teal)'], [110, 'var(--coral)'], [30, 'var(--external)']]} /></div>
          <Legend items={[['Essentials ₦140k', 'var(--blue)'], ['Save ₦40k', 'var(--teal)'], ['Groups ₦110k', 'var(--coral)'], ['Free ₦30k', 'var(--external)']]} />
          <div style={{ marginTop: 12 }}><Info tone="teal" icon="shield">Your two group commitments (₦110k) are already carved out. Nahl will never let a circle silently push you below your Safety Floor.</Info></div>
        </Card>
        <Label>Every person you bring compounds</Label>
        <Dark>
          <div style={{ display: 'flex', gap: 30 }}><div><div className="mono" style={{ fontSize: 26 }}>14</div><div style={{ fontSize: 11.5, color: '#9C9A95' }}>people you invited</div></div><div><div className="mono" style={{ fontSize: 26 }}>9</div><div style={{ fontSize: 11.5, color: '#9C9A95' }}>now saving with you</div></div></div>
          <div style={{ fontSize: 13, color: '#B5B0A6', lineHeight: 1.5, margin: '12px 0 16px' }}>Each friend who joins a goal or circle brings their own people. The invite link is the engine: warm, trusted, and it grows the whole hive.</div>
          <button onClick={() => nav.push('invite')} className="press" style={{ width: '100%', border: 'none', borderRadius: 26, background: '#fff', color: '#1C1917', padding: 14, fontSize: 15, fontWeight: 500, display: 'flex', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><Icon n="share" s={16} c="#1C1917" />Invite someone in</button>
        </Dark>
      </Scroll>
    </Page>
  );
}

// ---------------------------------------------------------------- 28 Invite
export function Invite({ name = 'Detty December Trip' }: { name?: string }) {
  const nav = useNav();
  const [tab, setTab] = useState<'share' | 'who'>('share');
  const [preview, setPreview] = useState(false);
  const code = name.split(' ')[0].toUpperCase().slice(0, 5) + '-9K2';
  const link = `savvy.bee/j/${code}`;
  const copy = async () => { try { await navigator.clipboard.writeText('https://' + link); toast('Link copied'); } catch { toast(link); } };
  const who = [['You (Ope)', 'Organiser', true], ['Chidi N.', 'Joined', true], ['Funmi B.', 'Joined', true], ['Kemi E.', 'Joined', true], ['Sola A.', 'Joined', true], ['Tunde A.', 'Joined', true], ['Ada E.', 'Invited · 2 days ago', false], ['Bolu O.', 'Invited · today', false]] as const;
  return (
    <Page>
      <NavHeader title="Invite people" sub={name} onBack={nav.back} right={<Sun />} />
      <Scroll>
        <Seg options={[['share', 'Share'], ['who', "Who's in · 6/8"]] as any} value={tab} onChange={setTab as any} />
        {tab === 'share' ? <>
          <Card style={{ marginTop: 14 }}><div className="label">Your invite link</div><div style={{ display: 'flex', alignItems: 'center', marginTop: 8 }}><div className="mono" style={{ flex: 1, fontSize: 15 }}>savvy.bee/j/<span style={{ color: 'var(--amber)' }}>{code}</span></div><PillBtn variant="light" icon="copy" onClick={copy}>Copy</PillBtn></div></Card>
          <Label>Share to</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>{[['WhatsApp', 'chat', 'teal'], ['Instagram', 'image', 'coral'], ['SMS', 'chat', 'blue'], ['More', 'more', 'grey']].map(([l, i, t]) => <div key={l} className="press" onClick={copy} style={{ textAlign: 'center' }}><Tile n={i} tone={t} size={60} icon={22} radius={16} /><div style={{ fontSize: 12, color: 'var(--ink2)', marginTop: 6 }}>{l}</div></div>)}</div>
          <div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 8 }}>Sharing copies the link; paste it into any chat.</div>
          <Card style={{ marginTop: 14, display: 'flex', gap: 14, alignItems: 'center' }}>
            <svg width="76" height="76" viewBox="0 0 21 21" style={{ flex: 'none' }}>{Array.from({ length: 441 }, (_, i) => { const x = i % 21, y = Math.floor(i / 21); const f = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); const on = f ? (x % 6 === 0 || y % 6 === 0 || (x > 1 && x < 5 && y > 1 && y < 5) || (x > 15 && x < 19 && y > 1 && y < 5) || (x > 1 && x < 5 && y > 15 && y < 19) || x === 20 || y === 20) && !(x > 13 && x < 15) : ((x * 7 + y * 13 + x * y) % 3 === 0); return on ? <rect key={i} x={x} y={y} width="1" height="1" fill="var(--ink)" /> : null; })}</svg>
            <div><div style={{ fontSize: 15, fontWeight: 500 }}>Scan to join in person</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', lineHeight: 1.45, marginTop: 4 }}>Point a phone camera here and it opens straight into the join screen. Perfect for the group chat meetup.</div></div>
          </Card>
          <Card style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => setPreview(true)}><Tile n="eye" tone="coral" size={36} icon={16} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>Preview what they'll see</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>The exact invite that lands in their chat</div></div><Icon n="chev" s={15} c="var(--ink3)" /></Card>
          <div style={{ marginTop: 10 }}><NahlCard title="">Anyone who joins gets a Safety-Floor check before their first contribution, so no one is pulled in over their head.</NahlCard></div>
        </> : <div style={{ marginTop: 14 }}><ListCard>{who.map(([n, st, ok], i) => <LRow key={n} left={<Avatar name={n} size={34} />} title={n} sub={st} right={ok ? <span style={{ color: 'var(--teal)' }}>✓</span> : <span onClick={() => toast(`Reminder sent to ${n}`)} style={{ fontFamily: 'var(--sans)', fontSize: 12.5, color: 'var(--amber)', cursor: 'pointer' }}>Remind</span>} last={i === who.length - 1} />)}</ListCard></div>}
      </Scroll>
      <Footer><Btn icon="share" onClick={copy}>Share invite link</Btn></Footer>
      <Sheet open={preview} onClose={() => setPreview(false)} title="What they'll see">
        <div style={{ background: '#DCF8C6', borderRadius: 14, padding: 12, color: '#1C1917' }}><div style={{ fontSize: 14, lineHeight: 1.5 }}>Ope invited you to save together for <b>{name}</b> on Savvy Bee. ₦740k pooled of ₦1.2M, 6 people in. Every naira is held in regulated escrow.</div><div style={{ background: '#fff', borderRadius: 10, padding: 10, marginTop: 10, display: 'flex', gap: 10, alignItems: 'center' }}><BeeMark s={26} /><div><div style={{ fontSize: 13, fontWeight: 600 }}>Join {name}</div><div style={{ fontSize: 11.5, color: '#6B6860' }}>{link}</div></div></div></div>
      </Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- 29 Nahl Group Register
interface Msg { who: string; t: string; me?: boolean; nahl?: 'mediator' | 'private' }
export function NahlRegister({ priv: startPriv }: { priv?: boolean }) {
  const nav = useNav();
  const [priv, setPriv] = useState(!!startPriv);
  const [msgs, setMsgs] = useState<Msg[]>([{ who: 'Ada', t: 'Bigger payouts and we finish the round faster. Who\'s in?' }, { who: 'Bola', t: "I'm for it 👍" }, { who: 'Nahl', t: '', nahl: 'mediator' }, { who: 'Musa', t: 'Honestly ₦30k might be tight for me some weeks 😬' }]);
  const [pmsgs, setP] = useState<Msg[]>([{ who: 'me', me: true, t: 'Be straight with me: is raising to ₦30k still good for ME?' }, { who: 'Nahl', nahl: 'private', t: 'Yes, for you specifically. Your income clears ₦30k/week comfortably, and a bigger payout would land right when your laptop goal is due. Your Safety Floor stays intact either way.' }]);
  const [q, setQ] = useState('');
  const send = (t: string) => {
    if (!t.trim()) return;
    if (priv) {
      setP((x) => [...x, { who: 'me', me: true, t }, { who: 'Nahl', nahl: 'private', t: /push|should/i.test(t) ? "That's your call, not mine, but know this: it works for you and strains Musa. If you value the circle holding together, ₦25k is the number where everyone, including Musa, stays safe. Whatever you decide here stays between us." : /payout|time/i.test(t) ? 'Yes. Your payout stays on 12 April under either amount.' : 'Every member has a floor check before any change. If a rule would push anyone below theirs, I block it and say so to the group, without sharing their numbers.' }]);
    } else setMsgs((x) => [...x, { who: 'You', me: true, t }]);
    setQ('');
  };
  const Mediator = () => (
    <div style={{ background: 'var(--card)', borderRadius: 16, padding: 14, boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)', margin: '8px 0 8px 30px' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, fontWeight: 500 }}>Nahl</span><Tag tone="grey">Neutral mediator</Tag></div>
      <div style={{ fontSize: 14, lineHeight: 1.5 }}>I don't take a side. Here's exactly what +₦10k/week does for each of you:</div>
      {[['Ada', 'Ada: comfortable, wants the upside', 'var(--teal)'], ['You', 'You: fits your cash flow, +₦80k payout', 'var(--teal)'], ['Musa', 'Musa: would dip below his floor in week 3', 'var(--red)']].map(([a, t, c]) => <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', fontSize: 12.5 }}><Avatar name={a} size={20} /><span style={{ flex: 1, color: 'var(--ink2)' }}>{t}</span><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} /></div>)}
      <div style={{ background: 'var(--t-red)', borderRadius: 10, padding: 10, fontSize: 12.5, lineHeight: 1.5, margin: '8px 0', display: 'flex', gap: 8 }}><Icon n="alert" s={14} c="var(--red)" style={{ marginTop: 2 }} />Changing the contribution mid-circle is a governance change. It needs a unanimous vote, not a majority. And I can't let it push Musa below his Safety Floor.</div>
      <button onClick={() => nav.push('decision')} style={{ width: '100%', border: 'none', borderRadius: 20, background: 'var(--input)', padding: 10, fontSize: 13.5, fontWeight: 500, color: 'var(--ink)', cursor: 'pointer' }}>See the full vote & tradeoffs ›</button>
    </div>
  );
  return (
    <Page>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 16px 10px', flex: 'none' }}>
        <IconBtn icon="back" onClick={nav.back} />
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}><Tile n="robot" tone="coral" size={28} icon={14} radius={14} /><div><div style={{ fontSize: 15.5, fontWeight: 500 }}>Nahl</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>Lagos Devs Ajo</div></div></div>
        <Sun />
      </div>
      <div style={{ padding: '0 16px', flex: 'none' }}><Seg options={[['g', '👥 Group register'], ['p', '🔒 Private']] as any} value={priv ? 'p' : 'g'} onChange={(v: string) => setPriv(v === 'p')} /></div>
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        {!priv ? <>
          <Card pad={12} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Icon n="user" s={16} c="var(--teal)" /><div style={{ flex: 1, fontSize: 12.5, lineHeight: 1.45, color: 'var(--ink2)' }}>Same Nahl, speaking to the whole circle: neutral, rule-bound, protecting every member's floor.</div><AvatarStack names={['Bola K', 'Ada E', 'Musa L']} extra={5} /></Card>
          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink3)', margin: '12px 0' }}>Ada proposed: raise the weekly contribution from ₦20k to ₦30k</div>
          {msgs.map((m, i) => m.nahl ? <Mediator key={i} /> : (
            <div key={i} style={{ display: 'flex', justifyContent: m.me ? 'flex-end' : 'flex-start', gap: 8, margin: '8px 0', alignItems: 'flex-end' }}>
              {!m.me && <Avatar name={m.who} size={26} />}
              <div style={{ maxWidth: '75%' }}>{!m.me && <div style={{ fontSize: 11, color: 'var(--ink3)', marginBottom: 3 }}>{m.who}</div>}<div style={{ background: m.me ? '#1C1917' : 'var(--card)', color: m.me ? '#fff' : 'var(--ink)', borderRadius: 14, padding: '9px 12px', fontSize: 14, boxShadow: m.me ? 'none' : 'inset 0 0 0 1px var(--border)' }}>{m.t}</div></div>
            </div>
          ))}
        </> : <>
          <Info tone="coral" icon="lock">The same Nahl, now answering only to you, honestly, in your interest, even inside the group.</Info>
          <div style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--ink3)', margin: '10px 0' }}>Private channel: only you can see this. The circle never sees a word.</div>
          {pmsgs.map((m, i) => m.me ? <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', margin: '8px 0' }}><div style={{ background: '#1C1917', color: '#fff', borderRadius: 14, padding: '10px 14px', fontSize: 14, maxWidth: '80%' }}>{m.t}</div></div> : (
            <div key={i} style={{ background: 'var(--card)', borderRadius: 16, padding: 14, margin: '8px 0', boxShadow: 'inset 3px 0 0 var(--coral), inset 0 0 0 1px var(--border)' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}><span style={{ fontSize: 14, fontWeight: 500 }}>Nahl</span><Tag tone="coral">Private · your side</Tag></div>
              <div style={{ fontSize: 14, lineHeight: 1.55 }}>{m.t}</div>
              {i === 1 && <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><div style={{ flex: 1, background: 'var(--input)', borderRadius: 10, padding: 10 }}><div className="label" style={{ fontSize: 9.5 }}>Your floor</div><div style={{ fontSize: 14, color: 'var(--teal)', marginTop: 4 }}>Protected</div></div><div style={{ flex: 1, background: 'var(--input)', borderRadius: 10, padding: 10 }}><div className="label" style={{ fontSize: 9.5 }}>Your payout</div><div className="mono" style={{ fontSize: 14, color: 'var(--amber)', marginTop: 4 }}>+₦80,000</div></div></div>}
            </div>
          ))}
        </>}
      </div>
      <div className="noscroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '4px 16px', flex: 'none' }}>
        {(priv ? ['Is my payout still on time?', 'What keeps everyone safe?', 'So should I push for it in the group?'] : ['I support ₦30k', 'Keep it at ₦20k', 'Ask Nahl privately']).map((c) => <button key={c} onClick={() => (c === 'Ask Nahl privately' ? setPriv(true) : send(c))} style={{ flex: 'none', border: 'none', borderRadius: 18, padding: '8px 13px', fontSize: 13, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', color: 'var(--ink)', cursor: 'pointer', fontFamily: 'inherit' }}>{c}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} style={{ padding: '8px 16px 12px', flex: 'none' }}>
        <div style={{ height: 50, borderRadius: 25, background: 'var(--input)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px 0 16px' }}>
          {priv && <Icon n="lock" s={15} c="var(--ink3)" />}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={priv ? 'Ask Nahl privately...' : 'Message the circle...'} style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, color: 'var(--ink)' }} />
          <button type="submit" style={{ width: 38, height: 38, borderRadius: 19, border: 'none', background: '#1C1917', display: 'grid', placeItems: 'center', cursor: 'pointer' }} aria-label="Send"><Icon n="send" s={16} c="#fff" /></button>
        </div>
      </form>
    </Page>
  );
}

// ---------------------------------------------------------------- 45 Trust & escrow
export function TrustEscrow() {
  const nav = useNav();
  const [tab, setTab] = useState<'how' | 'log'>('how');
  const [r, setR] = useState<number | null>(null);
  return (
    <Page>
      <NavHeader title="Trust & escrow" sub="Lagos Devs Ajo" onBack={nav.back} right={<Sun />} />
      <Scroll>
        <Seg options={[['how', 'How it works'], ['log', 'Audit log']] as any} value={tab} onChange={setTab as any} />
        {tab === 'how' ? <>
          <Card style={{ marginTop: 14, textAlign: 'center' }}>
            <div className="label">Where your money sits</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '16px 0' }}>
              {[['hive', 'grey', 'Members contribute'], ['shieldCheck', 'teal', 'Regulated escrow'], ['user', 'grey', 'Recipient paid']].map(([i, t, l], k) => <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><div style={{ textAlign: 'center', width: 76 }}><div style={{ display: 'flex', justifyContent: 'center' }}><Tile n={i} tone={t} size={44} icon={20} radius={12} /></div><div style={{ fontSize: 11.5, marginTop: 6, fontWeight: k === 1 ? 500 : 400, color: k === 1 ? 'var(--ink)' : 'var(--ink2)' }}>{l}</div></div>{k < 2 && <Icon n="arrowR" s={14} c="var(--ink3)" />}</div>)}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.55, borderTop: '1px solid var(--border)', paddingTop: 12 }}>Funds are <b style={{ fontWeight: 500, color: 'var(--ink)' }}>never held by an organiser</b>. They sit with a regulated partner until the rotation releases them. That single change is what kills the failure mode of informal ajo.</div>
          </Card>
          <Card style={{ marginTop: 12, display: 'flex', gap: 10 }}><Icon n="info" s={17} c="var(--blue)" style={{ marginTop: 2 }} /><div style={{ fontSize: 13.5, lineHeight: 1.55 }}><b style={{ fontWeight: 500 }}>Savvy Bee is a facilitator and escrow coordinator.</b> <span style={{ color: 'var(--ink2)' }}>We don't hold your money or execute trades; that's done only by regulated, licensed partners. We orchestrate and keep everyone honest.</span></div></Card>
          <Label>Who holds & executes</Label>
          <Card style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}><Tile n="bank" tone="teal" size={38} icon={17} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>PayRep MFB, escrow</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Holds all pooled contributions</div></div><Tag tone="teal">CBN-licensed</Tag></Card>
          <Card style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Tile n="invest" tone="purple" size={38} icon={17} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>Parthian Partners</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Executes any group investment</div></div><Tag tone="teal">SEC-registered</Tag></Card>
        </> : <>
          <div style={{ marginTop: 14 }}><Info icon="lock">Immutable & member-visible. Every line below is a verifiable trust receipt; tap to open.</Info></div>
          <div style={{ marginTop: 8 }}>{AUDIT_LOG.map((x, i) => <LRow key={i} icon={x.icon} tone={x.tone} title={x.t} sub={x.s} right={<span style={{ color: x.a.startsWith('+') ? 'var(--teal)' : 'var(--ink)' }}>{x.a}</span>} rightSub={<span style={{ color: 'var(--teal)' }}>✓ Verified</span>} onClick={() => setR(i)} last={i === AUDIT_LOG.length - 1} />)}</div>
        </>}
      </Scroll>
      <Sheet open={r !== null} onClose={() => setR(null)} title="Trust receipt">
        {r !== null && <><Table rows={[['Event', AUDIT_LOG[r].t], ['Amount', AUDIT_LOG[r].a], ['When', AUDIT_LOG[r].s], ['Escrow', 'PayRep MFB'], ['Receipt hash', '0x9f3a…' + (r * 7919).toString(16)], ['Verified', '✓ Matches escrow statement', 'var(--teal)']]} /><div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 12 }}>Any member can open this receipt. It cannot be edited or deleted.</div></>}
      </Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- stress preview (extrapolated)
export function StressPreview() {
  const nav = useNav();
  const [who, setWho] = useState(1);
  const [weeks, setWeeks] = useState(1);
  const gap = 20_000 * weeks;
  const buffer = 48_000;
  const covered = Math.min(gap, buffer);
  return (
    <Page>
      <NavHeader title="Stress preview" sub="Lagos Devs Ajo" onBack={nav.back} />
      <Scroll>
        <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55 }}>Pretend someone stops paying. See exactly what the rules do, before it ever happens.</div>
        <Label>How many members default</Label><Seg options={[['1', '1 member'], ['2', '2 members'], ['3', '3 members']] as any} value={String(who)} onChange={(v: string) => setWho(Number(v))} />
        <Label>For how long</Label><Seg options={[['1', '1 cycle'], ['2', '2 cycles'], ['4', '4 cycles']] as any} value={String(weeks)} onChange={(v: string) => setWeeks(Number(v))} />
        <Table style={{ marginTop: 16 }} rows={[['Missing contributions', fmt(gap * who * 100)], ['Escrow buffer', fmt(buffer * 100)], ['Covered by buffer', fmt(Math.min(gap * who, buffer) * 100), 'var(--teal)'], ['Uncovered', fmt(Math.max(0, gap * who - buffer) * 100), gap * who > buffer ? 'var(--red)' : 'var(--teal)'], ['Your payout (#4)', gap * who > buffer ? 'Delayed 1 cycle' : 'Full ₦160,000', gap * who > buffer ? 'var(--amber)' : 'var(--teal)']]} />
        <div style={{ marginTop: 14 }}><NahlCard tag={gap * who > buffer ? 'Stretched' : 'Holds'} tagTone={gap * who > buffer ? 'amber' : 'teal'}>{gap * who > buffer ? `Past the buffer, the rules bring in replacements from the waitlist and pause the rotation for one cycle. Nobody's money is lost; payouts shift by about a week.` : `The buffer covers it fully. Every payout lands on time and in full; the defaulting member owes the buffer, not the person being paid.`} Covered so far: {fmt(covered * 100)}.</NahlCard></div>
      </Scroll>
    </Page>
  );
}

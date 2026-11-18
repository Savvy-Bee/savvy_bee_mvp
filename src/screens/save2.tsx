// Save tab per the demo, plus Save together, Group goal, Savings rules, Yield & safety, Lock spectrum,
// the hedges (SavvyDollar, GoldNest) and new-group creation.
import { useState } from 'react';
import { store, useApp, uid } from '../store';
import { fmt, positions, naira, walletBalance } from '../engine';
import { Icon } from '../ui/icons';
import { Card, Tile, Btn, Footer, Scroll, toast, Sheet, Field, Toggle } from '../ui/kit';
import { RootHeader, RoundBtn, NavHeader, IconBtn, Seg, NahlCard, PillBtn, Ring, Label, LinkText, Nudge, ListCard, LRow, Stat, Progress, Avatar, Tag, Info, Dark, Table, RadioCard, Lines, walk } from '../ui/kit2';
import { useNav } from '../nav';
import { useMoney, AskBar, useDone, Approve } from './shared';
import { MEMBERS6, GROUP_GOALS } from '../data/demo';
import { moveToGoal } from '../services';

const ThemeBtn = () => { const s = useApp(); return <RoundBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const Moon = () => { const s = useApp(); return <IconBtn icon={s.dark ? 'sun' : 'moon'} onClick={() => store.set((d) => { d.dark = !d.dark; })} label="Theme" />; };
const Page = ({ children }: { children: React.ReactNode }) => <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{children}</div>;
const KIND: Record<string, string> = { g_rent: 'Vault · locked', g_emerg: 'FlexiSave', g_laptop: 'Goal Pot · open' };

function SaveFirstRun() {
  const nav = useNav();
  const starters: [string, string, string, string, number][] = [['shield', 'teal', 'Emergency fund', 'Three months of expenses', 300_000], ['house', 'blue', 'Rent', 'Set aside monthly, stress-free', 600_000], ['bag', 'amber', 'A big purchase', 'Laptop, trip, or something special', 500_000]];
  return (
    <Page>
      <RootHeader title="Save" right={<ThemeBtn />} />
      <Scroll>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}><div style={{ width: 84, height: 84, borderRadius: 22, background: 'var(--t-teal)', display: 'grid', placeItems: 'center' }}><Icon n="saveTab" s={30} c="var(--teal)" /></div></div>
        <div style={{ textAlign: 'center', fontSize: 21, fontWeight: 500, marginTop: 16 }}>No goals yet</div>
        <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--ink2)', lineHeight: 1.55, margin: '8px 6px 6px' }}>Every big thing starts with one goal. Name it (rent, a laptop, an emergency fund) and Nahl builds the plan to get you there.</div>
        <Label>Popular starters</Label>
        {starters.map(([i, t, n, sub, target]) => (
          <div key={n} className="press" onClick={() => nav.push('goalNew', { name: n, target })} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', marginBottom: 10 }}>
            <Tile n={i} tone={t} size={38} icon={17} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{n}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{sub}</div></div><Icon n="plus" s={18} c="var(--ink3)" />
          </div>
        ))}
        <div style={{ marginTop: 8 }}><Btn onClick={() => nav.push('goalNew')}>Create your first goal <Icon n="arrowR" s={16} /></Btn></div>
        <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink3)', marginTop: 12 }}><Icon n="shield" s={12} /> Goals are held in NDIC-insured custody.</div>
      </Scroll>
      <Nudge text="Tell me a target and a date, I'll set the weekly auto-save that lands it." action="New goal" onAction={() => nav.push('goalNew')} />
      <AskBar placeholder="Ask me to plan a goal once you start one" />
    </Page>
  );
}

export function Save() {
  const s = useApp();
  if (!s.goals.length) return <SaveFirstRun />;
  return <SaveFull />;
}

function SaveFull() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  const [smart, setSmart] = useState(true);
  const [level, setLevel] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [gold, setGold] = useDone('redirect-gold');
  const [parth, setParth] = useDone('push-parthian');
  const auto = s.goals.filter((g) => g.monthly > 0 && !g.pausedCycles);
  return (
    <Page>
      <RootHeader title="Savings" right={<button onClick={() => nav.push('yield')} className="press" style={{ border: 'none', background: 'var(--t-amber)', color: 'var(--amber)', borderRadius: 16, padding: '7px 12px', fontSize: 12.5, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}><Icon n="shield" s={13} c="var(--amber)" />₦98k inflation-protected</button>} />
      <Scroll>
        <div className="label">Total saved</div>
        <div className="mono" style={{ fontSize: 36, fontWeight: 500, letterSpacing: '-0.03em', margin: '4px 0 8px' }}>{m(p.saved)}</div>
        <span onClick={() => nav.push('milestones')} className="press" style={{ fontSize: 12, color: 'var(--amber)', background: 'var(--t-amber)', borderRadius: 12, padding: '4px 10px', cursor: 'pointer' }}>☆ 11-week streak · personal best</span>
        <div style={{ fontSize: 13.5, color: 'var(--teal)', marginTop: 10 }}>+₦60,000 this month</div>

        <Dark onClick={() => nav.push('paydayPlan')} style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center', padding: 16 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: '#3A3835', display: 'grid', placeItems: 'center' }}><Icon n="card" s={17} c="#fff" /></div>
          <div style={{ flex: 1 }}><div className="mono" style={{ fontSize: 10.5, letterSpacing: '.1em', color: '#9C9A95' }}>NEXT PAYDAY SAVE</div><div style={{ fontSize: 15.5, fontWeight: 500, marginTop: 2 }}>{fmt(auto.reduce((a, g) => a + g.monthly, 0))} across {auto.length} goals</div><div style={{ fontSize: 12, color: '#EF9F27', marginTop: 2 }}>Runs the day after salary lands · editable</div></div><Icon n="chev" s={16} c="#B5B0A6" />
        </Dark>

        <Card style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tile n="repeat" tone="teal" size={34} icon={16} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>SmartSave</div><div style={{ fontSize: 12, color: smart ? 'var(--teal)' : 'var(--ink3)' }}>{smart ? 'On · saving smartly' : 'Off'}</div></div><Toggle on={smart} onChange={setSmart} /></div>
          {smart && <><div style={{ margin: '14px 0 12px' }}><Seg options={['Low', 'Medium', 'High'] as any} value={level} onChange={setLevel as any} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}><span style={{ color: 'var(--ink2)' }}>Auto-saved <b className="mono" style={{ fontWeight: 500, color: 'var(--ink)' }}>{level === 'Low' ? '₦4,200' : level === 'Medium' ? '₦8,400' : '₦12,600'}</b> this month</span><LinkText onClick={() => nav.push('rules')}>Settings ›</LinkText></div></>}
        </Card>

        <Label>Your capsules</Label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {s.goals.map((g) => {
            const locked = g.lockedUntil && new Date(g.lockedUntil) > new Date();
            return (
              <Card key={g.id} pad={14} onClick={() => nav.push('goal', { id: g.id })}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><Ring pct={(g.saved / g.target) * 100} size={46} stroke={4} color={g.color} />{locked && <Icon n="lock" s={13} c="var(--ink3)" />}</div>
                <div style={{ fontSize: 15, fontWeight: 500, marginTop: 12 }}>{g.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{KIND[g.id] ?? (locked ? 'Vault · locked' : 'Goal Pot · open')}</div>
                <div className="mono" style={{ fontSize: 12.5, marginTop: 8 }}>{fmt(g.saved, { short: true })} / {fmt(g.target, { short: true })}</div>
              </Card>
            );
          })}
          {GROUP_GOALS.slice(0, 1).map((gg) => (
            <Card key={gg.id} pad={14} onClick={() => nav.push('groupGoal', { id: gg.id })}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><Ring pct={41} size={46} stroke={4} color="var(--indigo)" /><div style={{ display: 'flex' }}><Avatar name="Bolu" size={20} tone="purple" /><div style={{ marginLeft: -6 }}><Avatar name="Ada" size={20} tone="coral" /></div></div></div>
              <div style={{ fontSize: 15, fontWeight: 500, marginTop: 12 }}>Japa / Travel</div>
              <div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>Group Goal</div>
              <div className="mono" style={{ fontSize: 12.5, marginTop: 8 }}>₦205k / ₦500k</div>
            </Card>
          ))}
          <div onClick={() => nav.push('goalNew')} className="press" style={{ borderRadius: 16, border: '1.5px dashed var(--border)', display: 'grid', placeItems: 'center', minHeight: 150, cursor: 'pointer' }}>
            <div style={{ textAlign: 'center' }}><div style={{ width: 36, height: 36, borderRadius: 18, background: 'var(--input)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n="plus" s={18} /></div><div style={{ fontSize: 13.5, fontWeight: 500, marginTop: 10 }}>New capsule</div></div>
          </div>
        </div>

        <Label>Grow & protect</Label>
        <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: -4, marginBottom: 10 }}>Hedge your savings against naira inflation</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Card pad={14} onClick={() => nav.push('hedge', { id: 'dollar' })}><div style={{ display: 'flex', justifyContent: 'space-between' }}><Tile n="dollar" tone="teal" size={32} icon={15} radius={9} /><span className="mono" style={{ fontSize: 12, color: 'var(--teal)' }}>+4%</span></div><div style={{ fontSize: 14.5, fontWeight: 500, marginTop: 10 }}>SavvyDollar</div><div className="mono" style={{ fontSize: 17, marginTop: 2 }}>$52.40</div><div className="mono" style={{ fontSize: 11.5, color: 'var(--ink3)' }}>≈ ₦82,790</div></Card>
          <Card pad={14} onClick={() => nav.push('hedge', { id: 'gold' })}><div style={{ display: 'flex', justifyContent: 'space-between' }}><Tile n="star" tone="amber" size={32} icon={15} radius={9} /><span className="mono" style={{ fontSize: 12, color: 'var(--teal)' }}>+6%</span></div><div style={{ fontSize: 14.5, fontWeight: 500, marginTop: 10 }}>GoldNest</div><div className="mono" style={{ fontSize: 17, marginTop: 2 }}>1.85 g</div><div className="mono" style={{ fontSize: 11.5, color: 'var(--ink3)' }}>≈ ₦15,540</div></Card>
        </div>
        <div style={{ marginTop: 12 }}>
          <NahlCard actions={<><PillBtn done={gold} onClick={() => setGold('₦12,000 surplus moved to GoldNest')}>Redirect to GoldNest</PillBtn><PillBtn variant="outline" done={parth} onClick={() => { setParth(); nav.push('confirmInvest', { amount: 12_000 }); }}>Push to Parthian Partners →</PillBtn></>}>
            You'll hit Emergency <b style={{ fontWeight: 500 }}>3 weeks early</b> at this rate. Redirect the surplus to GoldNest to hedge inflation, or push it to your Parthian Partners investment?
          </NahlCard>
        </div>

        <Label>Quick actions</Label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          {([['repeat', 'teal', 'Auto-savings', 'rules'], ['list', 'amber', 'Savings rules', 'rules'], ['sliders', 'blue', 'Lock spectrum', 'lock'], ['hive', 'purple', 'Save together', 'saveTogether'], ['calendar', 'coral', 'Goal forecast', 'forecast'], ['shield', 'teal', 'Yield & safety', 'yield']] as const).map(([i, t, l, r]) => (
            <Card key={l} pad={12} onClick={() => nav.push(r)}><Tile n={i} tone={t} size={32} icon={15} radius={9} /><div style={{ fontSize: 13, fontWeight: 500, marginTop: 10, lineHeight: 1.25 }}>{l}</div></Card>
          ))}
        </div>
      </Scroll>
      <Nudge text="Laptop goal is drifting ₦18k behind pace, want a fix?" action="Fix it" onAction={() => nav.push('forecast')} />
      <AskBar placeholder="Ask me about your savings" />
    </Page>
  );
}

// ---------------------------------------------------------------- Lock spectrum
export function LockSpectrum() {
  const s = useApp();
  const nav = useNav();
  const [goal, setGoal] = useState(s.goals[0]?.id ?? '');
  const [lvl, setLvl] = useState(1);
  const levels = [['FlexiSave', 'Withdraw any time', '4.2%', 'unlock'], ['Goal Pot', 'Withdraw with a 24h cool-off', '6.0%', 'clock'], ['Rent Vault', 'Locked 90 days', '9.5%', 'lock'], ['Fixed 6 months', 'Locked 180 days, highest yield', '11.0%', 'lock']];
  return (
    <Page>
      <NavHeader title="Lock spectrum" onBack={nav.back} />
      <Scroll>
        <div style={{ fontSize: 14.5, color: 'var(--ink2)', lineHeight: 1.55 }}>The harder money is to reach, the more it earns. Pick how tempted you are, per capsule.</div>
        <Label>Capsule</Label>
        <Seg options={s.goals.map((g) => [g.id, g.name]) as any} value={goal} onChange={setGoal} />
        <div style={{ margin: '20px 0 8px', display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden' }}>{levels.map((_, i) => <div key={i} style={{ flex: 1, background: i <= lvl ? ['#9ED1BD', '#3A8566', '#185FA5', '#3C3489'][i] : 'var(--input)', marginRight: 2 }} />)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink3)', marginBottom: 14 }}><span>Easy to reach</span><span>Hard to reach</span></div>
        {levels.map(([t, sub, y], i) => <RadioCard key={t} on={lvl === i} title={t} sub={sub} right={`${y} p.a.`} onClick={() => setLvl(i)} />)}
        <Info icon="info">Locked money can still be reached in an emergency by calling support. Nahl never moves locked money on its own.</Info>
      </Scroll>
      <Footer><Btn onClick={() => { store.set((d) => { const g = d.goals.find((x) => x.id === goal); if (g) g.lockedUntil = lvl >= 2 ? new Date(Date.now() + (lvl === 2 ? 90 : 180) * 86400_000).toISOString() : undefined; }); toast(`${s.goals.find((g) => g.id === goal)?.name} set to ${levels[lvl][0]}`); nav.back(); }}>Apply</Btn></Footer>
    </Page>
  );
}

// ---------------------------------------------------------------- Hedges
export function Hedge({ id }: { id: string }) {
  const s = useApp();
  const nav = useNav();
  const gold = id === 'gold';
  const [mode, setMode] = useState<'Buy' | 'Sell'>('Buy');
  const [amt, setAmt] = useState('10000');
  const [ok, setOk] = useState(false);
  const v = Number(amt.replace(/\D/g, ''));
  const rate = gold ? 8_400 : 1_580;
  return (
    <Page>
      <NavHeader title={gold ? 'GoldNest' : 'SavvyDollar'} onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Tile n={gold ? 'star' : 'dollar'} tone={gold ? 'amber' : 'teal'} size={46} /><div><div className="mono" style={{ fontSize: 28, fontWeight: 500 }}>{gold ? '1.85 g' : '$52.40'}</div><div className="mono" style={{ fontSize: 13, color: 'var(--ink3)' }}>≈ {gold ? '₦15,540' : '₦82,790'} · <span style={{ color: 'var(--teal)' }}>{gold ? '+6%' : '+4%'}</span></div></div></div>
        <Card style={{ marginTop: 16 }}><Lines height={110} series={[{ data: walk(30, 100, gold ? 0.4 : 0.25, 2, gold ? 9 : 4), color: gold ? '#B8860B' : 'var(--teal)', fill: true }]} xLabels={['90 days ago', 'today']} /></Card>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 14 }}>{gold ? 'Allocated gold held by a licensed custodian. Its naira value rises when the naira weakens.' : 'A USD balance held with a licensed partner. It tracks the official FX rate, so your savings keep their dollar value.'}</div>
        <div style={{ margin: '18px 0 14px' }}><Seg options={['Buy', 'Sell'] as any} value={mode} onChange={setMode as any} /></div>
        <Field label={`Amount in naira`} mono prefix="₦" value={v ? v.toLocaleString('en-NG') : ''} onChange={(x) => setAmt(x.replace(/\D/g, ''))} inputMode="numeric" hint={`≈ ${gold ? (v / rate).toFixed(2) + ' g' : '$' + (v / rate).toFixed(2)} · rate ₦${rate.toLocaleString('en-NG')}${gold ? '/g' : '/$'} · ${mode === 'Buy' ? `from wallet (${fmt(walletBalance(s.ledger), { short: true })})` : 'to wallet'}`} />
        <NahlCard>{mode === 'Buy' ? `Keeping ${gold ? 'gold' : 'dollars'} at around 10% of savings protects you from a naira slide without locking up money you need.` : 'Selling now locks in your gain. Your floor is unaffected either way.'}</NahlCard>
      </Scroll>
      <Footer><Btn disabled={!v} onClick={() => setOk(true)}>{mode} {v ? `₦${v.toLocaleString('en-NG')}` : ''}</Btn></Footer>
      <Approve open={ok} onClose={() => setOk(false)} onOk={() => { setOk(false); toast(`${mode === 'Buy' ? 'Bought' : 'Sold'} ${gold ? (v / rate).toFixed(2) + ' g of gold' : '$' + (v / rate).toFixed(2)}`); nav.back(); }} title={`${mode} ${gold ? 'GoldNest' : 'SavvyDollar'}`} amount={`₦${v.toLocaleString('en-NG')}`} />
    </Page>
  );
}

// ---------------------------------------------------------------- 18 Save together
export function SaveTogether() {
  const s = useApp();
  const nav = useNav();
  const [dir, setDir] = useState<'p2g' | 'g2p'>('p2g');
  const [goal, setGoal] = useState(s.goals[s.goals.length - 1]?.id ?? '');
  const [members, setMembers] = useState(['Bolu', 'Ada']);
  const [vis, setVis] = useState<'Visible' | 'Anonymous'>('Visible');
  const [inv, setInv] = useState(false);
  const [newName, setNewName] = useState('');
  const [route, setRoute] = useDone('route-payout');
  const g = s.goals.find((x) => x.id === goal);
  return (
    <Page>
      <NavHeader title="Save together" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <Seg options={[['p2g', 'Personal → Group'], ['g2p', 'Group → Personal']] as any} value={dir} onChange={setDir as any} />
        {dir === 'p2g' ? <>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55, margin: '14px 0' }}>Open a personal capsule to friends or family. Everyone contributes to the same goal, and you keep the history you've built.</div>
          <Label>Choose a capsule</Label>
          {s.goals.map((x) => <RadioCard key={x.id} on={goal === x.id} title={x.name} sub={`${fmt(x.saved, { short: true })} / ${fmt(x.target, { short: true })}`} onClick={() => setGoal(x.id)} icon="target" iconTone="amber" />)}
          <Label>Invite members</Label>
          <div style={{ display: 'flex', gap: 14 }}>
            {members.map((n, i) => <div key={n} style={{ textAlign: 'center' }} onClick={() => setMembers(members.filter((x) => x !== n))}><Avatar name={n} size={44} solid={['#3C3489', '#D4537E', '#0D7A5F', '#185FA5'][i % 4]} /><div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 4 }}>{n}</div></div>)}
            <div style={{ textAlign: 'center' }} onClick={() => setInv(true)}><div style={{ width: 44, height: 44, borderRadius: 22, border: '1.5px dashed var(--border)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><Icon n="plus" s={18} c="var(--ink3)" /></div><div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 4 }}>Invite</div></div>
          </div>
          <Label>Visibility</Label>
          <div style={{ display: 'flex', gap: 10 }}>{([['Visible', "Members see each other's contributions"], ['Anonymous', 'Totals only, individual amounts stay private']] as const).map(([t, sub]) => <div key={t} onClick={() => setVis(t)} className="press" style={{ flex: 1, padding: 14, borderRadius: 14, background: 'var(--card)', boxShadow: `inset 0 0 0 ${vis === t ? 1.5 : 1}px ${vis === t ? 'var(--ink)' : 'var(--border)'}` }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{t}</div><div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 4, lineHeight: 1.4 }}>{sub}</div></div>)}</div>
          {g && <div style={{ marginTop: 14 }}><Info icon="info">{g.name} becomes a Group Goal with {members.length + 1} members. Your {fmt(g.saved)} and full history carry over; contributions stay {vis === 'Visible' ? 'visible to the group' : 'private, totals only'}.</Info></div>}
          <div style={{ marginTop: 16 }}><Btn disabled={!g} onClick={() => { toast(`${g?.name} is now a group goal. Invites sent.`); nav.replace('groupGoal', { id: 'detty' }); }}>Promote {g?.name} to a group</Btn></div>
        </> : <>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55, margin: '14px 0' }}>Money that lands from a group (a circle payout or your share of a closed goal) can flow straight into one of your personal capsules.</div>
          <Label>Incoming from groups</Label>
          <ListCard><LRow icon="repeat" tone="purple" title="Lagos Devs Ajo payout" sub="Next week · cycle 4" right="₦160,000" /><LRow icon="target" tone="coral" title="Detty December Trip refund" sub="If the trip is cancelled" right="your ₦180,000" last /></ListCard>
          <Label>Send it to</Label>
          {s.goals.map((x) => <RadioCard key={x.id} on={goal === x.id} title={x.name} sub={`${fmt(x.saved, { short: true })} / ${fmt(x.target, { short: true })}`} onClick={() => setGoal(x.id)} />)}
          <Btn onClick={() => toast(`Group payouts will go to ${g?.name}`)}>Route payouts to {g?.name}</Btn>
        </>}
        <div style={{ marginTop: 16 }}><NahlCard actions={<PillBtn done={route} onClick={() => setRoute('Payout will route to Emergency the moment it lands')}>Route payout → Emergency</PillBtn>}>Your Lagos Ajo payout lands next week, about ₦40k after your share. Route it straight to Emergency and you'd hit 100% without touching your salary.</NahlCard></div>
      </Scroll>
      <AskBar placeholder="Ask Nahl about group saving" tag="GROUP" />
      <Sheet open={inv} onClose={() => setInv(false)} title="Invite someone">
        <Field label="Name or phone" value={newName} onChange={setNewName} big={false} placeholder="Tunde or 0803…" />
        <Btn disabled={newName.length < 2} onClick={() => { setMembers([...members, newName.split(' ')[0]]); setNewName(''); setInv(false); }}>Add</Btn>
        <Btn variant="ghost" onClick={() => { setInv(false); nav.push('invite'); }}>Share an invite link instead</Btn>
      </Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- 19 Group goal
export function GroupGoal({ id = 'detty' }: { id?: string }) {
  const nav = useNav();
  const gg = GROUP_GOALS.find((x) => x.id === id) ?? GROUP_GOALS[0];
  const [contrib, setContrib] = useState(false);
  const [amt, setAmt] = useState('30000');
  const [approve, setApprove] = useState(false);
  const [extra, setExtra] = useState(0);
  const [nudged, setNudged] = useDone(`nudge-${id}`);
  const pooled = gg.pooled + extra;
  const pct = Math.round((pooled / gg.target) * 100);
  const members = id === 'detty' ? MEMBERS6 : MEMBERS6.slice(0, 4).map((m, i) => ({ ...m, n: ['You (Ope)', 'Femi O.', 'Kemi O.', 'Tolu O.'][i], amt: [52_000, 48_000, 40_000, 24_000][i], s: 'on track', warn: false }));
  return (
    <Page>
      <NavHeader title={gg.name} onBack={nav.back} right={<><IconBtn icon="userPlus" onClick={() => nav.push('invite', { name: gg.name })} /><IconBtn icon="settings" onClick={() => nav.push('trust')} /></>} />
      <Scroll>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
          <Ring pct={pct} size={190} stroke={11} color={gg.color}>
            <div><div className="label">Pooled</div><div className="mono" style={{ fontSize: 30, fontWeight: 500 }}>₦{Math.round(pooled / 1000)}k</div><div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>of {fmt(gg.target * 100, { short: true })}</div><div style={{ fontSize: 12.5, color: gg.color, marginTop: 4 }}>{pct}% there</div></div>
          </Ring>
        </div>
        <div style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--ink2)', margin: '10px 0 16px' }}>{fmt((gg.target - pooled) * 100)} to go · on pace for {gg.by}</div>
        <NahlCard tag="Group register" actions={id === 'detty' ? <PillBtn variant="outline" done={nudged} onClick={() => setNudged('Tunde gets a gentle nudge with the eased amount')}>Ease Tunde to ₦8,000</PillBtn> : undefined}>
          A sustainable share for you is <b style={{ fontWeight: 500 }}>₦30,000</b>, which keeps you on pace without touching your Safety Floor.{id === 'detty' && <> Tunde's tight this week, so I'd ease him to <b style={{ fontWeight: 500 }}>₦8,000</b> rather than chase the full amount.</>}
          <div style={{ display: 'flex', gap: 8, fontSize: 12.5, color: 'var(--ink2)', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}><Icon n="shield" s={14} c="var(--teal)" />No member's contribution is allowed to dip them below their own floor.</div>
        </NahlCard>
        <Label right={<span style={{ fontSize: 12, color: 'var(--ink3)' }}>{members.length} members</span>}>Contribution ledger</Label>
        <ListCard>{members.map((x, i) => <LRow key={x.n} left={<Avatar name={x.n} size={34} />} title={x.n} sub={<span style={{ color: x.warn ? 'var(--coral)' : 'var(--teal)' }}>{x.s}</span>} right={fmt((x.amt + (i === 0 ? extra : 0)) * 100)} last={i === members.length - 1} />)}</ListCard>
        <div style={{ marginTop: 14, display: 'flex', gap: 10 }}><Btn variant="light" icon="shield" onClick={() => nav.push('trust')}>Trust & escrow</Btn><Btn variant="light" icon="chat" onClick={() => nav.push('register')}>Group chat</Btn></div>
      </Scroll>
      <Footer><Btn icon="plus" onClick={() => setContrib(true)}>Contribute to this goal</Btn></Footer>
      <Sheet open={contrib} onClose={() => setContrib(false)} title={`Contribute to ${gg.name}`}>
        <Field label="Amount" mono prefix="₦" value={Number(amt || 0).toLocaleString('en-NG')} onChange={(x) => setAmt(x.replace(/\D/g, ''))} inputMode="numeric" hint="Nahl suggests ₦30,000. Paid into escrow, not to a person." />
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>{[10000, 30000, 50000].map((v) => <PillBtn key={v} variant="outline" onClick={() => setAmt(String(v))}>₦{v.toLocaleString('en-NG')}</PillBtn>)}</div>
        <Btn disabled={!Number(amt)} onClick={() => { setContrib(false); setApprove(true); }}>Pay from wallet</Btn>
      </Sheet>
      <Approve open={approve} onClose={() => setApprove(false)} onOk={() => { setApprove(false); setExtra(extra + Number(amt)); toast(`₦${Number(amt).toLocaleString('en-NG')} paid into escrow`); }} title={`Contribute to ${gg.name}`} amount={`₦${Number(amt).toLocaleString('en-NG')}`} />
    </Page>
  );
}

// ---------------------------------------------------------------- 22 Savings rules
export function SavingsRules() {
  const s = useApp();
  const nav = useNav();
  const [floor, setFloor] = useState(25_000);
  const [rules, setRules] = useState([
    { id: 'takeout', icon: 'bag', tone: 'amber', t: 'Save ₦500 every takeout order', sub: 'When you order food delivery', to: 'Emergency', gain: '+₦3,500 this month', on: true },
    { id: 'sweep', icon: 'arrowUp', tone: 'teal', t: 'Sweep 10% of every inflow', sub: 'When money lands in your wallet', to: 'FlexiSave', gain: '+₦24,000 this month', on: true },
    { id: 'roundup', icon: 'clock', tone: 'blue', t: 'Round up every purchase', sub: 'On each card payment', to: 'Laptop', gain: '+₦740 this month', on: true },
    { id: 'payday', icon: 'card', tone: 'grey', t: "Save what's left each payday", sub: 'Day after salary lands', to: 'Rent', gain: 'Paused', on: false },
  ]);
  const [sugg, setSugg] = useState([{ id: 'ride', t: 'You spend about ₦8k a week on ride-hailing. Want to save ₦200 every ride? That\'s ~₦3,200/month.', rule: { id: 'ride', icon: 'arrowR', tone: 'blue', t: 'Save ₦200 every ride', sub: 'On Uber, Bolt and Rida', to: 'Emergency', gain: '+₦0 this month', on: true } }, { id: 'free', t: 'Freelance payments land irregularly. I could sweep 5% whenever a client pays you.', rule: { id: 'free', icon: 'arrowUp', tone: 'purple', t: 'Sweep 5% of client payments', sub: 'When a non-salary credit lands', to: 'FlexiSave', gain: '+₦0 this month', on: true } }]);
  const [add, setAdd] = useState(false);
  const [nr, setNr] = useState({ when: 'Every purchase', what: 'Round up to ₦100', to: s.goals[0]?.name ?? 'Emergency' });
  const active = rules.filter((r) => r.on).length;
  return (
    <Page>
      <NavHeader title="Savings rules" onBack={nav.back} right={<><Moon /><IconBtn icon="plus" onClick={() => setAdd(true)} /></>} />
      <Scroll>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55 }}>Rules save automatically when real life happens. Nahl proposes new ones from what it sees, and never touches your Safety Floor.</div>
        <Card style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tile n="shield" tone="teal" size={36} icon={16} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>Safety Floor</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>Rules never save below this balance</div></div><div className="mono" style={{ fontSize: 18, fontWeight: 500 }}>₦{floor.toLocaleString('en-NG')}</div></div>
          <input type="range" min={0} max={60000} step={5000} value={floor} onChange={(e) => setFloor(Number(e.target.value))} style={{ width: '100%', marginTop: 14 }} aria-label="Rule floor" />
          <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink3)' }}><span>₦0</span><span>₦60k</span></div>
        </Card>
        <Label right={<span style={{ fontSize: 12, color: 'var(--ink3)' }}>{active} of {rules.length} active</span>}>Your rules</Label>
        {rules.map((r) => (
          <Card key={r.id} style={{ marginBottom: 10, opacity: r.on ? 1 : 0.6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tile n={r.icon} tone={r.tone} size={34} icon={15} radius={10} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{r.t}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{r.sub}</div></div><Toggle on={r.on} onChange={(v) => setRules(rules.map((x) => (x.id === r.id ? { ...x, on: v, gain: v ? x.gain.replace('Paused', '+₦0 this month') : 'Paused' } : x)))} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}><span style={{ color: 'var(--ink2)' }}>→ {r.to}</span><span className="mono" style={{ color: r.on ? 'var(--teal)' : 'var(--ink3)' }}>{r.on ? r.gain : 'Paused'}</span></div>
          </Card>
        ))}
        {sugg.length > 0 && <Label><span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="robot" s={13} c="var(--coral)" />Nahl suggests</span></Label>}
        {sugg.map((x) => <div key={x.id} style={{ marginBottom: 10 }}><NahlCard title="" actions={<><PillBtn onClick={() => { setRules([...rules, x.rule]); setSugg(sugg.filter((y) => y.id !== x.id)); toast('Rule added'); }}>Add rule</PillBtn><PillBtn variant="outline" onClick={() => setSugg(sugg.filter((y) => y.id !== x.id))}>Dismiss</PillBtn></>}>{x.t}</NahlCard></div>)}
        <div style={{ background: 'var(--input)', borderRadius: 16, padding: 18, textAlign: 'center', marginTop: 6 }}><div className="label">Saved by rules this month</div><div className="mono" style={{ fontSize: 26, fontWeight: 500, margin: '6px 0 4px' }}>+₦28,240</div><div style={{ fontSize: 12.5, color: 'var(--teal)' }}>across {active} active rules</div></div>
      </Scroll>
      <AskBar placeholder="Ask Nahl to build a rule" />
      <Sheet open={add} onClose={() => setAdd(false)} title="New rule">
        <div className="label" style={{ marginBottom: 8 }}>When</div><Seg options={['Every purchase', 'Money lands', 'Payday'] as any} value={nr.when} onChange={(v: string) => setNr({ ...nr, when: v })} />
        <div className="label" style={{ margin: '16px 0 8px' }}>Do</div><Seg options={['Round up to ₦100', 'Save ₦500', 'Save 10%'] as any} value={nr.what} onChange={(v: string) => setNr({ ...nr, what: v })} />
        <div className="label" style={{ margin: '16px 0 8px' }}>Into</div><Seg options={s.goals.map((g) => g.name) as any} value={nr.to} onChange={(v: string) => setNr({ ...nr, to: v })} />
        <div style={{ marginTop: 18 }}><Btn onClick={() => { setRules([...rules, { id: uid('r'), icon: 'repeat', tone: 'teal', t: `${nr.what} · ${nr.when.toLowerCase()}`, sub: 'Custom rule', to: nr.to, gain: '+₦0 this month', on: true }]); setAdd(false); toast('Rule added'); }}>Add rule</Btn></div>
      </Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- 23 Yield & safety
export function YieldSafety() {
  const nav = useNav();
  const [r, setR] = useState<number | null>(null);
  const [hedge, setHedge] = useDone('shift-hedge');
  const receipts = [['SmartSave deposit', 'Today · Taj Bank', '+₦8,400'], ['Recurring auto-save', 'Mon 16 · PayRep MFB', '+₦15,000'], ['Round-up sweep', 'Sun 15 · Taj Bank', '+₦740']];
  return (
    <Page>
      <NavHeader title="Yield & safety" onBack={nav.back} right={<Moon />} />
      <Scroll>
        <div style={{ textAlign: 'center', marginTop: 6 }}><div className="label">Blended yield on your savings</div><div className="mono" style={{ fontSize: 40, fontWeight: 500, margin: '6px 0' }}>7.4%</div><div style={{ fontSize: 13, color: 'var(--teal)' }}>≈ ₦15,900 projected profit over 12 months</div></div>
        <Label>Yield by product</Label>
        <ListCard>
          {[['bank', 'blue', 'FlexiSave', 'Instant access, held as cash', '4.2%', '₦80k'], ['bag', 'amber', 'Goal Pots', 'Open goals, modest steady return', '6.0%', '₦34k'], ['lock', 'blue', 'Rent Vault', 'Locked 90 days, highest fixed yield', '9.5%', '₦164k'], ['dollar', 'teal', 'SavvyDollar', 'USD holding, tracks the FX rate', 'FX', '$52'], ['hex', 'purple', 'Mudarabah', 'Shariah profit-share, varies monthly', '~8%', '₦40k']].map(([i, t, n, sub, y, a], k) => (
            <LRow key={n} icon={i} tone={t} title={n} sub={sub} right={<span style={{ color: 'var(--teal)' }}>{y}</span>} rightSub={a} last={k === 4} onClick={() => (n === 'SavvyDollar' ? nav.push('hedge', { id: 'dollar' }) : nav.push('lock'))} />
          ))}
        </ListCard>
        <div style={{ fontSize: 11.5, color: 'var(--ink3)', lineHeight: 1.5, marginTop: 10 }}>Yields are indicative, not guaranteed. Mudarabah shares real profit and can vary; FX and gold move with the market.</div>
        <Label>Where your money is held</Label>
        {[['TB', 'Taj Bank', 'Non-interest bank · savings custodian', '₦175k'], ['PR', 'PayRep MFB', 'Microfinance bank · FlexiSave partner', '₦40k']].map(([i, n, sub, a]) => (
          <Card key={n} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--t-blue)', color: 'var(--blue)', display: 'grid', placeItems: 'center', fontWeight: 500 }}>{i}</div><div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{n}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{sub}</div></div><div className="mono">{a}</div></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}><Tag tone="teal">✓ CBN-licensed</Tag><Tag tone="teal">✓ NDIC-insured</Tag></div>
          </Card>
        ))}
        <Label right={<span style={{ fontSize: 12, color: 'var(--ink3)' }}>Every deposit, verified</span>}>Trust receipts</Label>
        {receipts.map(([t, sub, a], i) => <Card key={t} style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => setR(i)}><Tile n="receipt" tone="teal" size={34} icon={15} radius={9} /><div style={{ flex: 1 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{t}</div><div style={{ fontSize: 12, color: 'var(--ink3)' }}>{sub}</div></div><div style={{ textAlign: 'right' }}><div className="mono" style={{ fontSize: 13.5 }}>{a}</div><div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>Receipt ›</div></div></Card>)}
        <div style={{ marginTop: 6 }}><NahlCard actions={<PillBtn done={hedge} onClick={() => setHedge('5% more of new savings will go to GoldNest and SavvyDollar')}>Shift more to hedges</PillBtn>}>Your ₦215k sits with two regulated partners, and NDIC covers deposits up to ₦5m per bank. It's earning a blended 7.4%: real growth after this year's inflation would run about 2%. Want me to shift more into the hedge tiers?</NahlCard></div>
      </Scroll>
      <AskBar placeholder="Ask Nahl: is my money safe?" />
      <Sheet open={r !== null} onClose={() => setR(null)} title="Trust receipt">
        {r !== null && <><Table rows={[['Deposit', receipts[r][0]], ['Amount', receipts[r][2], 'var(--teal)'], ['Held by', receipts[r][1].split(' · ')[1]], ['Date', receipts[r][1].split(' · ')[0]], ['Partner reference', 'TJB-2611-' + (4821 + r)], ['Verified', '✓ Matched to partner statement', 'var(--teal)']]} />
          <div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 12, lineHeight: 1.5 }}>Each receipt is reconciled against the custodian's own statement every night.</div></>}
      </Sheet>
    </Page>
  );
}

// ---------------------------------------------------------------- new group goal / circle
export function NewGroup({ kind = 'goal' }: { kind?: 'goal' | 'circle' }) {
  const nav = useNav();
  const [name, setName] = useState('');
  const [amt, setAmt] = useState('');
  const [members, setMembers] = useState('6');
  const [freq, setFreq] = useState<'Weekly' | 'Monthly'>('Weekly');
  const [vis, setVis] = useState<'Visible' | 'Anonymous'>('Visible');
  const circle = kind === 'circle';
  const a = Number(amt || 0), n = Number(members || 0);
  return (
    <Page>
      <NavHeader title={circle ? 'New Savvy Circle' : 'New group goal'} onBack={nav.back} close />
      <Scroll>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', lineHeight: 1.55, marginBottom: 18 }}>{circle ? 'A rotating ajo with fixed turns. Contributions sit in regulated escrow; each cycle pays one member in full.' : 'One target, many contributors. Everyone sees progress; Nahl keeps every member above their own floor.'}</div>
        <Field big={false} label="Name" value={name} onChange={setName} placeholder={circle ? 'Lagos Devs Ajo' : 'Detty December Trip'} />
        <Field big={false} label={circle ? 'Each contribution' : 'Target'} mono prefix="₦" value={a ? a.toLocaleString('en-NG') : ''} onChange={(x) => setAmt(x.replace(/\D/g, ''))} inputMode="numeric" />
        {circle && <><div className="label" style={{ marginBottom: 8 }}>How often</div><Seg options={['Weekly', 'Monthly'] as any} value={freq} onChange={setFreq as any} /><div style={{ height: 20 }} /></>}
        <Field big={false} label="Members (including you)" value={members} onChange={(x) => setMembers(x.replace(/\D/g, '').slice(0, 2))} inputMode="numeric" />
        {!circle && <><div className="label" style={{ marginBottom: 8 }}>Visibility</div><Seg options={['Visible', 'Anonymous'] as any} value={vis} onChange={setVis as any} /></>}
        {circle && a > 0 && n > 1 && <Table style={{ marginTop: 6 }} rows={[['Each payout', fmt(a * n * 100)], ['Cycles', String(n)], ['Runs for', `${n} ${freq === 'Weekly' ? 'weeks' : 'months'}`], ['If someone misses', 'Escrow buffer + replace'], ['Held by', 'PayRep MFB escrow']]} />}
        <div style={{ marginTop: 14 }}><Info icon="shield">Every member gets a Safety-Floor check before their first contribution. No one is pulled in over their head.</Info></div>
      </Scroll>
      <Footer><Btn disabled={!name || !a || n < 2} onClick={() => { toast(`${name} created. Now invite your people.`); nav.replace('invite', { name }); }}>Create and invite</Btn></Footer>
    </Page>
  );
}

export { moveToGoal, naira, Stat, Progress };

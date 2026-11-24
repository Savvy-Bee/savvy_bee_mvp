import { useWide } from '../ui/layout';
import { useEffect, useState, type ReactNode } from 'react';
import { store, useApp, uid } from '../store';
import { Btn, Field, Tile, Dashes, Dots, Note, Footer, Scroll, Code, Sheet, BankBadge, toast } from '../ui/kit';
import { Icon, BeeMark } from '../ui/icons';
import { bvnStart, bvnConfirm, verifyNin, submitAddress } from '../services';
import { api, otpStart, otpVerify } from '../api';
/** The OTP challenge between the phone and code screens (not persisted: a reload means a new code). */
const challenge = { id: '' };
import { mono } from '../rails/mock';
import { MonoWidget } from './mono';
import { fmt, naira } from '../engine';

// ---------- shared chrome ----------
const Top = ({ onBack, step, onSkip, label }: { onBack?: () => void; step?: number; onSkip?: () => void; label?: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', padding: '4px 22px 0', height: 44, flex: 'none' }}>
    <div style={{ width: 40 }}>{onBack && <button onClick={onBack} style={{ border: 'none', background: 'none', padding: 4, marginLeft: -6 }} aria-label="Back"><Icon n="back" s={22} /></button>}</div>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      {step !== undefined && <><div className="mono" style={{ fontSize: 11, color: 'var(--ink3)', letterSpacing: '.1em' }}>{String(step + 1).padStart(2, '0')} / 08</div><Dashes n={8} i={step} /></>}
      {label && <div className="label">{label}</div>}
    </div>
    <div style={{ width: 40, textAlign: 'right' }}>{onSkip && <button onClick={onSkip} style={{ border: 'none', background: 'none', fontSize: 15, color: 'var(--ink2)' }}>Skip</button>}</div>
  </div>
);
const Title = ({ icon, tone, title, sub }: { icon: string; tone: string; title: string; sub: string }) => (
  <div style={{ marginTop: 18, marginBottom: 34 }}>
    <Tile n={icon} tone={tone} size={56} icon={22} />
    <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 24 }}>{title}</div>
    <div style={{ fontSize: 15.5, color: 'var(--ink2)', marginTop: 8 }}>{sub}</div>
  </div>
);
const SkipLink = ({ onClick, children = 'Skip for now' }: { onClick: () => void; children?: ReactNode }) => <Btn variant="ghost" onClick={onClick} style={{ marginTop: 6 }}>{children}</Btn>;

// ---------- welcome + intro ----------
export function Welcome() {
  const s = useApp();
  const wide = useWide();
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '6px 22px' }}>
        <button onClick={() => store.set((d) => { d.dark = !d.dark; })} style={{ border: 'none', background: 'none' }} aria-label="Theme"><Icon n={s.dark ? 'moon' : 'sun'} s={22} c="var(--ink2)" /></button>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 28px' }} className="screen-in">
        {wide ? <>
          <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em' }}>Welcome</div>
          <div style={{ fontSize: 15.5, color: 'var(--ink2)', lineHeight: 1.6, marginTop: 12 }}>Create your account in a few minutes, or sign in to pick up where you left off.</div>
        </> : <>
        <div className="label" style={{ letterSpacing: '.22em', fontSize: 12 }}>Savvy Bee</div>
        <div style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.08, marginTop: 18 }}>Money that<br />thinks with you.</div>
        <div style={{ fontSize: 16, color: 'var(--ink2)', lineHeight: 1.6, marginTop: 18 }}>An AI-native financial cockpit that reads your whole money life, and keeps a floor under every decision.</div>
        </>}
      </div>
      <Footer>
        <Btn onClick={() => store.set((d) => { d.stage = 'intro'; })}>Get started</Btn>
        <Btn variant="ghost" onClick={() => { if (api.on) { store.set((d) => { d.stage = 'phone'; }); return; } store.loadDemo(); toast('Signed in as the demo user'); }} style={{ marginTop: 8, color: 'var(--ink)' }}>I already have an account</Btn>
        <div className="mono" style={{ textAlign: 'center', fontSize: 10, letterSpacing: '.12em', color: 'var(--ink3)', marginTop: 14 }}>CBN-LICENSED CUSTODY · NDIC-INSURED · LAGOS, NG</div>
      </Footer>
    </div>
  );
}

const INTRO = [
  { icon: 'grid', tone: 'blue', title: 'One calm cockpit', body: 'Every account, goal and naira in a single instrument you can actually read. No more scattered apps and half-answers.' },
  { icon: 'robot', tone: 'coral', title: 'Nahl, on your side', body: 'An AI that plans with you, flags the risky move before you make it, and never lets anything breach your Safety Floor.' },
  { icon: 'hive', tone: 'teal', title: 'Money with people', body: 'Pooled goals and trusted savings circles, held in regulated custody, so saving together is finally safe.' },
];
export function Intro() {
  const [i, setI] = useState(0);
  const x = INTRO[i];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Top onBack={() => (i ? setI(i - 1) : store.set((d) => { d.stage = 'welcome'; }))} />
      <div key={i} className="screen-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 28px' }}>
        <div className="mono" style={{ fontSize: 88, fontWeight: 500, color: 'var(--input)', lineHeight: 1, marginBottom: 18 }}>{String(i + 1).padStart(2, '0')}</div>
        <Tile n={x.icon} tone={x.tone} size={56} />
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 22 }}>{x.title}</div>
        <div style={{ fontSize: 16, color: 'var(--ink2)', lineHeight: 1.6, marginTop: 12 }}>{x.body}</div>
      </div>
      <Footer>
        <div style={{ marginBottom: 22 }}><Dots n={3} i={i} /></div>
        <Btn onClick={() => (i < 2 ? setI(i + 1) : store.set((d) => { d.stage = 'phone'; }))}>{i < 2 ? 'Continue' : 'Create my account'}</Btn>
      </Footer>
    </div>
  );
}

// ---------- phone + OTP ----------
export function Phone() {
  const s = useApp();
  const [v, setV] = useState(s.user.phone);
  const digits = v.replace(/\D/g, '').replace(/^0/, '');
  const ok = digits.length === 10;
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!api.on) { store.set((d) => { d.user.phone = digits; d.stage = 'otp'; }); return; }
    setBusy(true);
    try { const r = await otpStart(digits); challenge.id = r.challengeId; store.set((d) => { d.user.phone = digits; d.stage = 'otp'; }); }
    catch (e: any) { toast(e.message); }
    setBusy(false);
  };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Top onBack={() => store.set((d) => { d.stage = 'intro'; })} />
      <Scroll pad={26}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 20 }}>What's your number?</div>
        <div style={{ fontSize: 16, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 10, marginBottom: 40 }}>We'll text a one-time code to confirm it's really you. No password to remember.</div>
        <Field label="Phone number" mono prefix="+234" value={v} onChange={(x) => setV(x.replace(/[^\d ]/g, '').slice(0, 13))} placeholder="803 000 0000" inputMode="tel" autoFocus />
      </Scroll>
      <Footer>
        <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink3)', marginBottom: 14 }}>By continuing you agree to the <span style={{ color: 'var(--ink2)' }}>Terms</span> and <span style={{ color: 'var(--ink2)' }}>Privacy Policy</span>.</div>
        <Btn disabled={!ok} loading={busy} onClick={send}>Send code</Btn>
      </Footer>
    </div>
  );
}

export function Otp() {
  const s = useApp();
  const [c, setC] = useState('');
  const [t, setT] = useState(30);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const h = setInterval(() => setT((x) => Math.max(0, x - 1)), 1000); return () => clearInterval(h); }, []);
  const p = s.user.phone;
  const verify = async () => {
    setBusy(true);
    if (!api.on) { setTimeout(() => store.set((d) => { d.stage = 'unlock'; }), 700); return; }
    try { const r = await otpVerify(challenge.id, c); store.set((d) => { d.stage = r.isNew ? 'unlock' : 'app'; }); }
    catch (e: any) { toast(e.message); setC(''); setBusy(false); }
  };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Top onBack={() => store.set((d) => { d.stage = 'phone'; })} />
      <Scroll pad={26}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 20 }}>Enter the code</div>
        <div style={{ fontSize: 16, color: 'var(--ink2)', marginTop: 10, marginBottom: 34 }}>Sent to <span className="mono" style={{ color: 'var(--ink)' }}>+234 {p.slice(0, 3)} ••• {p.slice(-3)}</span></div>
        <Code value={c} onChange={setC} />
        <div className="mono" style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink3)', marginTop: 20 }}>
          {t ? <>Didn't get it? Resend in 0:{String(t).padStart(2, '0')}</> : <button onClick={async () => { setT(30); if (api.on) { try { challenge.id = (await otpStart(p)).challengeId; } catch (e: any) { toast(e.message); return; } } toast('New code sent'); }} style={{ border: 'none', background: 'none', color: 'var(--ink)', fontFamily: 'inherit', fontSize: 13 }}>Resend code</button>}
        </div>
        {!api.on && <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink3)', marginTop: 10 }}>Demo: any 6 digits</div>}
      </Scroll>
      <Footer><Btn disabled={c.length < 6} loading={busy} onClick={verify}>Verify</Btn></Footer>
    </div>
  );
}

// ---------- unlock checklist ----------
export const STEPS = [
  { key: 'bvn', icon: 'shield', tone: 'amber', label: 'Verify BVN', time: '2 min' },
  { key: 'nin', icon: 'idcard', tone: 'blue', label: 'Verify NIN', time: '2 min' },
  { key: 'email', icon: 'mail', tone: 'blue', label: 'Add email', time: '1 min' },
  { key: 'address', icon: 'house', tone: 'teal', label: 'Proof of address', time: '2 min' },
  { key: 'profile', icon: 'user', tone: 'purple', label: 'Complete profile', time: '1 min' },
  { key: 'bank', icon: 'bank', tone: 'teal', label: 'Connect a bank', time: '1 min' },
  { key: 'goal', icon: 'arrowUp', tone: 'amber', label: 'Add first goal', time: '1 min' },
  { key: 'face', icon: 'face', tone: 'amber', label: 'Enable Face ID', time: '20 sec' },
] as const;

export function stepDone(s: ReturnType<typeof store.get>, key: string) {
  const u = s.user;
  return ({ bvn: !!u.bvn, nin: !!u.nin, email: !!u.email, address: u.addressStatus !== 'none', profile: !!(u.name && u.dob), bank: s.accounts.length > 0, goal: s.goals.length > 0, face: u.faceId } as Record<string, boolean>)[key];
}

export function Unlock() {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Top onBack={() => store.set((d) => { d.stage = 'otp'; })} />
      <Scroll pad={22}>
        <div style={{ textAlign: 'center', marginTop: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ width: 66, height: 66, borderRadius: 18, background: '#E5D3A8', display: 'grid', placeItems: 'center' }}><BeeMark s={36} c="#B8860B" /></div></div>
          <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 22 }}>Unlock your full cockpit</div>
          <div style={{ fontSize: 15.5, color: 'var(--ink2)', lineHeight: 1.55, margin: '12px 8px 22px' }}>A few quick steps arm every instrument: identity, a linked bank, your first goal. Around five minutes, and you can do any of it later.</div>
        </div>
        <div style={{ background: 'var(--card)', borderRadius: 18, padding: '4px 18px', boxShadow: 'inset 0 0 0 1px var(--border)' }}>
          {STEPS.map((x, i) => (
            <div key={x.key} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '11px 0', borderBottom: i < 7 ? '1px solid var(--border)' : 'none' }}>
              <Tile n={x.icon} tone={x.tone} size={36} icon={16} radius={10} />
              <div style={{ flex: 1, fontSize: 16 }}>{x.label}</div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--ink3)' }}>{x.time}</div>
            </div>
          ))}
        </div>
      </Scroll>
      <Footer>
        <Btn onClick={() => store.set((d) => { d.stage = 'setup'; })}>Set it up now</Btn>
        <SkipLink onClick={() => store.set((d) => { d.stage = 'app'; })}>I'll do this later</SkipLink>
      </Footer>
    </div>
  );
}

// ---------- the 8 steps (also used from inside the app to finish KYC) ----------
export function StepBvn({ onDone, onSkip, step, onBack }: StepProps) {
  const [v, setV] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ses, setSes] = useState<{ sessionId: string; hint: string; bvn: string } | null>(null);
  const [otp, setOtp] = useState('');
  const start = async () => { setBusy(true); setErr(''); try { setSes(await bvnStart(v)); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const confirm = async () => { if (!ses) return; setBusy(true); setErr(''); try { await bvnConfirm(ses.sessionId, otp, ses.bvn); setSes(null); onDone(); } catch (e: any) { setErr(e.message); } setBusy(false); };
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip}
      footer={<><Note>Your BVN is encrypted and used only to verify identity, never to move money.</Note><Btn icon="lock" disabled={!/^\d{11}$/.test(v)} loading={busy && !ses} onClick={start}>Verify BVN</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="shield" tone="amber" title="Verify your BVN" sub="Links your bank identity, required by CBN" />
      <Field label="Bank verification number" value={v} onChange={(x) => setV(x.replace(/\D/g, '').slice(0, 11))} placeholder="11-digit BVN" inputMode="numeric" error={!ses ? err : ''} hint="Don't know it? Dial *565*0# from your registered phone." />
      <Sheet open={!!ses} onClose={() => setSes(null)} title="Confirm it's you">
        <div style={{ fontSize: 14.5, color: 'var(--ink2)', lineHeight: 1.5, marginBottom: 22 }}>NIBSS sent a consent code to <span className="mono" style={{ color: 'var(--ink)' }}>{ses?.hint}</span>, the phone on your BVN. Entering it lets us read your BVN record once.</div>
        <Code value={otp} onChange={setOtp} />
        {err && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 12 }}>{err}</div>}
        <div style={{ fontSize: 12, color: 'var(--ink3)', textAlign: 'center', margin: '14px 0 20px' }}>Demo: any 6 digits. BVN 00000000000 fails.</div>
        <Btn disabled={otp.length < 6} loading={busy} onClick={confirm}>Confirm</Btn>
      </Sheet>
    </StepShell>
  );
}

export function StepNin({ onDone, onSkip, step, onBack }: StepProps) {
  const [v, setV] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => { setBusy(true); setErr(''); try { await verifyNin(v); onDone(); } catch (e: any) { setErr(e.message); } setBusy(false); };
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip}
      footer={<><Note>Encrypted end-to-end. We verify against NIMC and keep nothing else.</Note><Btn icon="lock" disabled={!/^\d{11}$/.test(v)} loading={busy} onClick={go}>Verify NIN</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="idcard" tone="blue" title="Verify your NIN" sub="National identity, unlocks higher limits" />
      <Field label="National identification number" value={v} onChange={(x) => setV(x.replace(/\D/g, '').slice(0, 11))} placeholder="11-digit NIN" inputMode="numeric" error={err} hint="Dial *346# to retrieve your NIN." />
    </StepShell>
  );
}

export function StepEmail({ onDone, onSkip, step, onBack }: StepProps) {
  const s = useApp();
  const [v, setV] = useState(s.user.email);
  const [sent, setSent] = useState(false);
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const send = () => { store.set((d) => { d.user.email = v; }); setSent(true); setTimeout(() => store.set((d) => { d.user.emailConfirmed = true; }), 3000); };
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip}
      footer={sent ? <><Btn onClick={onDone}>Continue</Btn><SkipLink onClick={() => setSent(false)}>Change email</SkipLink></> : <><Note>We'll send a confirmation link here. Statements and receipts go to this address.</Note><Btn disabled={!ok} onClick={send}>Send confirmation</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="mail" tone="blue" title="Add your email" sub="For receipts, statements & recovery" />
      {!sent ? <Field label="Email address" value={v} onChange={setV} placeholder="you@example.com" inputMode="email" autoFocus />
        : <div style={{ background: 'var(--card)', borderRadius: 16, padding: 18, boxShadow: 'inset 0 0 0 1px var(--border)' }}>
            <div style={{ fontSize: 15, fontWeight: 500 }}>Check your inbox</div>
            <div style={{ fontSize: 14, color: 'var(--ink2)', marginTop: 6, lineHeight: 1.5 }}>We sent a link to <b style={{ fontWeight: 500, color: 'var(--ink)' }}>{v}</b>. You can carry on; we'll mark it confirmed when you tap it.</div>
            <div className="mono" style={{ fontSize: 12, color: s.user.emailConfirmed ? 'var(--teal)' : 'var(--ink3)', marginTop: 12 }}>{s.user.emailConfirmed ? '✓ CONFIRMED' : 'WAITING FOR CONFIRMATION'}</div>
          </div>}
    </StepShell>
  );
}

export function StepAddress({ onDone, onSkip, step, onBack }: StepProps) {
  const s = useApp();
  const [a, setA] = useState(s.user.address);
  const [file, setFile] = useState(s.user.addressFile);
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); await submitAddress(a, file); setBusy(false); onDone(); };
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip}
      footer={<><Note>Used only to satisfy CBN address-verification rules. Never shared.</Note><Btn disabled={!a || !file} loading={busy} onClick={go}>Submit for review</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="house" tone="teal" title="Proof of address" sub="A recent utility bill or bank statement" />
      <Field label="Residential address" value={a} onChange={setA} placeholder="14 Adeola Odeku St, Victoria Island" big={false} />
      {file ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--card)', borderRadius: 16, padding: 14, boxShadow: 'inset 0 0 0 1px var(--teal)' }}>
          <Tile n="fileCheck" tone="teal" size={40} icon={18} radius={10} />
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file}</div><div style={{ fontSize: 13, color: 'var(--teal)' }}>Attached</div></div>
          <button onClick={() => setFile('')} style={{ width: 30, height: 30, borderRadius: 15, border: 'none', background: 'var(--input)', display: 'grid', placeItems: 'center' }} aria-label="Remove"><Icon n="x" s={14} c="var(--ink2)" /></button>
        </div>
      ) : (
        <label className="press" style={{ display: 'block', textAlign: 'center', borderRadius: 16, padding: '26px 16px', border: '1.5px dashed var(--border)', background: 'var(--card)' }}>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (f.size > 10e6) toast('Max 10MB'); else setFile(f.name); } }} />
          <div style={{ display: 'flex', justifyContent: 'center' }}><Tile n="upload" tone="grey" size={46} icon={20} /></div>
          <div style={{ fontSize: 16, fontWeight: 500, marginTop: 12 }}>Attach a document</div>
          <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 6, lineHeight: 1.45 }}>Utility bill, bank statement or tenancy agreement, issued in the last 3 months</div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--ink3)', marginTop: 10 }}>PDF, JPG or PNG · max 10MB</div>
        </label>
      )}
    </StepShell>
  );
}

export function StepProfile({ onDone, onSkip, step, onBack }: StepProps) {
  const s = useApp();
  const [n, setN] = useState(s.user.name);
  const [d, setD] = useState(s.user.dob);
  const fmtDob = (x: string) => { const v = x.replace(/\D/g, '').slice(0, 8); return [v.slice(0, 2), v.slice(2, 4), v.slice(4)].filter(Boolean).join(' / '); };
  const ok = n.trim().split(/\s+/).length >= 2 && d.replace(/\D/g, '').length === 8;
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip} footer={<><Btn disabled={!ok} onClick={() => { store.set((x) => { x.user.name = n.trim(); x.user.dob = d; if (x.wallet) x.wallet.accountName = `Savvy Bee / ${n.trim()}`; }); onDone(); }}>Save profile</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="user" tone="purple" title="Complete your profile" sub="A few details so Nahl can personalise" />
      <Field label="Legal name" value={n} onChange={setN} placeholder="e.g. Ope Ogundipe" big={false} hint={s.user.bvn ? 'Pre-filled from your BVN record.' : undefined} />
      <Field label="Date of birth" value={d} onChange={(x) => setD(fmtDob(x))} placeholder="DD / MM / YYYY" inputMode="numeric" big={false} />
    </StepShell>
  );
}

export function StepBank({ onDone, onSkip, step, onBack }: StepProps) {
  const s = useApp();
  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const linkedCodes = s.accounts.map((a) => a.bankCode);
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip}
      footer={<><Note>Read-only access via Open Banking. Nahl can never move money on its own.</Note><Btn disabled={!sel} onClick={() => setOpen(true)}>Connect bank</Btn>{linkedCodes.length > 0 ? <SkipLink onClick={onDone}>Continue</SkipLink> : <SkipLink onClick={onSkip} />}</>}>
      <Title icon="bank" tone="teal" title="Connect a bank" sub="Read-only, Nahl reads balances to plan" />
      {mono.institutions().map((b) => {
        const on = sel === b.code, done = linkedCodes.includes(b.code);
        return (
          <div key={b.code} className="press" onClick={() => !done && setSel(b.code)} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'var(--card)', borderRadius: 16, padding: '14px 16px', marginBottom: 10, boxShadow: `inset 0 0 0 1px ${on ? 'var(--gold-line)' : 'var(--border)'}` }}>
            <BankBadge name={b.name} />
            <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>{b.name}</div><div style={{ fontSize: 13, color: 'var(--ink2)' }}>{b.type}</div></div>
            {done ? <span className="mono" style={{ fontSize: 12, color: 'var(--teal)' }}>Linked</span>
              : <div style={{ width: 22, height: 22, borderRadius: 11, boxShadow: `inset 0 0 0 1.5px ${on ? 'var(--gold-line)' : 'var(--ink3)'}`, display: 'grid', placeItems: 'center' }}>{on && <div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--gold-line)' }} />}</div>}
          </div>
        );
      })}
      <MonoWidget bankCode={sel} open={open} onClose={() => setOpen(false)} onLinked={() => { setSel(null); toast('Bank linked'); onDone(); }} />
    </StepShell>
  );
}

export function StepGoal({ onDone, onSkip, step, onBack }: StepProps) {
  const [n, setN] = useState('');
  const [t, setT] = useState('');
  const amt = Number(t.replace(/\D/g, ''));
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip} footer={<><Btn disabled={!n || amt < 1000} onClick={() => { store.set((d) => { d.goals.push({ id: uid('g'), name: n, target: naira(amt), saved: 0, color: '#B8860B', monthly: 0, day: 1, pausedCycles: 0 }); }); onDone(); }}>Create goal</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="arrowUp" tone="amber" title="Add your first goal" sub="Give your money somewhere to go" />
      <Field label="Goal name" value={n} onChange={setN} placeholder="Laptop" big={false} />
      <Field label="Target amount" mono value={amt ? amt.toLocaleString('en-NG') : ''} onChange={setT} placeholder="500,000" inputMode="numeric" big={false} />
    </StepShell>
  );
}

export function StepFloor({ onDone, onBack, inApp }: StepProps & { inApp?: boolean }) {
  const s = useApp();
  const [v, setV] = useState(s.user.floor / 100);
  const pct = (v / 150_000) * 100;
  return (
    <StepShell onBack={onBack} label={inApp ? 'SAFETY FLOOR' : 'MEET NAHL'} footer={<><Btn onClick={() => { store.set((d) => { d.user.floor = naira(v); d.user.floorSet = true; }); onDone(); }}>{inApp ? 'Save floor' : 'Set floor & continue'}</Btn>{!inApp && <SkipLink onClick={onDone}>Decide later</SkipLink>}</>}>
      <div style={{ marginTop: 18 }}><Tile n="robot" tone="coral" size={56} /></div>
      <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 24 }}>Set your Safety Floor</div>
      <div style={{ fontSize: 15.5, color: 'var(--ink2)', lineHeight: 1.6, marginTop: 10 }}>This is the balance Nahl protects at all costs. It'll warn you before any spend, goal, or circle dips you below it: the one line it never lets you cross.</div>
      <div style={{ textAlign: 'center', marginTop: 60 }}>
        <div className="label">Your floor</div>
        <div className="mono" style={{ fontSize: 46, fontWeight: 500, letterSpacing: '-0.03em', marginTop: 10 }}>{fmt(naira(v))}</div>
      </div>
      <div style={{ position: 'relative', marginTop: 28, height: 24 }}>
        <div style={{ position: 'absolute', top: 10, left: 0, right: 0, height: 4, borderRadius: 2, background: 'var(--border)' }} />
        <div style={{ position: 'absolute', top: 10, left: 0, width: `${pct}%`, height: 4, borderRadius: 2, background: 'var(--coral)' }} />
        <div style={{ position: 'absolute', top: 2, left: `calc(${pct}% - 10px)`, width: 20, height: 20, borderRadius: 10, background: 'var(--coral)', boxShadow: '0 0 0 3px var(--bg)' }} />
        <input type="range" min={0} max={150000} step={5000} value={v} onChange={(e) => setV(Number(e.target.value))} style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, cursor: 'pointer' }} aria-label="Safety floor" />
      </div>
      <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink3)', marginTop: 4 }}><span>₦0</span><span>₦150K</span></div>
    </StepShell>
  );
}

export function StepFace({ onDone, onSkip, step, onBack }: StepProps) {
  const [scan, setScan] = useState(false);
  const go = () => { setScan(true); setTimeout(() => { store.set((d) => { d.user.faceId = true; if (!d.user.pin) d.user.pin = '1234'; }); onDone(); }, 1800); };
  return (
    <StepShell step={step} onBack={onBack} onSkip={onSkip} footer={<><Btn loading={scan} onClick={go}>Enable Face ID</Btn><SkipLink onClick={onSkip} /></>}>
      <Title icon="face" tone="amber" title="Enable Face ID" sub="Faster, safer sign-in" />
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
        <div style={{ width: 170, height: 170, borderRadius: 44, background: '#EDE1C6', display: 'grid', placeItems: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ width: 116, height: 116, borderRadius: 30, background: '#F3EBDA', boxShadow: 'inset 0 0 0 1px #E2D3B0', display: 'grid', placeItems: 'center' }}><Icon n="face" s={54} c="#B8860B" /></div>
          {scan && <div style={{ position: 'absolute', left: 16, right: 16, height: 2, background: 'var(--amber)', boxShadow: '0 0 12px var(--amber)', animation: 'scan 1.4s ease-in-out infinite' }} />}
        </div>
      </div>
      <div style={{ textAlign: 'center', fontSize: 15, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 22, padding: '0 10px' }}>Use Face ID to unlock Savvy Bee and approve payments: nothing to remember, nothing to type.</div>
    </StepShell>
  );
}

interface StepProps { onDone: () => void; onSkip: () => void; step?: number; onBack?: () => void }
function StepShell({ children, footer, step, onBack, onSkip, label }: { children: ReactNode; footer: ReactNode; step?: number; onBack?: () => void; onSkip?: () => void; label?: string }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Top onBack={onBack} step={step} onSkip={step !== undefined ? onSkip : undefined} label={label} />
      <Scroll pad={26} key={`${step}-${label}`}>{children}</Scroll>
      <Footer>{footer}</Footer>
    </div>
  );
}

const ORDER = ['bvn', 'nin', 'email', 'address', 'profile', 'bank', 'goal', 'floor', 'face'] as const;
const COMP: Record<string, any> = { bvn: StepBvn, nin: StepNin, email: StepEmail, address: StepAddress, profile: StepProfile, bank: StepBank, goal: StepGoal, floor: StepFloor, face: StepFace };

export function Setup() {
  const [i, setI] = useState(0);
  const key = ORDER[i];
  const C = COMP[key];
  const next = () => (i < ORDER.length - 1 ? setI(i + 1) : store.set((d) => { d.stage = 'armed'; }));
  const back = () => (i ? setI(i - 1) : store.set((d) => { d.stage = 'unlock'; }));
  const step = key === 'floor' ? undefined : key === 'face' ? 7 : i;
  return <C key={key} step={step} onDone={next} onSkip={next} onBack={back} />;
}

export function Armed() {
  const s = useApp();
  const all = STEPS.every((x) => stepDone(s, x.key));
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Scroll pad={22}>
        <div style={{ textAlign: 'center', marginTop: 30 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ width: 84, height: 84, borderRadius: 22, background: '#E5D3A8', display: 'grid', placeItems: 'center' }}><BeeMark s={44} c="#B8860B" /></div></div>
          <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 24 }}>{all ? 'Your cockpit is armed' : 'Your cockpit is ready'}</div>
          <div style={{ fontSize: 15.5, color: 'var(--ink2)', lineHeight: 1.55, margin: '10px 16px 24px' }}>{all ? 'Every instrument is live. Nahl has everything it needs to start planning with you.' : 'You can finish the rest any time from Home. Nahl works with whatever you have connected.'}</div>
        </div>
        <div style={{ background: 'var(--card)', borderRadius: 18, padding: '2px 18px', boxShadow: 'inset 0 0 0 1px var(--border)' }}>
          {STEPS.map((x, i) => {
            const ok = stepDone(s, x.key);
            const review = x.key === 'address' && s.user.addressStatus === 'in_review';
            return (
              <div key={x.key} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: i < 7 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ width: 28, height: 28, borderRadius: 14, background: ok ? 'var(--t-teal)' : 'var(--input)', display: 'grid', placeItems: 'center' }}><Icon n={ok ? 'check' : 'minus'} s={14} c={ok ? 'var(--teal)' : 'var(--ink3)'} w={2} /></div>
                <div style={{ flex: 1, fontSize: 16 }}>{x.label}</div>
                <div className="mono" style={{ fontSize: 12, color: review ? 'var(--amber)' : ok ? 'var(--teal)' : 'var(--ink3)' }}>{review ? 'In review' : ok ? 'Done' : 'Skipped'}</div>
              </div>
            );
          })}
        </div>
        {s.wallet && <div style={{ marginTop: 16, background: 'var(--ink)', color: 'var(--bg)', borderRadius: 16, padding: 16 }}>
          <div className="label" style={{ color: '#9C9A95' }}>Your Savvy Bee account number</div>
          <div className="mono" style={{ fontSize: 22, marginTop: 8 }}>{s.wallet.accountNumber}</div>
          <div style={{ fontSize: 13, color: '#9C9A95', marginTop: 4 }}>{s.wallet.bankName} · {s.wallet.accountName}</div>
        </div>}
      </Scroll>
      <Footer><Btn onClick={() => store.set((d) => { d.stage = 'app'; })}>Enter Savvy Bee <Icon n="arrowR" s={17} /></Btn></Footer>
    </div>
  );
}

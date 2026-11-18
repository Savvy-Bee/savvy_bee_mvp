import { useState } from 'react';
import { useApp } from '../store';
import { fmt, walletBalance, dayLabel } from '../engine';
import { Icon } from '../ui/icons';
import { Card, Header, Row, Scroll, Btn, Field, Footer, Empty, Tile, Spinner, Note } from '../ui/kit';
import { useNav } from '../nav';
import { Approve, Busy, Copy } from './shared';
import { Impact } from './transfer';
import { BILLERS, VARIATIONS, vtpass } from '../rails/mock';
import { payBill, requeryBill } from '../services';

type Cat = keyof typeof BILLERS;
const CATS: { key: Cat; label: string; icon: string; tone: string; ref: string; refLabel: string }[] = [
  { key: 'airtime', label: 'Airtime', icon: 'phone', tone: 'teal', ref: 'phone', refLabel: 'Phone number' },
  { key: 'data', label: 'Data', icon: 'data', tone: 'blue', ref: 'phone', refLabel: 'Phone number' },
  { key: 'electricity', label: 'Electricity', icon: 'bolt', tone: 'amber', ref: 'meter', refLabel: 'Meter number' },
  { key: 'tv', label: 'Cable TV', icon: 'tv', tone: 'purple', ref: 'smartcard', refLabel: 'Smartcard / IUC number' },
  { key: 'internet', label: 'Internet', icon: 'wifi', tone: 'coral', ref: 'account', refLabel: 'Account or phone number' },
];

export function Bills({ cat: initial }: { cat?: Cat }) {
  const s = useApp();
  const nav = useNav();
  const [cat, setCat] = useState<Cat | null>(initial ?? null);
  const [biller, setBiller] = useState<{ serviceID: string; name: string } | null>(null);
  const [meterType, setMeterType] = useState<'prepaid' | 'postpaid'>('prepaid');
  const [ref, setRef] = useState(initial === 'airtime' || initial === 'data' ? '0' + s.user.phone : '');
  const [cust, setCust] = useState<{ name?: string; address?: string; min?: number } | null>(null);
  const [verr, setVerr] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [plan, setPlan] = useState<{ variation_code: string; name: string; variation_amount: number } | null>(null);
  const [amt, setAmt] = useState('');
  const [step, setStep] = useState<'form' | 'review' | 'paying'>('form');
  const [approve, setApprove] = useState(false);
  const [err, setErr] = useState('');

  if (!s.wallet) return <div style={{ flex: 1 }}><Header title="Pay bills" onBack={nav.back} /><Empty icon="receipt" title="Open your wallet to pay bills" body="Bills are paid from your Savvy Bee Wallet. Verify your BVN or NIN to open it." action={<Btn onClick={() => nav.replace('kyc')}>Verify identity</Btn>} /></div>;
  const C = CATS.find((x) => x.key === cat);
  const isPhone = C?.ref === 'phone';
  const needsVerify = cat === 'electricity' || cat === 'tv' || cat === 'internet';
  const plans = biller ? VARIATIONS[biller.serviceID] : undefined;
  const value = plan ? plan.variation_amount * 100 : Number(amt.replace(/\D/g, '')) * 100;
  const bal = walletBalance(s.ledger);
  const minOk = !cust?.min || value >= cust.min * 100;
  const ready = !!biller && (isPhone ? /^0\d{10}$/.test(ref) : !!cust) && value > 0 && minOk && value <= bal && (!plans || !!plan || cat === 'airtime');

  const verify = async (code = ref) => {
    if (!biller || code.length < 10) return;
    setVerifying(true); setVerr(''); setCust(null);
    const r = await vtpass.verify({ billersCode: code, serviceID: biller.serviceID, type: meterType });
    if (r.code === '000') setCust({ name: r.content.Customer_Name, address: r.content.Address, min: r.content.Minimum_Amount });
    else setVerr(r.content.error ?? 'Could not verify');
    setVerifying(false);
  };
  const pay = async () => {
    setApprove(false); setStep('paying'); setErr('');
    try {
      const id = await payBill({ category: cat!, biller: biller!.name, serviceID: biller!.serviceID, billersCode: ref, variation: plan?.variation_code ?? (cat === 'electricity' ? meterType : undefined), plan: plan?.name, amount: value, phone: isPhone ? ref : '0' + s.user.phone, customerName: cust?.name });
      nav.replace('receipt', { id });
    } catch (e: any) { setErr(e.message); setStep('review'); }
  };

  if (step === 'paying') return <Busy label={`Paying ${biller?.name}`} />;

  if (!cat) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Pay bills" sub={`${fmt(bal)} in your wallet`} onBack={nav.back} />
      <Scroll>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {CATS.map((x) => <Card key={x.key} onClick={() => { setCat(x.key); if (x.ref === 'phone') setRef('0' + s.user.phone); }} pad={16}><Tile n={x.icon} tone={x.tone} size={40} icon={19} radius={11} /><div style={{ fontSize: 15.5, fontWeight: 500, marginTop: 14 }}>{x.label}</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2 }}>{BILLERS[x.key].length} providers</div></Card>)}
        </div>
        {s.bills.length > 0 && <><div className="label" style={{ margin: '26px 0 6px' }}>Recent</div>
          {s.bills.slice(0, 6).map((b, i, a) => <Row key={b.id} last={i === a.length - 1} onClick={() => nav.push('receipt', { id: b.id })} title={b.biller} sub={`${b.customerRef} · ${dayLabel(b.date)} · ${b.status}`} right={fmt(-b.amount)} />)}</>}
        <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 18, lineHeight: 1.5 }}>Bills run through VTpass. We check the meter or smartcard name before you pay, and hold the money until the biller confirms.</div>
      </Scroll>
    </div>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title={step === 'review' ? 'Confirm payment' : C!.label} sub={`${fmt(bal)} in your wallet`} onBack={() => (step === 'review' ? setStep('form') : biller && !initial ? (setBiller(null), setCust(null), setPlan(null)) : initial ? nav.back() : setCat(null))} />
      <Scroll>
        {step === 'form' && <>
          <div className="label" style={{ marginBottom: 10 }}>Provider</div>
          <div className="noscroll" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
            {BILLERS[cat].map((b) => <span key={b.serviceID} className="press" onClick={() => { setBiller(b); setPlan(null); setCust(null); setVerr(''); }} style={{ padding: '9px 14px', borderRadius: 22, fontSize: 14, background: biller?.serviceID === b.serviceID ? 'var(--ink)' : 'var(--card)', color: biller?.serviceID === b.serviceID ? 'var(--bg)' : 'var(--ink)', boxShadow: 'inset 0 0 0 1px var(--border)' }}>{b.name}</span>)}
          </div>
          {biller && <>
            {cat === 'electricity' && <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>{(['prepaid', 'postpaid'] as const).map((t) => <span key={t} className="press" onClick={() => { setMeterType(t); setCust(null); }} style={{ flex: 1, textAlign: 'center', padding: '10px', borderRadius: 12, fontSize: 14, textTransform: 'capitalize', background: meterType === t ? 'var(--t-amber)' : 'var(--card)', color: meterType === t ? 'var(--amber)' : 'var(--ink2)', boxShadow: `inset 0 0 0 1px ${meterType === t ? 'var(--gold-line)' : 'var(--border)'}` }}>{t}</span>)}</div>}
            <Field label={C!.refLabel} mono value={ref} onChange={(v) => { const x = v.replace(/\D/g, '').slice(0, 13); setRef(x); setCust(null); setVerr(''); if (needsVerify && x.length >= 10 && x.length !== ref.length) { /* wait for blur/button */ } }} placeholder={isPhone ? '08030000000' : cat === 'electricity' ? '1111111111111' : '7023456789'} inputMode="numeric" big={false} error={verr}
              hint={verifying ? <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Spinner s={12} c="var(--ink3)" /> Checking with {biller.name}…</span> : cust ? <span style={{ color: 'var(--teal)' }}>✓ {cust.name}{cust.address ? ` · ${cust.address}` : ''}</span> : needsVerify ? (cat === 'electricity' ? 'Sandbox: 1111111111111 delivers, 201000000000 stays pending, 300000000000 times out.' : 'We confirm the name before you pay.') : undefined} />
            {needsVerify && !cust && <div style={{ marginTop: -10, marginBottom: 20 }}><Btn variant="light" disabled={ref.length < 10} loading={verifying} onClick={() => verify()}>Check {C!.ref === 'meter' ? 'meter' : 'number'}</Btn></div>}
            {plans && cat !== 'airtime' ? <>
              <div className="label" style={{ marginBottom: 10 }}>Plan</div>
              {plans.map((p) => <div key={p.variation_code} className="press" onClick={() => setPlan(p)} style={{ display: 'flex', justifyContent: 'space-between', padding: '13px 14px', borderRadius: 12, marginBottom: 8, background: 'var(--card)', boxShadow: `inset 0 0 0 ${plan?.variation_code === p.variation_code ? 1.5 : 1}px ${plan?.variation_code === p.variation_code ? 'var(--gold-line)' : 'var(--border)'}` }}><span style={{ fontSize: 15 }}>{p.name}</span><span className="mono" style={{ fontSize: 14 }}>₦{p.variation_amount.toLocaleString('en-NG')}</span></div>)}
            </> : <>
              <Field label="Amount" mono prefix="₦" value={amt ? Number(amt).toLocaleString('en-NG') : ''} onChange={(v) => setAmt(v.replace(/\D/g, '').slice(0, 7))} placeholder="0" inputMode="numeric" error={!minOk ? `Minimum for this meter is ₦${cust?.min?.toLocaleString('en-NG')}` : value > bal ? 'More than your wallet holds' : undefined} />
              <div style={{ display: 'flex', gap: 8, marginTop: -10 }}>{(cat === 'airtime' ? [200, 500, 1000, 2000] : [2000, 5000, 10000, 20000]).map((v) => <span key={v} className="press mono" onClick={() => setAmt(String(v))} style={{ padding: '8px 12px', borderRadius: 20, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', fontSize: 13 }}>₦{v.toLocaleString('en-NG')}</span>)}</div>
            </>}
          </>}
        </>}
        {step === 'review' && <>
          <Card>
            <Row title="Provider" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{biller!.name}</span>} />
            <Row title={C!.refLabel} right={ref} />
            {cust?.name && <Row title="Name on account" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 13.5 }}>{cust.name}</span>} />}
            {plan && <Row title="Plan" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{plan.name}</span>} />}
            {cat === 'electricity' && <Row title="Meter type" right={<span style={{ fontFamily: 'var(--sans)', textTransform: 'capitalize' }}>{meterType}</span>} />}
            <Row last title={<b style={{ fontWeight: 500 }}>You pay</b>} right={<b style={{ fontWeight: 500 }}>{fmt(value)}</b>} />
          </Card>
          <div style={{ marginTop: 14 }}><Impact value={value} /></div>
          <div style={{ marginTop: 14 }}><Note icon="lock">We hold {fmt(value)} while {biller!.name} confirms. If it fails or reverses, it comes straight back.</Note></div>
          {err && <div style={{ color: 'var(--red)', fontSize: 14 }}>{err}</div>}
        </>}
      </Scroll>
      <Footer>
        {step === 'form' ? <Btn disabled={!ready} onClick={() => setStep('review')}>Continue</Btn> : <Btn icon="lock" onClick={() => setApprove(true)}>Pay {fmt(value)}</Btn>}
      </Footer>
      <Approve open={approve} onClose={() => setApprove(false)} onOk={pay} title={`Pay ${biller?.name}`} amount={fmt(value)} />
    </div>
  );
}

export function Receipt({ id }: { id: string }) {
  const s = useApp();
  const nav = useNav();
  const b = s.bills.find((x) => x.id === id);
  const [checking, setChecking] = useState(false);
  if (!b) return <div style={{ flex: 1 }}><Header onBack={nav.back} /><Empty icon="receipt" title="Receipt not found" body="" /></div>;
  const tone = b.status === 'delivered' ? ['var(--t-teal)', 'var(--teal)', 'check'] : b.status === 'pending' ? ['var(--t-amber)', 'var(--amber)', 'refresh'] : ['var(--t-red)', 'var(--red)', 'x'];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header onBack={() => nav.root()} />
      <Scroll>
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <div style={{ width: 68, height: 68, borderRadius: 34, background: tone[0], display: 'grid', placeItems: 'center', margin: '0 auto' }}>
            {b.status === 'pending' ? <Spinner s={28} c={tone[1]} /> : <Icon n={tone[2]} s={30} c={tone[1]} w={2} />}
          </div>
          <div style={{ fontSize: 24, fontWeight: 500, marginTop: 18 }}>{b.status === 'delivered' ? 'Paid' : b.status === 'pending' ? 'Processing' : b.status === 'reversed' ? 'Reversed' : 'Failed'}</div>
          <div className="mono" style={{ fontSize: 32, fontWeight: 500, marginTop: 8 }}>{fmt(b.amount)}</div>
          <div style={{ fontSize: 14.5, color: 'var(--ink2)', marginTop: 6 }}>{b.biller}{b.plan ? ` · ${b.plan}` : ''}</div>
          {b.status === 'pending' && <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 12, lineHeight: 1.5, padding: '0 10px' }}>The biller hasn't confirmed yet. Your money is on hold, not spent. We check again automatically.</div>}
          {(b.status === 'reversed' || b.status === 'failed') && <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 12 }}>{fmt(b.amount)} is back in your wallet.</div>}
        </div>
        {b.token && <div style={{ marginTop: 24, background: '#1C1917', color: '#fff', borderRadius: 18, padding: 20, textAlign: 'center' }}>
          <div className="mono" style={{ fontSize: 11, letterSpacing: '.1em', color: '#EF9F27' }}>YOUR TOKEN</div>
          <div className="mono" style={{ fontSize: 22, letterSpacing: '.04em', margin: '10px 0 6px' }}>{b.token}</div>
          <div style={{ fontSize: 13, color: '#B5B0A6', marginBottom: 12 }}>{b.units} kWh · meter {b.customerRef}</div>
          <Copy text={b.token.replace(/-/g, '')} label="Copy token" />
        </div>}
        <Card style={{ marginTop: 18 }}>
          {b.customerName && <Row title="Name" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 13.5 }}>{b.customerName}</span>} />}
          <Row title="Number" right={b.customerRef} />
          <Row title="Date" right={new Date(b.date).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} />
          <Row last title="Request ID" right={<span style={{ fontSize: 10.5 }}>{b.requestId}</span>} />
        </Card>
      </Scroll>
      <Footer>
        {b.status === 'pending' ? <Btn variant="light" loading={checking} onClick={async () => { setChecking(true); await requeryBill(b.id); setChecking(false); }}>Check status now</Btn> : <Btn onClick={() => nav.root()}>Done</Btn>}
      </Footer>
    </div>
  );
}

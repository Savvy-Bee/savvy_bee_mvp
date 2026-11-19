import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { fmt, ordinal, consequence, limitLeft, walletBalance, tierOf, safeToSpend } from '../engine';
import { TIERS, TRANSFER_FEE } from '../config';
import { Icon } from '../ui/icons';
import { Card, Header, Row, Scroll, Btn, Field, Footer, Empty, BankBadge, Spinner, Sheet, Tile } from '../ui/kit';
import { Seg, Chips, Avatar } from '../ui/kit2';
import { useNav } from '../nav';
import { Approve, Busy } from './shared';
import { NG_BANKS } from '../rails/mock';
import { resolveAccount, sendMoney } from '../services';

export function Transfer() {
  const s = useApp();
  const nav = useNav();
  const [step, setStep] = useState<'who' | 'amount' | 'review' | 'sending' | 'done'>('who');
  const [bank, setBank] = useState<{ code: string; name: string } | null>(null);
  const [pick, setPick] = useState(false);
  const [acct, setAcct] = useState('');
  const [name, setName] = useState('');
  const [resolving, setResolving] = useState(false);
  const [rerr, setRerr] = useState('');
  const [amt, setAmt] = useState('');
  const [memo, setMemo] = useState('');
  const [approve, setApprove] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; ref: string; fee: number; message: string } | null>(null);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'Quick send' | 'Ask Nahl'>('Quick send');
  const [how, setHow] = useState<'Account no.' | 'Contacts' | '@ / phone'>('Account no.');
  const [tag, setTag] = useState('');
  const [ask, setAsk] = useState('');
  const CONTACTS = [{ n: 'ADAEZE NWOSU', b: '058', bn: 'GTBank', a: '0123456712' }, { n: 'TUNDE BAKARE', b: '044', bn: 'Access Bank', a: '0691234501' }, { n: 'CHIDINMA OKAFOR', b: '50211', bn: 'Kuda', a: '2001234533' }, { n: 'EMEKA OBI', b: '057', bn: 'Zenith Bank', a: '2081234544' }];
  const pickContact = (c: typeof CONTACTS[number]) => { setBank({ code: c.b, name: c.bn }); setAcct(c.a); setHow('Account no.'); };
  const runAsk = () => {
    const amt = ask.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s?(k|m)?/i);
    const c = CONTACTS.find((x) => ask.toLowerCase().includes(x.n.split(' ')[0].toLowerCase()));
    if (!c) { setErr('I couldn\'t match a contact. Try a first name like Tunde or Adaeze.'); return; }
    setErr(''); pickContact(c); if (amt) setAmt(String(Math.round(parseFloat(amt[1]) * (amt[2]?.toLowerCase() === 'k' ? 1e3 : amt[2]?.toLowerCase() === 'm' ? 1e6 : 1))));
    setMemo(ask.match(/for (.+)$/i)?.[1] ?? ''); setMode('Quick send');
  };

  useEffect(() => {
    setName(''); setRerr('');
    if (acct.length !== 10 || !bank) return;
    let live = true; setResolving(true);
    resolveAccount(acct, bank.code).then((n) => live && setName(n)).catch((e) => live && setRerr(e.message)).finally(() => live && setResolving(false));
    return () => { live = false; };
  }, [acct, bank]);

  if (!s.wallet) return <div style={{ flex: 1 }}><Header title="Transfer" onBack={nav.back} /><Empty icon="wallet" title="Open your wallet to send money" body="Transfers go out of your Savvy Bee Wallet. Verify your BVN or NIN to open it." action={<Btn onClick={() => nav.replace('kyc')}>Verify identity</Btn>} /></div>;

  const value = Number(amt.replace(/\D/g, '')) * 100;
  const fee = TRANSFER_FEE(value);
  const c = consequence(s, value + fee);
  const left = limitLeft(s);
  const bal = walletBalance(s.ledger);
  const tooMuch = value + fee > bal;
  const overLimit = value > left;
  const recent = [...new Map(s.ledger.filter((e) => e.kind === 'transfer' && e.counterparty).map((e) => [e.counterparty, e])).values()].slice(-3).reverse();

  const send = async () => {
    setApprove(false); setStep('sending'); setErr('');
    try { const r = await sendMoney({ bankCode: bank!.code, bankName: bank!.name, accountNumber: acct, accountName: name, amount: value, narration: memo || 'Sent with Savvy Bee' }); setResult(r); setStep('done'); }
    catch (e: any) { setErr(e.message); setStep('review'); }
  };

  if (step === 'sending') return <Busy label={`Sending ${fmt(value)} to ${name}`} />;
  if (step === 'done' && result) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Scroll>
        <div style={{ textAlign: 'center', marginTop: 70 }}>
          <div style={{ width: 70, height: 70, borderRadius: 35, background: result.ok ? 'var(--t-teal)' : 'var(--t-red)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n={result.ok ? 'check' : 'x'} s={32} c={result.ok ? 'var(--teal)' : 'var(--red)'} w={2} /></div>
          <div style={{ fontSize: 26, fontWeight: 500, marginTop: 22 }}>{result.ok ? 'Sent' : 'It didn’t go through'}</div>
          <div className="mono" style={{ fontSize: 34, fontWeight: 500, marginTop: 10 }}>{fmt(value)}</div>
          <div style={{ fontSize: 15, color: 'var(--ink2)', marginTop: 8 }}>{result.ok ? `to ${name} · ${bank!.name}` : `${result.message}. The money is back in your wallet.`}</div>
        </div>
        <Card style={{ marginTop: 30 }}>
          <Row title="Recipient" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 13.5 }}>{name}</span>} />
          <Row title="Account" right={`${bank!.name} · ${acct}`} />
          <Row title="Fee" right={result.ok ? fmt(result.fee) : '₦0'} />
          <Row title="Reference" last right={<span style={{ fontSize: 11 }}>{result.ref}</span>} />
        </Card>
      </Scroll>
      <Footer><Btn onClick={() => nav.root()}>Done</Btn>{!result.ok && <Btn variant="ghost" onClick={() => setStep('review')}>Try again</Btn>}</Footer>
    </div>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title={step === 'who' ? 'Send / Pay' : step === 'amount' ? 'How much?' : 'Check and send'} sub={step === 'who' ? `${fmt(bal)} in your wallet` : `To ${name}`} onBack={() => (step === 'who' ? nav.back() : setStep(step === 'review' ? 'amount' : 'who'))} />
      <Scroll>
        {step === 'who' && <Seg options={['Quick send', 'Ask Nahl'] as any} value={mode} onChange={setMode as any} style={{ marginBottom: 14 }} />}
        {step === 'who' && mode === 'Ask Nahl' && <>
          <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5, marginBottom: 12 }}>Say it the way you would to a friend. Nahl fills in the details and checks your floor before anything moves.</div>
          <textarea value={ask} onChange={(e) => setAsk(e.target.value)} rows={3} placeholder="Send Tunde 15k for rent share" style={{ width: '100%', borderRadius: 14, border: 'none', background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', padding: 14, fontSize: 16, fontFamily: 'inherit', color: 'var(--ink)', resize: 'none', outline: 'none' }} />
          {err && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{err}</div>}
          <div style={{ marginTop: 12 }}><Btn disabled={ask.length < 4} onClick={runAsk}>Fill it in</Btn></div>
        </>}
        {step === 'who' && mode === 'Quick send' && <div style={{ marginBottom: 18 }}><Chips options={['Account no.', 'Contacts', '@ / phone'] as any} value={how} onChange={setHow as any} /></div>}
        {step === 'who' && mode === 'Quick send' && how === 'Contacts' && CONTACTS.map((c) => <Row key={c.a} onClick={() => pickContact(c)} left={<Avatar name={c.n} size={38} />} title={c.n.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase())} sub={`${c.bn} · ${c.a}`} />)}
        {step === 'who' && mode === 'Quick send' && how === '@ / phone' && <>
          <Field label="Savvy Bee @tag or phone" value={tag} onChange={setTag} placeholder="@tunde or 0803 000 0000" big={false} hint={tag.length > 3 ? <span style={{ color: 'var(--teal)' }}>✓ Tunde Bakare · Savvy Bee user · instant and free</span> : 'Sends to another Savvy Bee wallet instantly, no fee.'} />
          <Btn disabled={tag.length < 4} onClick={() => { setBank({ code: '090567', name: 'Savvy Bee' }); setAcct('7812340001'); setHow('Account no.'); }}>Use this person</Btn>
        </>}
        {step === 'who' && mode === 'Quick send' && how === 'Account no.' && <>
          <div className="label" style={{ marginBottom: 10 }}>Bank</div>
          <div className="press" onClick={() => setPick(true)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0 14px', borderBottom: '1px solid var(--border)', marginBottom: 26 }}>
            {bank ? <BankBadge name={bank.name} size={34} /> : <Tile n="bank" tone="grey" size={34} icon={16} radius={9} />}
            <div style={{ flex: 1, fontSize: 17, color: bank ? 'var(--ink)' : 'var(--ink3)' }}>{bank?.name ?? 'Choose a bank'}</div><Icon n="down" s={18} c="var(--ink3)" />
          </div>
          <Field label="Account number" mono value={acct} onChange={(v) => setAcct(v.replace(/\D/g, '').slice(0, 10))} placeholder="0123456789" inputMode="numeric" error={rerr}
            hint={resolving ? <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Spinner s={12} c="var(--ink3)" /> Checking the name with the bank…</span> : name ? <span style={{ color: 'var(--teal)', display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icon n="check" s={14} /> {name}</span> : 'We confirm the name before you send. Ending in 0000 fails (demo).'} />
          {recent.length > 0 && <><div className="label" style={{ margin: '10px 0 6px' }}>Recent</div>{recent.map((e) => <Row key={e.id} onClick={() => { const [bn, an] = (e.counterparty ?? '').split(' · '); const b = NG_BANKS.find((x) => x.name === bn); if (b) { setBank(b); setAcct(an); } }} left={<Tile n="user" tone="grey" size={36} icon={16} radius={18} />} title={e.narration.replace('To ', '')} sub={e.counterparty} />)}</>}
        </>}

        {step === 'amount' && <>
          <Field label="Amount" mono prefix="₦" value={amt ? Number(amt.replace(/\D/g, '')).toLocaleString('en-NG') : ''} onChange={(v) => setAmt(v.replace(/\D/g, '').slice(0, 9))} placeholder="0" inputMode="numeric" autoFocus
            error={tooMuch ? `You have ${fmt(bal)} in your wallet` : overLimit ? `${TIERS[tierOf(s.user)].name} lets you send ${fmt(left)} more today` : undefined} />
          <Field label="What's it for? (optional)" value={memo} onChange={setMemo} placeholder="Rent share, Owambe aso-ebi…" big={false} />
          {value > 0 && !tooMuch && <Impact value={value + fee} />}
        </>}

        {step === 'review' && <>
          <Card>
            <Row title="To" right={<span style={{ fontFamily: 'var(--sans)', fontSize: 14 }}>{name}</span>} />
            <Row title="Bank" right={`${bank!.name} · ${acct}`} />
            <Row title="Amount" right={fmt(value)} />
            <Row title="Fee" right={fmt(fee)} />
            <Row last title={<b style={{ fontWeight: 500 }}>Total</b>} right={<b style={{ fontWeight: 500 }}>{fmt(value + fee)}</b>} />
          </Card>
          <div style={{ marginTop: 14 }}><Impact value={value + fee} /></div>
          {err && <div style={{ color: 'var(--red)', fontSize: 14, marginTop: 12 }}>{err}</div>}
        </>}
      </Scroll>
      <Footer>
        {step === 'who' && mode === 'Quick send' && <Btn disabled={!name} onClick={() => setStep('amount')}>Continue</Btn>}
        {step === 'amount' && <Btn disabled={!value || tooMuch || overLimit} onClick={() => setStep('review')}>Review</Btn>}
        {step === 'review' && <Btn icon="lock" onClick={() => setApprove(true)}>{c.breachesFloor ? 'Send anyway' : 'Send'} {fmt(value)}</Btn>}
      </Footer>
      <Sheet open={pick} onClose={() => setPick(false)} title="Choose a bank">
        {NG_BANKS.map((b) => <Row key={b.code} onClick={() => { setBank(b); setPick(false); }} left={<BankBadge name={b.name} size={34} />} title={b.name} />)}
      </Sheet>
      <Approve open={approve} onClose={() => setApprove(false)} onOk={send} title={`Send to ${name}`} amount={fmt(value)} />
    </div>
  );
}

/** Live impact preview: what this does to safe-to-spend and the floor, before you send. */
export function Impact({ value }: { value: number }) {
  const s = useApp();
  const c = consequence(s, value);
  const sts = safeToSpend(s);
  const tone = c.breachesFloor ? 'var(--red)' : 'var(--teal)';
  return (
    <div style={{ background: 'var(--card)', borderRadius: 16, padding: 16, boxShadow: `inset 3px 0 0 ${c.breachesFloor ? 'var(--red)' : 'var(--coral)'}, inset 0 0 0 1px var(--border)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><Tile n="robot" tone="coral" size={26} icon={13} radius={13} /><div style={{ fontSize: 14, fontWeight: 500 }}>Nahl</div></div>
      <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>
        {c.short ? <span style={{ color: 'var(--red)' }}>That's more than your wallet holds.</span>
          : c.breachesFloor ? <>This takes you <span style={{ color: 'var(--red)' }}>{fmt(s.user.floor - (c.after - sts.bills))} under your Safety Floor</span> once {sts.due.length} bills land{c.billsAtRisk.length ? <>, and <b style={{ fontWeight: 500 }}>{c.billsAtRisk[0].name}</b> on the {ordinal(c.billsAtRisk[0].day)} could bounce</> : ''}.</>
          : <>Fine. Safe to spend goes from {fmt(sts.value)} to <span style={{ color: tone }}>{fmt(c.safeAfter)}</span>. Bills and your floor stay covered.</>}
      </div>
    </div>
  );
}

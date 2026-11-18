import { useState } from 'react';
import { useApp } from '../store';
import { walletBalance, heldAmount, fmt, dayLabel, capRoom, tierOf } from '../engine';
import { TIERS } from '../config';
import { Icon } from '../ui/icons';
import { Card, Header, Row, Scroll, Tile, Btn, Section, Empty, BankBadge, Field, Footer, toast } from '../ui/kit';
import { useNav } from '../nav';
import { Copy, Approve } from './shared';
import { TierCard } from './spend';
import { fundFromBank, simulateInflow } from '../services';

export function Wallet({ request }: { request?: boolean }) {
  const s = useApp();
  const nav = useNav();
  if (!s.wallet) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Savvy Bee Wallet" onBack={nav.back} />
      <Empty icon="wallet" title="No account number yet" body="Your Savvy Bee Wallet is a real bank account number in your name. CBN rules need your BVN or NIN before we can open it." action={<Btn onClick={() => nav.replace('kyc')}>Verify my identity</Btn>} />
    </div>
  );
  const w = s.wallet;
  const bal = walletBalance(s.ledger), held = heldAmount(s.ledger);
  const entries = [...s.ledger].filter((e) => e.kind !== 'opening' || e.amount).reverse();
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title={request ? 'Request money' : 'Savvy Bee Wallet'} onBack={nav.back} />
      <Scroll>
        <div style={{ background: '#1C1917', color: '#fff', borderRadius: 20, padding: 22 }}>
          <div className="mono" style={{ fontSize: 11, letterSpacing: '.1em', color: '#EF9F27' }}>● TRANSACTABLE</div>
          <div className="mono" style={{ fontSize: 34, fontWeight: 500, marginTop: 14 }}>{fmt(bal)}</div>
          {held > 0 && <div style={{ fontSize: 13, color: '#B5B0A6', marginTop: 4 }}>{fmt(held)} on hold for payments in progress</div>}
          <div style={{ height: 1, background: '#3A3835', margin: '18px 0' }} />
          <div className="mono" style={{ fontSize: 11, letterSpacing: '.1em', color: '#9C9A95' }}>ACCOUNT NUMBER</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
            <div className="mono" style={{ fontSize: 24, letterSpacing: '.04em' }}>{w.accountNumber.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')}</div>
            <Copy text={w.accountNumber} />
          </div>
          <div style={{ fontSize: 13.5, color: '#B5B0A6', marginTop: 6 }}>{w.bankName} · {w.accountName}</div>
        </div>
        {request ? (
          <>
            <div style={{ fontSize: 15, color: 'var(--ink2)', lineHeight: 1.55, marginTop: 18 }}>Anyone can pay you from any Nigerian bank app. Share these details; money lands instantly and Nahl tells you who it's from.</div>
            <Card style={{ marginTop: 14 }}>
              <div className="mono" style={{ fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{`Pay ${w.accountName.replace('Savvy Bee / ', '')}\n${w.bankName}\n${w.accountNumber}`}</div>
              <div style={{ marginTop: 12 }}><Copy text={`${w.accountName}\n${w.bankName}\n${w.accountNumber}`} label="Copy details" /></div>
            </Card>
            <DemoInflow />
          </>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 14 }}>
              {([['Add money', 'arrowDown', 'fund'], ['Transfer', 'arrowR', 'transfer'], ['Pay bills', 'receipt', 'bills']] as const).map(([l, i, r]) => (
                <Card key={l} onClick={() => nav.push(r)} pad={14} style={{ textAlign: 'center' }}><Icon n={i} s={20} /><div style={{ fontSize: 13.5, fontWeight: 500, marginTop: 8 }}>{l}</div></Card>
              ))}
            </div>
            <div style={{ marginTop: 14 }}><TierCard /></div>
            <Section>Wallet activity</Section>
            {entries.length ? entries.map((e, i) => (
              <Row key={e.id} last={i === entries.length - 1} title={e.narration}
                sub={<>{e.status === 'held' ? <span style={{ color: 'var(--amber)' }}>Processing · </span> : e.status === 'released' ? <span style={{ color: 'var(--red)' }}>Reversed · </span> : null}{e.counterparty ? `${e.counterparty} · ` : ''}{dayLabel(e.date)}</>}
                right={<span style={{ color: e.status === 'released' ? 'var(--ink3)' : e.amount > 0 ? 'var(--teal)' : 'var(--ink)', textDecoration: e.status === 'released' ? 'line-through' : 'none' }}>{fmt(e.amount, { sign: true })}</span>} />
            )) : <Empty icon="wallet" title="Nothing yet" body="Add money to get started." />}
          </>
        )}
      </Scroll>
    </div>
  );
}

function DemoInflow() {
  const s = useApp();
  const [amt, setAmt] = useState('25000');
  return (
    <Card style={{ marginTop: 14, background: 'var(--input)', boxShadow: 'none' }}>
      <div className="label" style={{ marginBottom: 8 }}>Demo control · simulate a payment in</div>
      <div style={{ fontSize: 13, color: 'var(--ink2)', lineHeight: 1.5, marginBottom: 12 }}>Fires the same webhook Flutterwave sends when someone pays your NUBAN. Tier caps apply: {TIERS[tierOf(s.user)].name} can hold {capRoom(s) === Infinity ? 'any amount' : `${fmt(capRoom(s))} more`}.</div>
      <div style={{ display: 'flex', gap: 10 }}>
        <input value={Number(amt.replace(/\D/g, '') || 0).toLocaleString('en-NG')} inputMode="numeric" onChange={(e) => setAmt(e.target.value.replace(/\D/g, ''))} className="mono" style={{ flex: 1, height: 46, borderRadius: 12, border: 'none', background: 'var(--card)', padding: '0 14px', fontSize: 16, color: 'var(--ink)', outline: 'none' }} />
        <Btn style={{ width: 120, height: 46 }} onClick={() => { const r = simulateInflow(Number(amt)); toast(r.ok ? `₦${Number(amt).toLocaleString('en-NG')} received` : r.reason === 'balance_cap' ? 'Returned: over your balance cap' : 'Failed'); }}>Send in</Btn>
      </div>
    </Card>
  );
}

export function Fund({ from }: { from?: string }) {
  const s = useApp();
  const nav = useNav();
  const [src, setSrc] = useState<string | null>(from ?? null);
  const [amt, setAmt] = useState('');
  const [busy, setBusy] = useState(false);
  const [approve, setApprove] = useState(false);
  const [err, setErr] = useState('');
  const a = s.accounts.find((x) => x.id === src);
  const value = Number(amt.replace(/\D/g, '')) * 100;
  if (!s.wallet) return <div style={{ flex: 1 }}><Header title="Add money" onBack={nav.back} /><Empty icon="wallet" title="Open your wallet first" body="Verify your BVN or NIN and we'll create your account number." action={<Btn onClick={() => nav.replace('kyc')}>Verify identity</Btn>} /></div>;
  const go = async () => { setApprove(false); setBusy(true); setErr(''); try { await fundFromBank(a!.id, value); toast(`${fmt(value)} added from ${a!.name}`); nav.back(); } catch (e: any) { setErr(e.message); } setBusy(false); };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Header title="Add money" onBack={nav.back} />
      <Scroll>
        {!a ? (
          <>
            <Section style={{ marginTop: 6 }}>Bank transfer to your account number</Section>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div><div className="mono" style={{ fontSize: 20 }}>{s.wallet.accountNumber}</div><div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 2 }}>{s.wallet.bankName}</div></div>
                <Copy text={s.wallet.accountNumber} />
              </div>
              <div style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 10, lineHeight: 1.5 }}>Send from any bank app. It lands in seconds.</div>
            </Card>
            <Section>Pull from a linked bank</Section>
            {s.accounts.length ? s.accounts.map((x) => <Row key={x.id} onClick={() => setSrc(x.id)} left={<BankBadge name={x.name} />} title={x.name} sub={`${fmt(x.balance)} available`} right={<Icon n="chev" s={16} c="var(--ink3)" />} />)
              : <Row onClick={() => nav.push('linkBank')} left={<Tile n="plus" tone="grey" size={40} radius={10} />} title="Link a bank" sub="Then top up in one tap" />}
            <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 12, lineHeight: 1.5 }}>Pulls use Mono DirectPay: your bank asks you to approve each debit. Savvy Bee can't pull money on its own.</div>
            <div style={{ marginTop: 10 }}><DemoInflow /></div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 26 }}>
              <BankBadge name={a.name} /><div style={{ flex: 1 }}><div style={{ fontSize: 15.5, fontWeight: 500 }}>From {a.name}</div><div style={{ fontSize: 13, color: 'var(--ink2)' }}>{fmt(a.balance)} available</div></div>
              {!from && <button onClick={() => setSrc(null)} style={{ border: 'none', background: 'none', color: 'var(--ink2)', fontSize: 14 }}>Change</button>}
            </div>
            <Field label="Amount" mono prefix="₦" value={amt ? Number(amt.replace(/\D/g, '')).toLocaleString('en-NG') : ''} onChange={(v) => setAmt(v.replace(/\D/g, ''))} placeholder="0" inputMode="numeric" autoFocus error={err} />
            <div style={{ display: 'flex', gap: 8 }}>{[10000, 50000, 100000].map((v) => <span key={v} className="press mono" onClick={() => setAmt(String(v))} style={{ padding: '8px 12px', borderRadius: 20, background: 'var(--card)', boxShadow: 'inset 0 0 0 1px var(--border)', fontSize: 13 }}>₦{v.toLocaleString('en-NG')}</span>)}</div>
          </>
        )}
      </Scroll>
      {a && <Footer><Btn disabled={!value} loading={busy} onClick={() => setApprove(true)}>Add {value ? fmt(value) : 'money'}</Btn></Footer>}
      <Approve open={approve} onClose={() => setApprove(false)} onOk={go} title={`Approve the debit from ${a?.name}`} amount={fmt(value)} />
    </div>
  );
}

// The Mono Connect widget, as the user sees it. Live: open data.mono_url (or the SDK) instead.
import { useState } from 'react';
import { Sheet, Btn, Field, BankBadge, Note, Spinner } from '../ui/kit';
import { Icon } from '../ui/icons';
import { linkBank } from '../services';
import { bankByCode } from '../rails/synth';

export function MonoWidget({ bankCode, open, onClose, onLinked }: { bankCode: string | null; open: boolean; onClose: () => void; onLinked: (id: string) => void }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [phase, setPhase] = useState<'login' | 'linking' | 'done' | 'error'>('login');
  const [err, setErr] = useState('');
  const bank = bankCode ? bankByCode(bankCode) : null;
  const close = () => { setPhase('login'); setErr(''); setU(''); setP(''); onClose(); };
  const go = async () => {
    if (!bankCode) return;
    setPhase('linking'); setErr('');
    try { const id = await linkBank(bankCode, u, p); setPhase('done'); setTimeout(() => { onLinked(id); close(); }, 900); }
    catch (e: any) { setErr(e.message); setPhase('error'); }
  };
  return (
    <Sheet open={open && !!bank} onClose={phase === 'linking' ? () => {} : close}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div className="label">Secured by Mono</div>
        <button onClick={close} style={{ border: 'none', background: 'none' }} aria-label="Close"><Icon n="x" s={20} c="var(--ink2)" /></button>
      </div>
      {bank && (phase === 'login' || phase === 'error') && <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <BankBadge name={bank.name} size={44} />
          <div><div style={{ fontSize: 18, fontWeight: 500 }}>Log in to {bank.name}</div><div style={{ fontSize: 13, color: 'var(--ink2)' }}>Use your internet banking details</div></div>
        </div>
        <Field big={false} label="Username or account number" value={u} onChange={setU} placeholder="0123456789" autoFocus />
        <Field big={false} label="Password" type="password" value={p} onChange={setP} placeholder="••••••••" error={phase === 'error' ? err : undefined} hint="Demo: anything works. Type “wrong” to see a failure." />
        <Note icon="lock">Savvy Bee never sees these details. Mono gets read-only access: balances and transactions, never the ability to move money.</Note>
        <Btn disabled={!u || !p} onClick={go}>{phase === 'error' ? 'Try again' : 'Connect'}</Btn>
      </>}
      {phase === 'linking' && <div style={{ textAlign: 'center', padding: '40px 0 50px' }}><Spinner s={30} /><div style={{ marginTop: 18, fontSize: 16, fontWeight: 500 }}>Linking {bank?.name}</div><div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 6 }}>Pulling balances and 90 days of transactions</div></div>}
      {phase === 'done' && <div style={{ textAlign: 'center', padding: '40px 0 50px' }}><div style={{ width: 56, height: 56, borderRadius: 28, background: 'var(--t-teal)', display: 'grid', placeItems: 'center', margin: '0 auto' }}><Icon n="check" s={26} c="var(--teal)" /></div><div style={{ marginTop: 16, fontSize: 16, fontWeight: 500 }}>{bank?.name} linked</div><div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 6 }}>View only. Nahl can read it, nothing can move it.</div></div>}
    </Sheet>
  );
}

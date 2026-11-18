import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { fmt } from '../engine';
import { Icon } from '../ui/icons';
import { Sheet, Code, Btn, Spinner } from '../ui/kit';
import { useNav } from '../nav';

export function useMoney() {
  const s = useApp();
  return (k: number, o?: Parameters<typeof fmt>[1]) => (s.hide ? '₦••••••' : fmt(k, o));
}

/** Ask Nahl bar that sits above the tab bar. */
export function AskBar({ placeholder = 'Ask Nahl anything...' }: { placeholder?: string }) {
  const nav = useNav();
  return (
    <div style={{ padding: '8px 16px 8px', flex: 'none', background: 'linear-gradient(to top, var(--bg) 70%, transparent)' }}>
      <div className="press" onClick={() => nav.go('nahl')} style={{ height: 52, borderRadius: 26, background: 'var(--input)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px 0 10px' }}>
        <div style={{ width: 34, height: 34, borderRadius: 17, background: 'var(--card)', display: 'grid', placeItems: 'center' }}><Icon n="robot" s={17} c="var(--amber)" /></div>
        <div style={{ flex: 1, fontSize: 15.5, color: 'var(--ink3)' }}>{placeholder}</div>
        <Icon n="mic" s={18} c="var(--ink2)" />
      </div>
    </div>
  );
}

/** Face ID first, PIN fallback. Calls onOk once approved. */
export function Approve({ open, onClose, onOk, title, amount }: { open: boolean; onClose: () => void; onOk: () => void; title: string; amount?: string }) {
  const s = useApp();
  const [mode, setMode] = useState<'face' | 'pin'>('face');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!open) { setPin(''); setErr(''); setMode(s.user.faceId ? 'face' : 'pin'); return; }
    if (s.user.faceId && mode === 'face') { const t = setTimeout(() => { onOk(); }, 1400); return () => clearTimeout(t); }
  }, [open, mode]);
  useEffect(() => {
    if (pin.length === 4) { if (pin === (s.user.pin || '1234')) onOk(); else { setErr('Wrong PIN'); setPin(''); } }
  }, [pin]);
  return (
    <Sheet open={open} onClose={onClose}>
      <div style={{ textAlign: 'center', padding: '6px 0 4px' }}>
        <div style={{ fontSize: 15, color: 'var(--ink2)' }}>{title}</div>
        {amount && <div className="mono" style={{ fontSize: 32, fontWeight: 500, marginTop: 6 }}>{amount}</div>}
      </div>
      {mode === 'face' && s.user.faceId ? (
        <div style={{ textAlign: 'center', padding: '22px 0 10px' }}>
          <div style={{ width: 92, height: 92, borderRadius: 26, background: '#EDE1C6', display: 'grid', placeItems: 'center', margin: '0 auto', position: 'relative', overflow: 'hidden' }}>
            <Icon n="face" s={44} c="#B8860B" />
            <div style={{ position: 'absolute', left: 10, right: 10, height: 2, background: 'var(--amber)', animation: 'scan 1.2s ease-in-out infinite' }} />
          </div>
          <div style={{ fontSize: 14, color: 'var(--ink2)', marginTop: 14 }}>Looking for you…</div>
          <Btn variant="ghost" onClick={() => setMode('pin')} style={{ marginTop: 10 }}>Use PIN instead</Btn>
        </div>
      ) : (
        <div style={{ padding: '22px 30px 10px' }}>
          <Code length={4} value={pin} onChange={setPin} secret />
          <div style={{ textAlign: 'center', fontSize: 12.5, color: err ? 'var(--red)' : 'var(--ink3)', marginTop: 12 }}>{err || 'Enter your 4-digit PIN (demo: 1234)'}</div>
        </div>
      )}
    </Sheet>
  );
}

export function Busy({ label }: { label: string }) {
  return <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}><div style={{ textAlign: 'center' }}><Spinner s={30} /><div style={{ marginTop: 14, fontSize: 15, color: 'var(--ink2)' }}>{label}</div></div></div>;
}

export function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <button className="press" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); } catch { setOk(false); } }}
    style={{ border: 'none', background: 'var(--input)', borderRadius: 20, padding: '7px 12px', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink)' }}>
    <Icon n={ok ? 'check' : 'copy'} s={14} />{ok ? 'Copied' : label}</button>;
}

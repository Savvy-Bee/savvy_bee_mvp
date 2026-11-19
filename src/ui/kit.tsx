import { useWide } from './layout';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './icons';

export const TINT: Record<string, [string, string]> = {
  amber: ['var(--t-amber)', 'var(--amber)'], blue: ['var(--t-blue)', 'var(--blue)'], teal: ['var(--t-teal)', 'var(--teal)'],
  purple: ['var(--t-purple)', 'var(--indigo)'], coral: ['var(--t-coral)', 'var(--coral)'], red: ['var(--t-red)', 'var(--red)'], grey: ['var(--input)', 'var(--ink2)'],
};

export function Tile({ n, tone = 'amber', size = 52, icon = 22, radius }: { n: string; tone?: keyof typeof TINT | string; size?: number; icon?: number; radius?: number }) {
  const [bg, fg] = TINT[tone] ?? TINT.amber;
  return <div style={{ width: size, height: size, borderRadius: radius ?? size * 0.27, background: bg, display: 'grid', placeItems: 'center', flex: 'none' }}><Icon n={n} s={icon} c={fg} /></div>;
}

export function Btn({ children, onClick, disabled, variant = 'primary', icon, loading, style }: { children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: 'primary' | 'ghost' | 'outline' | 'light' | 'danger'; icon?: string; loading?: boolean; style?: CSSProperties }) {
  const base: CSSProperties = { width: '100%', height: 52, borderRadius: 50, border: 'none', fontSize: 15, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: disabled ? 'default' : 'pointer', flex: '0 1 auto', minWidth: 0, padding: '0 14px' };
  const v: Record<string, CSSProperties> = {
    primary: { background: disabled ? 'var(--input)' : 'var(--ink)', color: disabled ? 'var(--ink3)' : 'var(--bg)' },
    ghost: { background: 'transparent', color: 'var(--ink2)', height: 40 },
    outline: { background: 'transparent', color: 'var(--ink)', border: '0.5px solid var(--border)', boxShadow: 'inset 0 0 0 1px var(--border)' },
    light: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'inset 0 0 0 1px var(--border)' },
    danger: { background: 'var(--t-red)', color: 'var(--red)' },
  };
  return (
    // Shrinks to fit when it shares a row (long labels end in "..."), but never shrinks in height.
    <button className={disabled ? '' : 'press'} disabled={disabled || loading} onClick={onClick} style={{ ...base, ...v[variant], ...style, minHeight: style?.height ?? v[variant].height ?? base.height }}>
      {loading ? <Spinner c={variant === 'primary' ? 'var(--bg)' : 'var(--ink)'} /> : <>{icon && <Icon n={icon} s={17} />}<span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{children}</span></>}
    </button>
  );
}

export const Spinner = ({ c = 'var(--ink)', s = 18 }: { c?: string; s?: number }) => (
  <span style={{ width: s, height: s, borderRadius: '50%', border: `2px solid ${c}`, borderRightColor: 'transparent', animation: 'spin .8s linear infinite', display: 'inline-block' }} />
);

export function Field({ label, value, onChange, placeholder, mono, prefix, type = 'text', inputMode, maxLength, hint, autoFocus, error, big = true }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; prefix?: string; type?: string;
  inputMode?: 'numeric' | 'tel' | 'email' | 'text' | 'decimal'; maxLength?: number; hint?: ReactNode; autoFocus?: boolean; error?: string; big?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const active = focus || !!value;
  return (
    <div style={{ marginBottom: 26 }}>
      <div className="label" style={{ marginBottom: 10 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, borderBottom: `${active ? 1.5 : 1}px solid ${error ? 'var(--red)' : active ? 'var(--gold-line)' : 'var(--border)'}`, paddingBottom: 10 }}>
        {prefix && <span className={mono ? 'mono' : ''} style={{ fontSize: big ? 26 : 17, color: 'var(--ink2)' }}>{prefix}</span>}
        <input autoFocus={autoFocus} value={value} type={type} inputMode={inputMode} maxLength={maxLength} placeholder={placeholder}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onChange={(e) => onChange(e.target.value)}
          className={mono ? 'mono' : ''}
          style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: big ? 26 : 17, color: 'var(--ink)', padding: 0, letterSpacing: mono ? '0.01em' : '-0.01em', caretColor: 'var(--gold-line)' }} />
      </div>
      {(error || hint) && <div style={{ fontSize: 13, color: error ? 'var(--red)' : 'var(--ink3)', marginTop: 10, lineHeight: 1.45 }}>{error || hint}</div>}
    </div>
  );
}

export function Card({ children, style, onClick, pad = 18 }: { children: ReactNode; style?: CSSProperties; onClick?: () => void; pad?: number }) {
  return <div className={onClick ? 'press' : ''} onClick={onClick} style={{ background: 'var(--card)', borderRadius: 16, padding: pad, boxShadow: 'inset 0 0 0 1px var(--border)', ...style }}>{children}</div>;
}

export function Row({ left, title, sub, right, rightSub, onClick, last, tone }: { left?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; rightSub?: ReactNode; onClick?: () => void; last?: boolean; tone?: string }) {
  return (
    <div className={onClick ? 'press' : ''} onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '13px 0', borderBottom: last ? 'none' : '1px solid var(--border)' }}>
      {left}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 500, color: tone ?? 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>
        {sub && <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2 }}>{sub}</div>}
      </div>
      {(right || rightSub) && <div style={{ textAlign: 'right', flex: 'none' }}>
        {right && <div className="mono" style={{ fontSize: 14, color: 'var(--ink)' }}>{right}</div>}
        {rightSub && <div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 2 }}>{rightSub}</div>}
      </div>}
    </div>
  );
}

export function Header({ title, onBack, right, sub }: { title?: ReactNode; onBack?: () => void; right?: ReactNode; sub?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 20px 10px', minHeight: 44, flex: 'none' }}>
      {onBack && <button onClick={onBack} className="press" style={{ border: 'none', background: 'none', padding: 9, margin: '-5px 0 -5px -11px' }} aria-label="Back"><Icon n="back" s={22} /></button>}
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <div style={{ fontSize: 18, fontWeight: 500 }}>{title}</div>}
        {sub && <div style={{ fontSize: 12, color: 'var(--ink3)' }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function Dashes({ n, i }: { n: number; i: number }) {
  return <div style={{ display: 'flex', gap: 4 }}>{Array.from({ length: n }, (_, k) => <div key={k} style={{ width: 22, height: 3, borderRadius: 2, background: k <= i ? 'var(--gold-line)' : 'var(--border)' }} />)}</div>;
}

export function Dots({ n, i, dark }: { n: number; i: number; dark?: boolean }) {
  return <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{Array.from({ length: n }, (_, k) => <div key={k} style={{ width: k === i ? 22 : 6, height: 6, borderRadius: 3, background: k === i ? (dark ? 'var(--ink)' : 'var(--gold-line)') : 'var(--border)', transition: 'width .2s' }} />)}</div>;
}

export function Note({ children, icon = 'shield' }: { children: ReactNode; icon?: string }) {
  return <div style={{ display: 'flex', gap: 10, fontSize: 13, color: 'var(--ink3)', lineHeight: 1.45, marginBottom: 16 }}><Icon n={icon} s={15} style={{ marginTop: 2 }} /><div>{children}</div></div>;
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  const wide = useWide();
  if (!open) return null;
  if (wide) return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'grid', placeItems: 'center' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,13,.38)' }} />
      <div style={{ position: 'relative', background: 'var(--bg)', color: 'var(--ink)', borderRadius: 20, padding: '22px 26px 26px', width: 460, maxWidth: 'calc(100vw - 48px)', maxHeight: '86vh', overflowY: 'auto', animation: 'fadeUp .2s ease', boxShadow: '0 24px 60px rgba(15,15,13,.25)' }} className="noscroll">
        {title && <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 14 }}>{title}</div>}
        {children}
      </div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,13,.38)' }} />
      <div style={{ position: 'relative', background: 'var(--bg)', borderRadius: '24px 24px 0 0', padding: '10px 22px 30px', maxHeight: '88%', overflowY: 'auto', animation: 'sheetUp .25s ease' }} className="noscroll">
        <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--border)', margin: '0 auto 14px' }} />
        {title && <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 14 }}>{title}</div>}
        {children}
      </div>
    </div>
  );
}

export function Big({ children, size = 34, color }: { children: ReactNode; size?: number; color?: string }) {
  return <div className="mono" style={{ fontSize: size, fontWeight: 500, letterSpacing: '-0.02em', color: color ?? 'var(--ink)', lineHeight: 1.1 }}>{children}</div>;
}

export function Pill({ children, tone = 'grey', onClick }: { children: ReactNode; tone?: string; onClick?: () => void }) {
  const [bg, fg] = TINT[tone] ?? TINT.grey;
  return <span onClick={onClick} className={onClick ? 'press' : ''} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: bg, color: fg, borderRadius: 50, padding: '5px 11px', fontSize: 12, fontFamily: 'var(--mono)', whiteSpace: 'nowrap' }}>{children}</span>;
}

export function Scroll({ children, pad = 20, bottom = 30, style }: { children: ReactNode; pad?: number; bottom?: number; style?: CSSProperties }) {
  return <div className="noscroll screen-in" style={{ flex: 1, overflowY: 'auto', padding: `0 ${pad}px ${bottom}px`, ...style }}>{children}</div>;
}

export function Footer({ children }: { children: ReactNode }) {
  return <div style={{ padding: '10px 22px 22px', flex: 'none' }}>{children}</div>;
}

/** Six-box OTP / PIN input. */
export function Code({ length = 6, value, onChange, secret }: { length?: number; value: string; onChange: (v: string) => void; secret?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div onClick={() => ref.current?.focus()} style={{ position: 'relative', display: 'flex', gap: 10 }}>
      {Array.from({ length }, (_, i) => (
        <div key={i} className="mono" style={{ flex: 1, height: 58, borderRadius: 12, background: 'var(--card)', boxShadow: `inset 0 0 0 ${i === value.length ? 1.5 : 1}px ${i === value.length ? 'var(--gold-line)' : 'var(--border)'}`, display: 'grid', placeItems: 'center', fontSize: 22 }}>
          {value[i] ? (secret ? '•' : value[i]) : ''}
        </div>
      ))}
      <input ref={ref} value={value} inputMode="numeric" maxLength={length} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        style={{ position: 'absolute', inset: 0, opacity: 0, border: 'none' }} aria-label="code" />
    </div>
  );
}

let toastFn: ((m: string) => void) | null = null;
export const toast = (m: string) => toastFn?.(m);
export function Toaster() {
  const [m, setM] = useState<string | null>(null);
  useEffect(() => { toastFn = (x) => { setM(x); setTimeout(() => setM(null), 2600); }; return () => { toastFn = null; }; }, []);
  const wide = useWide();
  if (!m) return null;
  if (wide) return <div style={{ position: 'fixed', left: 'calc(50% - 210px)', width: 420, bottom: 28, zIndex: 80, background: 'var(--ink)', color: 'var(--bg)', borderRadius: 14, padding: '13px 16px', fontSize: 14, animation: 'fadeUp .2s ease' }}>{m}</div>;
  return <div style={{ position: 'absolute', left: 16, right: 16, top: 12, zIndex: 80, background: 'var(--ink)', color: 'var(--bg)', borderRadius: 14, padding: '13px 16px', fontSize: 14, animation: 'fadeUp .2s ease' }}>{m}</div>;
}

export function Empty({ icon, title, body, action }: { icon: string; title: string; body: string; action?: ReactNode }) {
  return <div style={{ textAlign: 'center', padding: '36px 10px' }}><div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><Tile n={icon} tone="grey" /></div><div style={{ fontSize: 16, fontWeight: 500 }}>{title}</div><div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 6, lineHeight: 1.5 }}>{body}</div>{action && <div style={{ marginTop: 18 }}>{action}</div>}</div>;
}

export const Section = ({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: CSSProperties }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '26px 0 12px', ...style }}><div className="label">{children}</div>{right}</div>
);

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button onClick={() => onChange(!on)} style={{ width: 46, height: 28, borderRadius: 14, border: 'none', background: on ? 'var(--teal)' : 'var(--border)', position: 'relative', cursor: 'pointer', flex: 'none' }} aria-pressed={on}>
    <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 22, height: 22, borderRadius: 11, background: '#fff', transition: 'left .15s', boxShadow: '0 1px 2px rgba(0,0,0,.2)' }} />
  </button>;
}

export function BankBadge({ name, size = 40 }: { name: string; size?: number }) {
  const m: Record<string, [string, string, string]> = {
    GTBank: ['GT', 'var(--t-amber)', 'var(--amber)'], 'Access Bank': ['A', 'var(--t-blue)', 'var(--blue)'], 'Zenith Bank': ['Z', 'var(--t-red)', 'var(--red)'],
    Kuda: ['K', 'var(--t-purple)', 'var(--indigo)'], OPay: ['O', 'var(--t-teal)', 'var(--teal)'],
  };
  const [t, bg, fg] = m[name] ?? [name.slice(0, 2).toUpperCase(), 'var(--input)', 'var(--ink2)'];
  return <div className="mono" style={{ width: size, height: size, borderRadius: 10, background: bg, color: fg, display: 'grid', placeItems: 'center', fontSize: size * 0.34, fontWeight: 500, flex: 'none' }}>{t}</div>;
}

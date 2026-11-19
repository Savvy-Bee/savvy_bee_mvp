// Second set of building blocks, drawn from the 46 demo screens.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './icons';
import { Tile, TINT, Spinner } from './kit';

export const C = {
  green: 'var(--teal)', red: 'var(--red)', amber: 'var(--amber)', blue: 'var(--blue)', indigo: 'var(--indigo)', coral: 'var(--coral)', ink3: 'var(--ink3)', ink2: 'var(--ink2)',
  equity: '#27500A', fixed: '#185FA5', sukuk: '#B8860B', saved: 'var(--saved)',
};

export function RoundBtn({ icon, onClick, dot, label }: { icon: string; onClick?: () => void; dot?: boolean; label?: string }) {
  return (
    <button onClick={onClick} aria-label={label ?? icon} className="press" style={{ width: 38, height: 38, borderRadius: 19, border: 'none', background: 'var(--input)', display: 'grid', placeItems: 'center', position: 'relative', flex: 'none', cursor: 'pointer' }}>
      <Icon n={icon} s={18} c="var(--ink2)" />{dot && <span style={{ position: 'absolute', top: 6, right: 7, width: 7, height: 7, borderRadius: 4, background: 'var(--red)' }} />}
    </button>
  );
}
export const IconBtn = ({ icon, onClick, c = 'var(--ink)', dot, label }: { icon: string; onClick?: () => void; c?: string; dot?: boolean; label?: string }) => (
  <button onClick={onClick} aria-label={label ?? icon} style={{ border: 'none', background: 'none', padding: 9, margin: -5, position: 'relative', cursor: 'pointer', flex: 'none' }}><Icon n={icon} s={21} c={c} />{dot && <span style={{ position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: 4, background: 'var(--red)' }} />}</button>
);

/** Tab-root header: big left title, right controls. */
export function RootHeader({ title, sub, right, left }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; left?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 20px 10px', flex: 'none', minHeight: 50 }}>
      {left}
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 22, fontWeight: 500, letterSpacing: '-0.02em' }}>{title}</div>{sub && <div style={{ fontSize: 12.5, color: 'var(--ink3)' }}>{sub}</div>}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{right}</div>
    </div>
  );
}

/** Pushed-screen header: back, centred title, right icons. */
export function NavHeader({ title, sub, onBack, right, close }: { title?: ReactNode; sub?: ReactNode; onBack?: () => void; right?: ReactNode; close?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '4px 16px 10px', flex: 'none', minHeight: 48 }}>
      <div style={{ width: 70, display: 'flex' }}>{onBack && <IconBtn icon={close ? 'x' : 'back'} onClick={onBack} label="Back" />}</div>
      <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
        {title && <div style={{ fontSize: 17, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>}
        {sub && <div style={{ fontSize: 11.5, color: 'var(--ink3)' }}>{sub}</div>}
      </div>
      <div style={{ width: 70, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>{right}</div>
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange, style }: { options: (T | [T, ReactNode])[]; value: T; onChange: (v: T) => void; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', background: 'var(--input)', borderRadius: 14, padding: 4, gap: 2, ...style }}>
      {options.map((o) => {
        const [k, l] = Array.isArray(o) ? o : [o, o];
        const on = k === value;
        return <button key={k} onClick={() => onChange(k)} style={{ flex: 1, border: 'none', borderRadius: 11, padding: '9px 6px', fontSize: 13.5, fontWeight: on ? 500 : 400, background: on ? 'var(--card)' : 'transparent', color: on ? 'var(--ink)' : 'var(--ink3)', boxShadow: on ? '0 1px 3px rgba(0,0,0,.06)' : 'none', cursor: 'pointer', fontFamily: 'inherit' }}>{l}</button>;
      })}
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange, dots }: { options: T[]; value: T; onChange: (v: T) => void; dots?: Record<string, string> }) {
  return (
    <div className="noscroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 0' }}>
      {options.map((o) => {
        const on = o === value;
        return <button key={o} onClick={() => onChange(o)} className="press" style={{ flex: 'none', border: 'none', borderRadius: 20, padding: '9px 15px', fontSize: 13.5, background: on ? '#1C1917' : 'var(--card)', color: on ? '#fff' : 'var(--ink)', boxShadow: on ? 'none' : 'inset 0 0 0 1px var(--border)', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'inherit', cursor: 'pointer' }}>
          {dots?.[o] && <span style={{ width: 7, height: 7, borderRadius: 4, background: dots[o] }} />}{o}</button>;
      })}
    </div>
  );
}

export function Tag({ children, tone = 'grey' }: { children: ReactNode; tone?: string }) {
  const [bg, fg] = TINT[tone] ?? TINT.grey;
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: bg, color: fg, borderRadius: 20, padding: '3px 9px', fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap' }}>{children}</span>;
}

export function NahlCard({ children, tag, tagTone = 'coral', actions, title = 'Nahl', style, border = 'var(--coral)' }: { children: ReactNode; tag?: string; tagTone?: string; actions?: ReactNode; title?: string; style?: CSSProperties; border?: string }) {
  return (
    <div style={{ background: 'var(--card)', borderRadius: 16, padding: 16, boxShadow: `inset 3px 0 0 ${border}, inset 0 0 0 1px var(--border)`, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
        <Tile n="robot" tone="coral" size={28} icon={14} radius={14} />
        <div style={{ fontSize: 14.5, fontWeight: 500, flex: 1 }}>{title}</div>{tag && <Tag tone={tagTone}>{tag}</Tag>}
      </div>
      <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>{children}</div>
      {actions && <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

export function PillBtn({ children, onClick, variant = 'dark', icon, done }: { children: ReactNode; onClick?: () => void; variant?: 'dark' | 'light' | 'pink' | 'outline'; icon?: string; done?: boolean }) {
  const v: Record<string, CSSProperties> = {
    dark: { background: '#1C1917', color: '#fff' }, light: { background: 'var(--input)', color: 'var(--ink)' },
    pink: { background: 'var(--coral)', color: '#fff' }, outline: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'inset 0 0 0 1px var(--border)' },
  };
  return <button onClick={onClick} disabled={done} className="press" style={{ border: 'none', borderRadius: 20, padding: '9px 15px', fontSize: 13.5, fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontFamily: 'inherit', ...(done ? { background: 'var(--t-teal)', color: 'var(--teal)' } : v[variant]) }}>{done ? <><Icon n="check" s={14} />Done</> : <>{icon && <Icon n={icon} s={14} />}{children}</>}</button>;
}

/** Nudge strip that sits above the ask bar. */
export function Nudge({ text, action, onAction, onClose }: { text: ReactNode; action?: string; onAction?: () => void; onClose?: () => void }) {
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return (
    <div style={{ margin: '0 16px 6px', background: 'var(--card)', borderRadius: 14, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10, boxShadow: 'inset 3px 0 0 var(--coral), 0 4px 14px rgba(28,25,23,.06), inset 0 0 0 1px var(--border)', flex: 'none' }}>
      <Icon n="nahl" s={15} c="var(--coral)" />
      <div style={{ flex: 1, fontSize: 13, lineHeight: 1.4 }}>{text}</div>
      {action && <button onClick={onAction} className="press" style={{ border: 'none', background: 'var(--input)', borderRadius: 16, padding: '7px 12px', fontSize: 12.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', color: 'var(--ink)' }}>{action}</button>}
      <button onClick={() => { setGone(true); onClose?.(); }} aria-label="Dismiss" style={{ border: 'none', background: 'none', padding: 10, margin: -8, cursor: 'pointer' }}><Icon n="x" s={14} c="var(--ink3)" /></button>
    </div>
  );
}

export function Ring({ pct, size = 56, stroke = 5, color = 'var(--blue)', track = 'var(--input)', children }: { pct: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div style={{ width: size, height: size, position: 'relative', flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${(Math.min(100, pct) / 100) * c} ${c}`} />
      </svg>
      {children && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>}
    </div>
  );
}

export interface Series { data: number[]; color: string; dashed?: boolean; fill?: boolean; width?: number; dot?: boolean }
/** Responsive SVG line chart. All series share one y scale. */
export function Lines({ series, height = 150, band, baseline, xLabels, pad = 6 }: { series: Series[]; height?: number; band?: { data: number[]; spread: number; color: string }; baseline?: number; xLabels?: string[]; pad?: number }) {
  const W = 320, H = height;
  const all = series.flatMap((s) => s.data).concat(band ? band.data.flatMap((v) => [v * (1 - band.spread), v * (1 + band.spread)]) : []).concat(baseline !== undefined ? [baseline] : []);
  const min = Math.min(...all), max = Math.max(...all), rng = max - min || 1;
  const x = (i: number, n: number) => pad + (i / Math.max(1, n - 1)) * (W - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / rng) * (H - pad * 2);
  const path = (d: number[]) => d.map((v, i) => `${i ? 'L' : 'M'}${x(i, d.length).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
        {baseline !== undefined && <line x1={0} x2={W} y1={y(baseline)} y2={y(baseline)} stroke="var(--ink3)" strokeDasharray="3 4" strokeWidth={1} opacity={0.6} />}
        {band && <path d={`${path(band.data.map((v) => v * (1 + band.spread)))} L${[...band.data].reverse().map((v, i) => `${x(band.data.length - 1 - i, band.data.length).toFixed(1)},${y(v * (1 - band.spread)).toFixed(1)}`).join(' L')} Z`} fill={band.color} opacity={0.14} />}
        {series.map((s, k) => (
          <g key={k}>
            {s.fill && <path d={`${path(s.data)} L${x(s.data.length - 1, s.data.length)},${H} L${x(0, s.data.length)},${H} Z`} fill={s.color} opacity={0.12} />}
            <path d={path(s.data)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dashed ? '5 5' : undefined} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {s.dot !== false && <circle cx={x(s.data.length - 1, s.data.length)} cy={y(s.data[s.data.length - 1])} r={3.5} fill={s.color} />}
          </g>
        ))}
      </svg>
      {xLabels && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink3)', marginTop: 6 }}>{xLabels.map((l) => <span key={l}>{l}</span>)}</div>}
    </div>
  );
}

export function Spark({ data, color = 'var(--teal)', w = 60, h = 22 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const min = Math.min(...data), max = Math.max(...data), r = max - min || 1;
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * w).toFixed(1)},${(h - ((v - min) / r) * h).toFixed(1)}`).join(' ');
  return <svg width={w} height={h} style={{ flex: 'none' }}><path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" /></svg>;
}

/** Deterministic walk for demo charts. */
export function walk(n: number, start: number, drift: number, noise: number, seed = 3) {
  let s = seed, v = start; const out: number[] = [];
  for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; v += drift + ((s / 233280) - 0.5) * noise; out.push(v); }
  return out;
}

export function Stat({ value, label, tone, style }: { value: ReactNode; label: ReactNode; tone?: string; style?: CSSProperties }) {
  return <div style={{ background: 'var(--card)', borderRadius: 14, padding: '12px 12px', boxShadow: 'inset 0 0 0 1px var(--border)', flex: 1, minWidth: 0, ...style }}>
    <div className="mono" style={{ fontSize: 19, fontWeight: 500, color: tone ?? 'var(--ink)', letterSpacing: '-0.01em' }}>{value}</div>
    <div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 4, lineHeight: 1.3 }}>{label}</div>
  </div>;
}

export function Table({ rows, style }: { rows: [ReactNode, ReactNode, string?][]; style?: CSSProperties }) {
  return <div style={{ background: 'var(--card)', borderRadius: 16, padding: '2px 16px', boxShadow: 'inset 0 0 0 1px var(--border)', ...style }}>
    {rows.map(([k, v, tone], i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < rows.length - 1 ? '1px solid var(--border)' : 'none' }}>
      <span style={{ fontSize: 14, color: 'var(--ink2)' }}>{k}</span><span className="mono" style={{ fontSize: 13.5, color: tone ?? 'var(--ink)', textAlign: 'right' }}>{v}</span></div>)}
  </div>;
}

const AV: Record<string, [string, string]> = { amber: ['var(--t-amber)', 'var(--amber)'], teal: ['var(--t-teal)', 'var(--teal)'], blue: ['var(--t-blue)', 'var(--blue)'], purple: ['var(--t-purple)', 'var(--indigo)'], coral: ['var(--t-coral)', 'var(--coral)'], grey: ['var(--input)', 'var(--ink2)'], red: ['var(--t-red)', 'var(--red)'] };
const toneFor = (s: string) => ['teal', 'blue', 'purple', 'coral', 'amber'][s.charCodeAt(0) % 5];
export function Avatar({ name, size = 34, tone, solid }: { name: string; size?: number; tone?: string; solid?: string }) {
  const init = name.split(/[\s(]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const [bg, fg] = AV[tone ?? (name.startsWith('You') || name.startsWith('Ope') ? 'amber' : toneFor(name))];
  return <div style={{ width: size, height: size, borderRadius: size / 2, background: solid ?? bg, color: solid ? '#fff' : fg, display: 'grid', placeItems: 'center', fontSize: size * 0.33, fontWeight: 500, flex: 'none', fontFamily: 'var(--mono)' }}>{name.startsWith('You') ? 'OO' : init}</div>;
}
export const AvatarStack = ({ names, extra }: { names: string[]; extra?: number }) => (
  <div style={{ display: 'flex' }}>{names.map((n, i) => <div key={n} style={{ marginLeft: i ? -7 : 0, borderRadius: 20, boxShadow: '0 0 0 2px var(--card)' }}><Avatar name={n} size={24} /></div>)}
    {extra ? <div style={{ marginLeft: -7, width: 24, height: 24, borderRadius: 12, background: 'var(--input)', display: 'grid', placeItems: 'center', fontSize: 10, color: 'var(--ink2)', boxShadow: '0 0 0 2px var(--card)' }}>+{extra}</div> : null}</div>
);

export function RadioCard({ on, title, sub, right, rightTone, onClick, icon, iconTone }: { on: boolean; title: ReactNode; sub?: ReactNode; right?: ReactNode; rightTone?: string; onClick: () => void; icon?: string; iconTone?: string }) {
  return (
    <div className="press" onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, background: on ? 'var(--card)' : 'var(--card)', borderRadius: 16, padding: '14px 14px', marginBottom: 10, boxShadow: `inset 0 0 0 ${on ? 1.5 : 1}px ${on ? 'var(--ink)' : 'var(--border)'}` }}>
      {icon ? <Tile n={icon} tone={iconTone ?? 'grey'} size={36} icon={16} radius={10} /> : <Radio on={on} />}
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{title}</div>{sub && <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2, lineHeight: 1.4 }}>{sub}</div>}</div>
      {right && <div style={{ fontSize: 12.5, fontWeight: 500, color: rightTone ?? 'var(--teal)', textAlign: 'right' }}>{right}</div>}
      {icon && <Radio on={on} />}
    </div>
  );
}
export const Radio = ({ on }: { on: boolean }) => <div style={{ width: 22, height: 22, borderRadius: 11, boxShadow: `inset 0 0 0 1.5px ${on ? 'var(--ink)' : 'var(--ink3)'}`, display: 'grid', placeItems: 'center', flex: 'none' }}>{on && <div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--ink)' }} />}</div>;

export function Segs({ parts, h = 8, gap = 3 }: { parts: [number, string][]; h?: number; gap?: number }) {
  const t = parts.reduce((a, p) => a + p[0], 0) || 1;
  return <div style={{ display: 'flex', gap, height: h }}>{parts.filter((p) => p[0] > 0).map(([v, c], i) => <div key={i} style={{ flex: v / t, background: c, borderRadius: 3 }} />)}</div>;
}
export function Legend({ items }: { items: [string, string][] }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 10 }}>{items.map(([l, c]) => <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink2)' }}><span style={{ width: 8, height: 8, borderRadius: 2, background: c }} />{l}</span>)}</div>;
}

export function Progress({ pct, color = 'var(--ink)', h = 5, track = 'var(--input)' }: { pct: number; color?: string; h?: number; track?: string }) {
  return <div style={{ height: h, borderRadius: h, background: track }}><div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', borderRadius: h, background: color }} /></div>;
}

/** Fingerprint confirm, as on the buy and sell tickets. */
export function Touch({ label, onDone, pin = true }: { label: string; onDone: () => void; pin?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <div style={{ textAlign: 'center', padding: '14px 0 6px' }}>
      <button onClick={() => { setBusy(true); setTimeout(() => { setBusy(false); onDone(); }, 1100); }} className="press" aria-label={label} style={{ width: 62, height: 62, borderRadius: 31, border: 'none', background: '#1C1917', display: 'grid', placeItems: 'center', margin: '0 auto', cursor: 'pointer' }}>
        {busy ? <Spinner c="#fff" s={22} /> : <Icon n="finger" s={28} c="#fff" />}
      </button>
      <div style={{ fontSize: 14.5, fontWeight: 500, marginTop: 12 }}>{label}</div>
      {pin && <button onClick={onDone} style={{ border: 'none', background: 'none', fontSize: 13, color: 'var(--ink3)', marginTop: 2, padding: '10px 16px', cursor: 'pointer', fontFamily: 'inherit' }}>Use PIN instead</button>}
    </div>
  );
}

export function Dark({ children, style, onClick }: { children: ReactNode; style?: CSSProperties; onClick?: () => void }) {
  return <div onClick={onClick} className={onClick ? 'press' : ''} style={{ background: '#1C1917', color: '#F3F1EC', borderRadius: 20, padding: 20, position: 'relative', overflow: 'hidden', ...style }}>{children}</div>;
}

export function Info({ children, tone = 'grey', icon = 'shield' }: { children: ReactNode; tone?: string; icon?: string }) {
  const [bg, fg] = TINT[tone] ?? TINT.grey;
  return <div style={{ display: 'flex', gap: 10, background: bg, borderRadius: 14, padding: '12px 14px', fontSize: 13, lineHeight: 1.5, color: tone === 'grey' ? 'var(--ink2)' : 'var(--ink)' }}><Icon n={icon} s={16} c={fg} style={{ marginTop: 2 }} /><div style={{ flex: 1 }}>{children}</div></div>;
}

export function Hscroll({ children, gap = 10 }: { children: ReactNode; gap?: number }) {
  return <div className="noscroll" style={{ display: 'flex', gap, overflowX: 'auto', margin: '0 -20px', padding: '2px 20px 4px' }}>{children}</div>;
}

export function MiniCard({ icon, tone = 'grey', title, sub, onClick, w = 128, locked }: { icon: string; tone?: string; title: string; sub?: string; onClick?: () => void; w?: number; locked?: boolean }) {
  return <div onClick={onClick} className={onClick ? 'press' : ''} style={{ flex: 'none', width: w, background: 'var(--card)', borderRadius: 16, padding: 14, boxShadow: 'inset 0 0 0 1px var(--border)', opacity: locked ? 0.55 : 1 }}>
    <Tile n={icon} tone={tone} size={34} icon={16} radius={10} />
    <div style={{ fontSize: 14, fontWeight: 500, marginTop: 14, lineHeight: 1.3 }}>{title}</div>
    {sub && <div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 4, lineHeight: 1.35 }}>{sub}</div>}
  </div>;
}

export function ListCard({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: 'var(--card)', borderRadius: 16, padding: '2px 16px', boxShadow: 'inset 0 0 0 1px var(--border)', ...style }}>{children}</div>;
}

export function LRow({ icon, tone = 'grey', title, sub, right, rightSub, onClick, last, left, chevron, rightTone }: { icon?: string; tone?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; rightSub?: ReactNode; onClick?: () => void; last?: boolean; left?: ReactNode; chevron?: boolean; rightTone?: string }) {
  return (
    <div className={onClick ? 'press' : ''} onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: last ? 'none' : '1px solid var(--border)' }}>
      {left ?? (icon && <Tile n={icon} tone={tone} size={36} icon={16} radius={10} />)}
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14.5, fontWeight: 500 }}>{title}</div>{sub && <div style={{ fontSize: 12, color: 'var(--ink3)', marginTop: 2, lineHeight: 1.4 }}>{sub}</div>}</div>
      {(right || rightSub) && <div style={{ textAlign: 'right', flex: 'none' }}>{right && <div className="mono" style={{ fontSize: 13.5, color: rightTone ?? 'var(--ink)' }}>{right}</div>}{rightSub && <div style={{ fontSize: 11.5, color: 'var(--ink3)', marginTop: 2 }}>{rightSub}</div>}</div>}
      {chevron && <Icon n="chev" s={16} c="var(--ink3)" />}
    </div>
  );
}

export const Label = ({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: CSSProperties }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 10px', ...style }}><div className="label">{children}</div>{right}</div>
);
export const LinkText = ({ children, onClick, tone = 'var(--amber)' }: { children: ReactNode; onClick?: () => void; tone?: string }) => (
  <span onClick={onClick} className="press" style={{ fontSize: 13, color: tone, fontWeight: 500, cursor: 'pointer' }}>{children}</span>
);

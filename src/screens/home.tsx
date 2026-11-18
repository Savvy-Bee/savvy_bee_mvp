import { useRef, useState, type ReactNode } from 'react';
import { store, useApp } from '../store';
import { positions, safeToSpend, initials, tierOf, fmt } from '../engine';
import { TIERS } from '../config';
import { Icon, BeeMark } from '../ui/icons';
import { Card, Pill, Tile } from '../ui/kit';
import { useNav } from '../nav';
import { useMoney, AskBar } from './shared';
import { STEPS, stepDone } from './onboarding';

const COLORS = { external: 'var(--external)', wallet: 'var(--ink)', saved: 'var(--saved)', invested: 'var(--blue)', hive: 'var(--indigo)' };

export function TopBar() {
  const s = useApp();
  const nav = useNav();
  const unread = s.notes.some((n) => !n.read);
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '4px 18px 6px', gap: 16, flex: 'none' }}>
      <button onClick={() => nav.push('settings')} className="press" style={{ width: 46, height: 46, borderRadius: 23, border: 'none', background: 'var(--t-amber)', color: 'var(--amber)', fontSize: 15, fontWeight: 500, letterSpacing: '.04em' }}>{initials(s.user.name)}</button>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><BeeMark s={20} /><span style={{ fontSize: 19, fontWeight: 500, letterSpacing: '-0.01em' }}>savvy bee</span></div>
      <button onClick={() => store.set((d) => { d.dark = !d.dark; })} style={{ border: 'none', background: 'none', padding: 0 }} aria-label="Theme"><Icon n={s.dark ? 'sun' : 'moon'} s={21} /></button>
      <button onClick={() => nav.push('transactions', { search: true })} style={{ border: 'none', background: 'none', padding: 0 }} aria-label="Search"><Icon n="search" s={21} /></button>
      <button onClick={() => nav.push('notifications')} style={{ border: 'none', background: 'none', padding: 0, position: 'relative' }} aria-label="Notifications">
        <Icon n="bell" s={21} />{unread && <span style={{ position: 'absolute', top: -1, right: 0, width: 7, height: 7, borderRadius: 4, background: 'var(--amber2)' }} />}
      </button>
    </div>
  );
}

/** Horizontal snap carousel with the active card centred and neighbours peeking. */
export function Carousel({ items, onIndex, width = 290 }: { items: ReactNode[]; onIndex?: (i: number) => void; width?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const onScroll = () => {
    const el = ref.current; if (!el) return;
    const k = Math.round(el.scrollLeft / (width + 12));
    if (k !== i) { setI(k); onIndex?.(k); }
  };
  return (
    <>
      <div ref={ref} onScroll={onScroll} className="noscroll" style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: '10px calc(50% - ' + width / 2 + 'px) 14px' }}>
        {items.map((c, k) => (
          <div key={k} onClick={() => ref.current?.scrollTo({ left: k * (width + 12), behavior: 'smooth' })} style={{ flex: 'none', width, scrollSnapAlign: 'center', transition: 'transform .25s, opacity .25s', transform: k === i ? 'none' : 'scale(.93)', opacity: k === i ? 1 : 0.55 }}>{c}</div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
        {items.map((_, k) => <div key={k} style={{ width: k === i ? 22 : 6, height: 6, borderRadius: 3, background: k === i ? 'var(--ink)' : 'var(--border)', transition: 'width .2s' }} />)}
      </div>
    </>
  );
}

const Bar = ({ parts, h = 10 }: { parts: [number, string][]; h?: number }) => {
  const t = parts.reduce((a, p) => a + p[0], 0) || 1;
  return <div style={{ display: 'flex', gap: 3, height: h }}>{parts.filter((p) => p[0] > 0).map(([v, c], k) => <div key={k} style={{ flex: v / t, background: c, borderRadius: 3, minWidth: 6 }} />)}</div>;
};

export function Home() {
  const s = useApp();
  const nav = useNav();
  const m = useMoney();
  const p = positions(s);
  const sts = safeToSpend(s);
  const [idx, setIdx] = useState(0);
  const todo = STEPS.filter((x) => !stepDone(s, x.key));

  const cards: { kind: string; node: ReactNode; id?: string }[] = [
    { kind: 'combined', node: (
      <div style={{ background: 'var(--card)', borderRadius: 20, padding: '20px 22px', height: 172, boxShadow: '0 8px 24px rgba(28,25,23,.08), inset 0 0 0 1px var(--border)', display: 'flex', flexDirection: 'column' }}>
        <div className="label" style={{ color: 'var(--ink2)' }}>◆ Combined</div>
        <div className="mono" style={{ fontSize: 33, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 'auto' }}>{m(p.total)}</div>
        <div style={{ fontSize: 14, color: 'var(--ink3)', margin: '6px 0 12px' }}>Combined</div>
        <Bar h={4} parts={[[p.external, COLORS.external], [p.wallet, COLORS.wallet], [p.saved, COLORS.saved], [p.invested, COLORS.invested], [p.hive, COLORS.hive]]} />
      </div>) },
    s.wallet ? { kind: 'wallet', node: (
      <div style={{ background: '#1C1917', color: '#fff', borderRadius: 20, padding: '20px 22px', height: 172, display: 'flex', flexDirection: 'column', boxShadow: '0 10px 28px rgba(28,25,23,.25)' }}>
        <div className="mono" style={{ fontSize: 11.5, letterSpacing: '.08em', color: '#EF9F27' }}>● SAVVY BEE · TRANSACTABLE</div>
        <div className="mono" style={{ fontSize: 33, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 'auto' }}>{m(p.wallet)}</div>
        <div style={{ fontSize: 14, color: '#B5B0A6', marginTop: 6 }}>Savvy Bee Wallet</div>
      </div>) }
      : { kind: 'nowallet', node: (
      <div onClick={() => nav.push('kyc')} className="press" style={{ background: 'var(--card)', borderRadius: 20, padding: '20px 22px', height: 172, display: 'flex', flexDirection: 'column', boxShadow: 'inset 0 0 0 1.5px var(--border)', border: '1.5px dashed var(--border)' }}>
        <div className="mono" style={{ fontSize: 11.5, letterSpacing: '.08em', color: 'var(--amber)' }}>● SAVVY BEE WALLET</div>
        <div style={{ fontSize: 19, fontWeight: 500, marginTop: 'auto' }}>Get your account number</div>
        <div style={{ fontSize: 13.5, color: 'var(--ink2)', marginTop: 6, lineHeight: 1.4 }}>Verify your BVN or NIN. Takes 2 minutes.</div>
      </div>) },
    ...s.accounts.map((a) => ({ kind: 'bank', id: a.id, node: (
      <div onClick={() => nav.push('bank', { id: a.id })} style={{ background: 'var(--card)', borderRadius: 20, padding: '20px 22px', height: 172, display: 'flex', flexDirection: 'column', boxShadow: '0 8px 24px rgba(28,25,23,.06), inset 0 0 0 1px var(--border)' }}>
        <div className="label" style={{ color: 'var(--ink2)' }}>○ View only {a.status === 'reauth' && <span style={{ color: 'var(--red)' }}>· reconnect</span>}</div>
        <div className="mono" style={{ fontSize: 33, fontWeight: 500, letterSpacing: '-0.02em', marginTop: 'auto' }}>{m(a.balance)}</div>
        <div style={{ fontSize: 14, color: 'var(--ink3)', marginTop: 6 }}>{a.name}</div>
      </div>) })),
    { kind: 'add', node: (
      <div onClick={() => nav.push('linkBank')} className="press" style={{ borderRadius: 20, height: 172, border: '1.5px dashed var(--border)', display: 'grid', placeItems: 'center', color: 'var(--ink2)' }}>
        <div style={{ textAlign: 'center' }}><Icon n="plus" s={24} /><div style={{ fontSize: 14.5, marginTop: 8 }}>Link a bank</div><div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 4 }}>Read-only via Mono</div></div>
      </div>) },
  ];
  const active = cards[Math.min(idx, cards.length - 1)];

  let header = 'Total net position', big = p.total, rows: [string, number, string][] = [
    ['External spendable', p.external, COLORS.external], ['Wallet', p.wallet, COLORS.wallet], ['Saved', p.saved, COLORS.saved], ['Invested', p.invested, COLORS.invested], ['Hive', p.hive, COLORS.hive]];
  if (active.kind === 'wallet' || active.kind === 'nowallet') { header = 'Savvy Bee position'; big = p.savvy; rows = rows.slice(1); }
  const bank = active.kind === 'bank' ? s.accounts.find((a) => a.id === active.id) : null;
  const total = rows.reduce((a, r) => a + r[1], 0) || 1;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <TopBar />
      <div className="noscroll" style={{ flex: 1, overflowY: 'auto', paddingBottom: 10 }}>
        <Carousel items={cards.map((c) => c.node)} onIndex={setIdx} />
        <div style={{ padding: '0 20px' }}>
          {bank ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}><div className="label">{bank.name} · view only</div></div>
              <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', margin: '8px 0 10px' }}>{m(bank.balance)}</div>
              <div style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5 }}>Read through Mono, last synced {new Date(bank.lastSynced).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. To spend it with Savvy Bee, move it into your wallet.</div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <Pill tone="amber" onClick={() => nav.push('fund', { from: bank.id })}><Icon n="arrowDown" s={13} /> Move to wallet</Pill>
                <Pill onClick={() => nav.push('bank', { id: bank.id })}>Transactions <Icon n="chev" s={12} /></Pill>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                <div className="label">{header}</div>
                <button onClick={() => store.set((d) => { d.hide = !d.hide; })} style={{ border: 'none', background: 'none', padding: 0 }} aria-label="Hide amounts"><Icon n={s.hide ? 'eyeOff' : 'eye'} s={20} c="var(--ink2)" /></button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0 16px', flexWrap: 'wrap' }}>
                <div className="mono" style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em' }}>{m(big)}</div>
              </div>
              <Bar parts={rows.map((r) => [r[1], r[2]])} />
              <div style={{ marginTop: 8 }}>
                {rows.map(([label, v, c]) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
                    <div style={{ flex: 1, fontSize: 15.5, color: 'var(--ink)' }}>{label}</div>
                    <div className="mono" style={{ fontSize: 14.5 }}>{s.hide ? '••••' : fmt(v, { short: true })}</div>
                    <div className="mono" style={{ fontSize: 13, color: 'var(--ink3)', width: 38, textAlign: 'right' }}>{Math.round((v / total) * 100)}%</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {todo.length > 0 && (
            <Card onClick={() => nav.push('kyc')} style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
              <Tile n={s.wallet ? 'shieldCheck' : 'shield'} tone="amber" size={42} icon={19} radius={12} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 500 }}>{s.wallet ? `Finish setup · ${8 - todo.length} of 8` : 'Get your account number'}</div>
                <div style={{ fontSize: 13, color: 'var(--ink2)', marginTop: 2 }}>{s.wallet ? `${TIERS[tierOf(s.user)].name}. ${todo[0].label} next.` : 'Verify BVN or NIN to open your Savvy Bee Wallet'}</div>
              </div>
              <Icon n="chev" s={18} c="var(--ink3)" />
            </Card>
          )}

          <div className="label" style={{ margin: '26px 0 12px' }}>Where your money is working</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <WorkTile icon="card" tone="grey" title="Spendable" body={s.wallet ? `${m(p.wallet)} · safe-to-spend ${s.hide ? '••' : fmt(sts.value, { short: true })}` : 'No wallet yet'} onClick={() => nav.go('spend')} />
            <WorkTile icon="arrowUp" tone="teal" title="Savings" body={`${m(p.saved)} · ${s.goals.length} goal${s.goals.length === 1 ? '' : 's'}${s.goals.some((g) => g.monthly) ? ' · auto-save on' : ''}`} onClick={() => nav.go('save')} />
            <WorkTile icon="invest" tone="blue" title="Investments" body={p.invested ? `${m(p.invested)} · ${s.holdings.length} holdings` : 'Not started'} onClick={() => nav.go('invest')} />
            <WorkTile icon="hive" tone="purple" title="Hive" body={p.hive ? `${m(p.hive)} · ${s.circles.length} circles` : 'No circles yet'} onClick={() => nav.go('hive')} />
          </div>
        </div>
      </div>
      <AskBar />
    </div>
  );
}

function WorkTile({ icon, tone, title, body, onClick }: { icon: string; tone: string; title: string; body: string; onClick: () => void }) {
  return (
    <Card onClick={onClick} pad={16}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Tile n={icon} tone={tone} size={34} icon={17} radius={9} /><div style={{ fontSize: 16, fontWeight: 500 }}>{title}</div></div>
      <div className="mono" style={{ fontSize: 12.5, color: 'var(--ink2)', marginTop: 12, lineHeight: 1.5 }}>{body}</div>
    </Card>
  );
}

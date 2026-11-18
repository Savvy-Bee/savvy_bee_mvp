import { describe, it, expect } from 'vitest';
import { demo, fresh } from '../src/seed';
import { positions, safeToSpend, monthStats, subsSummary, tierOf, walletBalance, fmt, consequence, limitLeft } from '../src/engine';
import { ask } from '../src/nahl';
import { vtRequestId } from '../src/rails/mock';

const NOW = new Date(2026, 10, 18, 12); // 18 Nov 2026

describe('demo persona matches the website demo', () => {
  const s = demo(NOW);
  it('positions', () => {
    const p = positions(s);
    expect(fmt(p.total)).toBe('₦1,575,900');
    expect(fmt(p.wallet)).toBe('₦847,200');
    expect(fmt(p.external)).toBe('₦333,200');
    expect(fmt(p.saved)).toBe('₦215,000');
    expect(fmt(p.invested)).toBe('₦102,500');
    expect(fmt(p.hive)).toBe('₦78,000');
    expect(fmt(p.savvy)).toBe('₦1,242,700');
  });
  it('safe to spend is wallet minus bills before payday minus floor', () => {
    const x = safeToSpend(s, NOW);
    expect(fmt(x.bills)).toBe('₦190,200');
    expect(fmt(x.value)).toBe('₦612,000');
  });
  it('month spend and budgets', () => {
    const m = monthStats(s, NOW);
    expect(fmt(m.spent)).toBe('₦96,900');
    expect(fmt(m.under)).toBe('₦6,100');
    expect(fmt(m.inflow)).toBe('₦320,000');
    expect(fmt(m.saved)).toBe('₦60,000');
    expect(fmt(m.invested)).toBe('₦40,000');
    expect(m.over.map((r) => r.cat)).toEqual(['Food delivery']);
    expect(m.byDay.reduce((a, b) => a + b, 0)).toBe(m.spent);
  });
  it('unused subscriptions', () => { expect(fmt(subsSummary(s).unusedMonthly)).toBe('₦7,200'); });
  it('tier 3', () => { expect(tierOf(s.user)).toBe(3); });
});

describe('rules', () => {
  it('fresh user has tier 0 and no wallet', () => { const s = fresh(); expect(tierOf(s.user)).toBe(0); expect(positions(s).wallet).toBe(0); });
  it('held debits reduce balance, released do not', () => {
    const s = demo(NOW); const b = walletBalance(s.ledger);
    s.ledger.push({ id: 'h', date: NOW.toISOString(), narration: 'x', amount: -500000, kind: 'bill', category: 'Bills', status: 'held', ref: 'r' });
    expect(walletBalance(s.ledger)).toBe(b - 500000);
    s.ledger[s.ledger.length - 1].status = 'released';
    expect(walletBalance(s.ledger)).toBe(b);
  });
  it('tier 1 daily limit counts only external debits today', () => {
    const s = demo(NOW); s.user.nin = ''; s.user.addressStatus = 'none';
    expect(limitLeft(s, NOW)).toBe(5_000_000); // ₦50,000 tier 1, nothing sent today
  });
  it('consequence flags floor breach', () => {
    const s = demo(NOW);
    expect(consequence(s, 600_000_00, NOW).breachesFloor).toBe(false);
    expect(consequence(s, 640_000_00, NOW).breachesFloor).toBe(true);
  });
  it('vtpass request id starts with Lagos time', () => {
    expect(vtRequestId(new Date(Date.UTC(2026, 10, 18, 11, 5)))).toMatch(/^202611181205/);
  });
});

describe('nahl', () => {
  const s = demo(NOW);
  it('detty december proposes a pause with maths', () => {
    const a = ask('Can I afford Detty December?', s, NOW);
    expect(a.maths?.length).toBeGreaterThan(4);
    expect(a.parts?.[0].t).toBe('Yes, with one change. ');
    expect(a.actions?.[0].kind).toBe('pause_goal');
  });
  it('salary answer names food overspend', () => {
    const a = ask('What is eating my salary?', s, NOW);
    expect(a.parts?.map((p) => p.t).join('')).toMatch(/over on food delivery/);
  });
  it('never gives buy advice', () => { expect(ask('Should I buy more GTCO?', s, NOW).text).toMatch(/don't tell you what to buy/); });
});

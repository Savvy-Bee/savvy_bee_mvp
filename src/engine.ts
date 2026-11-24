// Pure money maths. No React, no rails. Everything here is unit tested.
import { TIERS, type Tier } from './config';
import type { State, Txn, LedgerEntry, User } from './model';
import { BUDGET_RAILS } from './rails/synth';

export const fmt = (k: number, opts: { sign?: boolean; short?: boolean } = {}) => {
  const n = k / 100;
  const s = opts.sign ? (n > 0 ? '+' : n < 0 ? '−' : '') : n < 0 ? '−' : '';
  const a = Math.abs(n);
  if (opts.short) {
    if (a >= 1_000_000) return `${s}₦${(a / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}m`;
    if (a >= 1_000) return `${s}₦${Math.round(a / 1_000)}k`;
  }
  return `${s}₦${Math.round(a).toLocaleString('en-NG')}`;
};
export const naira = (n: number) => Math.round(n * 100);

// ---------- identity ----------
export function tierOf(u: User): Tier {
  const b = !!u.bvn, n = !!u.nin;
  if (b && n && u.addressStatus === 'verified') return 3;
  if (b && n) return 2;
  if (b || n) return 1;
  return 0;
}
export const initials = (name: string) => (name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || 'SB').toUpperCase();

// ---------- wallet ledger ----------
/** Posted money plus held (reserved) debits. Released holds never count. */
export const walletBalance = (ledger: LedgerEntry[]) => ledger.filter((e) => e.status !== 'released').reduce((s, e) => s + e.amount, 0);
export const heldAmount = (ledger: LedgerEntry[]) => -ledger.filter((e) => e.status === 'held').reduce((s, e) => s + e.amount, 0);

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Money that left the wallet to someone else today. Own-pot moves don't count toward CBN limits. */
export function sentToday(ledger: LedgerEntry[], now = new Date()) {
  return -ledger.filter((e) => e.amount < 0 && !e.internal && e.status !== 'released' && sameDay(new Date(e.date), now)).reduce((s, e) => s + e.amount, 0);
}
export function limitLeft(s: State, now = new Date()) {
  const t = tierOf(s.user);
  return Math.max(0, TIERS[t].dailyLimit - sentToday(s.ledger, now));
}
/** Would crediting this amount breach the tier's balance cap? */
export function capRoom(s: State) {
  const cap = TIERS[tierOf(s.user)].maxBalance;
  return cap === null ? Infinity : Math.max(0, cap - walletBalance(s.ledger));
}

// ---------- positions ----------
export function positions(s: State) {
  const external = s.accounts.reduce((a, x) => a + x.balance, 0);
  const wallet = s.wallet ? walletBalance(s.ledger) : 0;
  const saved = s.goals.reduce((a, g) => a + g.saved, 0);
  const invested = s.holdings.reduce((a, h) => a + Math.round(h.units * h.price), 0);
  const hive = s.circles.reduce((a, c) => a + c.myShare, 0);
  return { external, wallet, saved, invested, hive, savvy: wallet + saved + invested + hive, total: external + wallet + saved + invested + hive };
}

// ---------- feed ----------
export function ledgerTxns(ledger: LedgerEntry[]): Txn[] {
  return ledger.filter((e) => e.status !== 'released' && e.kind !== 'opening').map((e) => ({
    id: e.id, date: e.date, narration: e.narration, amount: Math.abs(e.amount), direction: e.amount >= 0 ? 'in' : 'out', category: e.category, source: 'wallet', internal: e.internal,
  }));
}
export function feed(s: State): Txn[] {
  return [...ledgerTxns(s.ledger), ...s.accounts.flatMap((a) => a.txns)].sort((a, b) => b.date.localeCompare(a.date));
}
const inMonth = (iso: string, now: Date) => { const d = new Date(iso); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d <= now; };

export function monthStats(s: State, now = new Date()) {
  const rows = feed(s).filter((t) => inMonth(t.date, now));
  const rails = BUDGET_RAILS.map((r) => ({ ...r, limit: s.budgets?.[r.cat] ?? r.limit, spent: rows.filter((t) => t.direction === 'out' && t.category === r.cat).reduce((a, t) => a + t.amount, 0) }));
  const spent = rails.reduce((a, r) => a + r.spent, 0);
  const budget = rails.reduce((a, r) => a + r.limit, 0);
  const inflow = rows.filter((t) => t.direction === 'in' && !t.internal && t.category === 'Income').reduce((a, t) => a + t.amount, 0);
  const saved = rows.filter((t) => t.direction === 'out' && t.category === 'Savings').reduce((a, t) => a + t.amount, 0);
  const invested = rows.filter((t) => t.direction === 'out' && t.category === 'Investing').reduce((a, t) => a + t.amount, 0);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - now.getDate();
  const byDay = Array.from({ length: daysInMonth }, (_, i) => rows.filter((t) => t.direction === 'out' && !t.internal && new Date(t.date).getDate() === i + 1 && BUDGET_RAILS.some((r) => r.cat === t.category)).reduce((a, t) => a + t.amount, 0));
  return { rows, rails, spent, budget, under: budget - spent, inflow, saved, invested, daysLeft, daysInMonth, byDay, over: rails.filter((r) => r.spent > r.limit) };
}

// ---------- safe to spend ----------
/** Commitments still due from the wallet before the next payday. */
export function dueBeforePayday(s: State, now = new Date()) {
  const d = now.getDate();
  const payday = s.payday;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const inWindow = (day: number) => (payday > d ? day > d && day < payday : day > d || day < payday);
  return s.commitments
    .filter((c) => inWindow(Math.min(c.day, daysInMonth)))
    .filter((c) => !(c.kind === 'goal' && s.goals.find((g) => g.id === c.goalId)?.pausedCycles))
    .sort((a, b) => ((a.day - d + 31) % 31) - ((b.day - d + 31) % 31));
}
export function safeToSpend(s: State, now = new Date()) {
  const wallet = s.wallet ? walletBalance(s.ledger) : 0;
  const due = dueBeforePayday(s, now);
  const bills = due.reduce((a, c) => a + c.amount, 0);
  const floor = s.user.floor;
  return { wallet, bills, floor, due, value: Math.max(0, wallet - bills - floor) };
}

// ---------- subscriptions ----------
export function subsSummary(s: State) {
  const live = s.subs.filter((x) => !x.cancelled);
  const unused = live.filter((x) => x.lastOpenedDays >= 30);
  return { live, unused, monthly: live.reduce((a, x) => a + x.amount, 0), unusedMonthly: unused.reduce((a, x) => a + x.amount, 0) };
}

// ---------- goals ----------
export function goalEta(g: { target: number; saved: number; monthly: number; pausedCycles: number }, now = new Date()) {
  if (g.saved >= g.target) return { months: 0, date: now };
  if (!g.monthly) return { months: Infinity, date: null as Date | null };
  const months = Math.ceil((g.target - g.saved) / g.monthly) + g.pausedCycles;
  const d = new Date(now.getFullYear(), now.getMonth() + months, Math.min(now.getDate(), 28));
  return { months, date: d };
}

// ---------- consequence of a spend ----------
/** What a spend of `amount` does to safe-to-spend and the floor, before it happens. */
export function consequence(s: State, amount: number, now = new Date()) {
  const sts = safeToSpend(s, now);
  const after = sts.wallet - amount;
  const afterBills = after - sts.bills;
  return {
    after, safeAfter: Math.max(0, afterBills - sts.floor),
    breachesFloor: afterBills < sts.floor,
    short: after < 0,
    billsAtRisk: afterBills < 0 ? sts.due.filter((_, i, arr) => arr.slice(0, i + 1).reduce((a, c) => a + c.amount, 0) > after) : [],
  };
}

export const monthName = (d = new Date()) => d.toLocaleString('en-GB', { month: 'long' });
export const dayLabel = (iso: string) => {
  const d = new Date(iso), t = new Date();
  const y = new Date(t); y.setDate(t.getDate() - 1);
  if (sameDay(d, t)) return 'Today';
  if (sameDay(d, y)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
export const ordinal = (n: number) => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] ?? 'th');

// ---------- affordability over a window ----------
const dim = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
/**
 * Can the user spend `cost` by `target` and still sit on or above their Safety Floor?
 * Walks each day from tomorrow to `target`: adds a salary on each payday (sized at this month's income so far),
 * subtracts every wallet commitment that falls due (paused goal transfers skipped) and everyday spend at this month's pace.
 * Spendable = wallet + linked banks; pots, investments and circles are not counted as spendable.
 */
export function affordBy(s: State, cost: number, target: Date, now = new Date()) {
  const p = positions(s);
  const spendable = p.wallet + p.external;
  const m = monthStats(s, now);
  const pace = Math.round(m.spent / Math.max(1, now.getDate()));
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.round((new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime() - start.getTime()) / 86400_000));
  let paydays = 0;
  const due: { name: string; amount: number; date: string }[] = [];
  for (let i = 1; i <= days; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    if (Math.min(s.payday, dim(d)) === d.getDate()) paydays++;
    for (const c of s.commitments) {
      if (Math.min(c.day, dim(d)) !== d.getDate()) continue;
      if (c.kind === 'goal' && s.goals.find((g) => g.id === c.goalId)?.pausedCycles) continue;
      due.push({ name: c.name, amount: c.amount, date: d.toISOString().slice(0, 10) });
    }
  }
  const salary = m.inflow * paydays;
  const bills = due.reduce((a, c) => a + c.amount, 0);
  const everyday = pace * days;
  const land = spendable + salary - bills - everyday - cost;
  const floor = s.user.floor;
  return { cost, days, spendable, paydays, salary, bills, due, pace, everyday, land, floor, ok: land >= floor, shortBy: Math.max(0, floor - land) };
}

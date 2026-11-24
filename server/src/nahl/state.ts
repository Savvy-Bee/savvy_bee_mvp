// Builds the app's State shape for one user from Postgres, so Nahl runs the exact engine maths the app runs.
// Hive circles are not in the backend yet, so circles is always [] here.
import type { State, LedgerEntry, LinkedAccount, Txn, Goal, Commitment, Sub, Holding, BillReceipt, Note } from '../../../src/model';
import { fresh } from '../../../src/seed';
import type { Q } from '../db';

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

export async function loadState(db: Q, userId: string): Promise<State> {
  const one = async (sql: string) => (await db.query(sql, [userId])).rows;
  const [[u], [w], ledger, accounts, txns, goals, commitments, subs, budgets, holdings, bills, notes] = await Promise.all([
    one(`SELECT * FROM users WHERE id = $1`),
    one(`SELECT * FROM wallets WHERE user_id = $1`),
    one(`SELECT * FROM ledger_entries WHERE user_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM linked_accounts WHERE user_id = $1 AND status <> 'unlinked'`),
    one(`SELECT * FROM bank_transactions WHERE user_id = $1 ORDER BY date DESC LIMIT 2000`),
    one(`SELECT * FROM goals WHERE user_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM commitments WHERE user_id = $1`),
    one(`SELECT * FROM subscriptions WHERE user_id = $1`),
    one(`SELECT * FROM budgets WHERE user_id = $1`),
    one(`SELECT * FROM holdings WHERE user_id = $1`),
    one(`SELECT * FROM bill_payments WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`),
    one(`SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`),
  ]);
  if (!u) throw new Error(`no user ${userId}`);

  const s = fresh();
  s.stage = 'app';
  s.user = {
    ...s.user, phone: u.phone, email: u.email, emailConfirmed: u.email_confirmed, name: u.name, dob: u.dob, address: u.address,
    addressStatus: u.address_status, bvn: u.bvn_masked ?? '', nin: u.nin_masked ?? '', floor: Number(u.floor_kobo), floorSet: true,
  };
  s.payday = Number(u.payday);
  s.wallet = w ? { accountNumber: w.account_number, bankName: w.bank_name, accountName: w.account_name, orderRef: w.order_ref, txRef: w.tx_ref, createdAt: iso(w.created_at) } : null;
  s.ledger = ledger.map((e: any): LedgerEntry => ({
    id: e.id, date: iso(e.created_at), narration: e.narration, amount: Number(e.amount), kind: e.kind, category: e.category,
    status: e.status, ref: e.ref, counterparty: e.counterparty ?? undefined, internal: e.internal,
  }));
  s.accounts = accounts.map((a: any): LinkedAccount => ({
    id: a.id, bankCode: a.bank_code, name: a.bank_name, type: a.type, accountNumber: a.account_number, balance: Number(a.balance_kobo),
    lastSynced: a.last_synced ? iso(a.last_synced) : '', status: a.status,
    txns: txns.filter((t: any) => t.account_id === a.id).map((t: any): Txn => ({
      id: t.id, date: iso(t.date), narration: t.narration, amount: Number(t.amount), direction: t.direction, category: t.category, source: a.id, internal: t.internal,
    })),
  }));
  s.goals = goals.map((g: any): Goal => ({
    id: g.id, name: g.name, target: Number(g.target), saved: Number(g.saved), color: g.color, monthly: Number(g.monthly), day: g.day,
    pausedCycles: g.paused_cycles, lockedUntil: g.locked_until ? iso(g.locked_until) : undefined, due: g.due ? iso(g.due) : undefined,
  }));
  s.commitments = commitments.map((c: any): Commitment => ({ id: c.id, name: c.name, amount: Number(c.amount), day: c.day, kind: c.kind, goalId: c.goal_id ?? undefined }));
  s.subs = subs.map((x: any): Sub => ({ id: x.id, name: x.name, amount: Number(x.amount), source: x.source, day: x.day, lastOpenedDays: x.last_opened_days, cancelled: x.cancelled }));
  s.budgets = Object.fromEntries(budgets.map((b: any) => [b.category, Number(b.amount)]));
  // Invest is on mocks: no market price on the server yet, so value holdings at cost.
  s.holdings = holdings.map((h: any): Holding => ({ ticker: h.ticker, name: h.name, units: Number(h.units), cost: Number(h.cost), price: Math.round(Number(h.cost) / Math.max(1e-9, Number(h.units))), kind: h.kind }));
  s.bills = bills.map((b: any): BillReceipt => ({
    id: b.id, date: iso(b.created_at), category: b.category, biller: b.biller, customerRef: b.customer_ref, customerName: b.customer_name ?? undefined, plan: b.plan ?? undefined,
    amount: Number(b.amount), status: b.status, requestId: b.request_id, token: b.token ?? undefined, units: b.units == null ? undefined : Number(b.units), entryId: b.entry_id,
  }));
  s.notes = notes.map((n: any): Note => ({ id: n.id, date: iso(n.created_at), title: n.title, body: n.body, read: n.read, tone: n.tone ?? 'info' }));
  s.frozen = !!w?.frozen;
  return s;
}

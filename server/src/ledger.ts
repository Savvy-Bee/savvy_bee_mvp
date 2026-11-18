// The wallet ledger. All balance maths lives here so no route can get it wrong.
// Rules: amounts are signed kobo; balance counts posted + held; released entries never count.
// Debits take a row lock on the wallet so two concurrent sends cannot both pass the balance check.
import type { Q } from './db';
import { TIERS, type Tier } from './config';
import { HttpError, id } from './util';

export interface UserRow { id: string; phone: string; name: string; email: string; bvn_masked: string | null; nin_masked: string | null; address_status: string; floor_kobo: number; payday: number; pin_hash: string | null; email_confirmed: boolean; dob: string }

export function tierOf(u: Pick<UserRow, 'bvn_masked' | 'nin_masked' | 'address_status'>): Tier {
  const b = !!u.bvn_masked, n = !!u.nin_masked;
  if (b && n && u.address_status === 'verified') return 3;
  if (b && n) return 2;
  if (b || n) return 1;
  return 0;
}

export async function balance(q: Q, userId: string) {
  const r = await q.query<{ bal: number; held: number }>(
    `SELECT COALESCE(SUM(amount) FILTER (WHERE status IN ('posted','held')), 0)::bigint AS bal,
            COALESCE(SUM(amount) FILTER (WHERE status = 'held'), 0)::bigint AS held
       FROM ledger_entries WHERE user_id = $1`, [userId]);
  return { balance: Number(r.rows[0].bal), held: -Number(r.rows[0].held) };
}

/** Money sent or spent today (Lagos day), counting held and posted outbound transfers and bills. */
export async function spentToday(q: Q, userId: string) {
  const r = await q.query<{ s: number }>(
    `SELECT COALESCE(-SUM(amount), 0)::bigint AS s FROM ledger_entries
      WHERE user_id = $1 AND amount < 0 AND internal = FALSE AND kind IN ('transfer','bill','fee') AND status IN ('posted','held')
        AND (created_at AT TIME ZONE 'Africa/Lagos')::date = (now() AT TIME ZONE 'Africa/Lagos')::date`, [userId]);
  return Number(r.rows[0].s);
}

export async function limits(q: Q, user: UserRow) {
  const t = tierOf(user);
  const { balance: bal, held } = await balance(q, user.id);
  const spent = await spentToday(q, user.id);
  const cap = TIERS[t].maxBalance;
  return { tier: t, tierName: TIERS[t].name, balance: bal, held, available: bal, dailyLimit: TIERS[t].dailyLimit, limitLeftToday: Math.max(0, TIERS[t].dailyLimit - spent), maxBalance: cap, capRoom: cap === null ? null : Math.max(0, cap - bal) };
}

export interface EntryIn { amount: number; kind: string; category: string; status: 'posted' | 'held'; ref: string; narration: string; counterparty?: string; internal?: boolean }

export async function insert(q: Q, userId: string, e: EntryIn) {
  const eid = id('led');
  await q.query(`INSERT INTO ledger_entries (id,user_id,amount,kind,category,status,ref,narration,counterparty,internal) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [eid, userId, e.amount, e.kind, e.category, e.status, e.ref, e.narration, e.counterparty ?? null, e.internal ?? false]);
  return eid;
}

/**
 * Reserve money for an outbound payment. Locks the wallet row, checks balance and (for external money)
 * the tier daily limit, then writes held debits. Call inside db.tx().
 */
export async function hold(q: Q, user: UserRow, entries: EntryIn[], opts: { checkDailyLimit: boolean }) {
  const w = await q.query(`SELECT frozen FROM wallets WHERE user_id = $1 FOR UPDATE`, [user.id]);
  if (!w.rows.length) throw new HttpError(409, 'no_wallet', 'Verify your BVN or NIN to open your wallet');
  if (w.rows[0].frozen) throw new HttpError(423, 'frozen', 'Your wallet is frozen. Unfreeze it in Settings.');
  const total = -entries.reduce((a, e) => a + e.amount, 0);
  const { balance: bal } = await balance(q, user.id);
  if (total > bal) throw new HttpError(422, 'insufficient', 'Not enough in your wallet', { balance: bal });
  if (opts.checkDailyLimit) {
    const l = await limits(q, user);
    const external = -entries.filter((e) => e.kind !== 'fee').reduce((a, e) => a + e.amount, 0);
    if (external > l.limitLeftToday) throw new HttpError(422, 'limit', `${l.tierName} lets you send ${naira(l.limitLeftToday)} more today`, { limitLeftToday: l.limitLeftToday });
  }
  const ids: string[] = [];
  for (const e of entries) ids.push(await insert(q, user.id, e));
  return ids;
}

export async function settle(q: Q, entryIds: string[], ok: boolean) {
  await q.query(`UPDATE ledger_entries SET status = $1, updated_at = now() WHERE id = ANY($2) AND status = 'held'`, [ok ? 'posted' : 'released', entryIds]);
}

export async function notify(q: Q, userId: string, title: string, body: string, tone: 'good' | 'warn' | 'info' = 'info') {
  await q.query(`INSERT INTO notifications (id,user_id,title,body,tone) VALUES ($1,$2,$3,$4,$5)`, [id('n'), userId, title, body, tone]);
}

export const naira = (kobo: number) => '₦' + (kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 });

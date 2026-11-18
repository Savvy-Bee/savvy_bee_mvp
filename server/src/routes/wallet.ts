// The Savvy Bee Wallet: the only account where money moves.
import { Router } from 'express';
import { z } from 'zod';
import type { Db, Q } from '../db';
import type { Providers } from '../providers/types';
import { insert, limits, notify, naira, type UserRow } from '../ledger';
import { HttpError, id, wrap } from '../util';
import { once } from '../idempotency';
import { requirePin } from '../auth';

export async function walletView(q: Q, u: UserRow) {
  const w = (await q.query(`SELECT * FROM wallets WHERE user_id = $1`, [u.id])).rows[0];
  if (!w) return null;
  return { accountNumber: w.account_number, bankName: w.bank_name, accountName: w.account_name, frozen: w.frozen, createdAt: w.created_at, ...(await limits(q, u)) };
}

const entryView = (e: any) => ({ id: e.id, date: e.created_at, narration: e.narration, amount: Number(e.amount), kind: e.kind, category: e.category, status: e.status, ref: e.ref, counterparty: e.counterparty, internal: e.internal });

export function walletRoutes(db: Db, p: Providers) {
  const r = Router();

  r.get('/', wrap(async (req) => ({ wallet: await walletView(db, req.user) })));

  /** Newest first. Cursor = the `date` of the last entry you have. */
  r.get('/ledger', wrap(async (req) => {
    const { before, limit } = z.object({ before: z.string().optional(), limit: z.coerce.number().int().min(1).max(200).default(50) }).parse(req.query);
    const rows = (await db.query(`SELECT * FROM ledger_entries WHERE user_id = $1 AND ($2::timestamptz IS NULL OR created_at < $2) ORDER BY created_at DESC LIMIT $3`, [req.user.id, before ?? null, limit])).rows;
    return { entries: rows.map(entryView), next: rows.length === limit ? rows[rows.length - 1].created_at : null };
  }));

  r.post('/freeze', wrap(async (req) => {
    const { frozen } = z.object({ frozen: z.boolean() }).parse(req.body);
    await db.query(`UPDATE wallets SET frozen = $2 WHERE user_id = $1`, [req.user.id, frozen]);
    return { frozen };
  }));

  /** Top up from a linked bank with a Mono DirectPay one-time debit. Credits on success (mock) or on the Mono webhook (live). */
  r.post('/fund', wrap(async (req) => once(db, req, async () => {
    const b = z.object({ accountId: z.string(), amount: z.number().int().positive(), pin: z.string() }).parse(req.body);
    requirePin(req.user, b.pin);
    const a = (await db.query(`SELECT * FROM linked_accounts WHERE id = $1 AND user_id = $2 AND status = 'active'`, [b.accountId, req.user.id])).rows[0];
    if (!a) throw new HttpError(404, 'no_account', 'Link that bank again');
    const l = await limits(db, req.user);
    if (l.tier === 0) throw new HttpError(409, 'no_wallet', 'Open your wallet first');
    if (l.capRoom !== null && b.amount > l.capRoom) throw new HttpError(422, 'balance_cap', `That would pass your ${l.tierName} balance cap. Verify more ID first.`);
    const reference = id('SBF');
    const res = await p.mono.directDebit({ accountId: a.id, amount: b.amount, reference, name: req.user.name, email: req.user.email || `${req.user.phone}@users.mysavvybee.com` });
    if (res.status === 'failed') throw new HttpError(402, 'debit_declined', `${a.bank_name} declined the debit. Nothing left your account.`);
    if (res.status === 'successful') {
      await db.tx(async (q) => {
        await insert(q, req.user.id, { amount: b.amount, kind: 'inflow', category: 'Transfers', status: 'posted', ref: reference, narration: `Top up from ${a.bank_name}`, internal: true });
        await notify(q, req.user.id, 'Money in', `${naira(b.amount)} from ${a.bank_name} landed in your wallet.`, 'good');
      });
    }
    return { status: res.status, reference, authorizeUrl: res.url ?? null };
  })));

  return r;
}

// Linked banks via Mono Connect. View only.
import { Router } from 'express';
import { z } from 'zod';
import type { Db, Q } from '../db';
import type { Providers } from '../providers/types';
import { categorise } from '../categorise';
import { HttpError, id, wrap } from '../util';

const view = (a: any) => ({ id: a.id, bankCode: a.bank_code, name: a.bank_name, type: a.type, accountNumber: a.account_number, balance: Number(a.balance_kobo), status: a.status, lastSynced: a.last_synced });

export async function syncAccount(q: Q, p: Providers, userId: string, accountId: string) {
  const [acct, txns] = await Promise.all([p.mono.account(accountId), p.mono.transactions(accountId)]);
  await q.query(`UPDATE linked_accounts SET balance_kobo = $2, last_synced = now(), status = 'active' WHERE id = $1`, [accountId, acct.balance]);
  for (const t of txns) {
    const c = categorise(t.narration, t.type);
    await q.query(`INSERT INTO bank_transactions (id, account_id, user_id, date, narration, amount, direction, category, internal) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      [t.id, accountId, userId, t.date, t.narration, Math.abs(t.amount), t.type === 'credit' ? 'in' : 'out', c.category, c.internal]);
  }
}

export function bankRoutes(db: Db, p: Providers) {
  const r = Router();

  r.get('/', wrap(async (req) => ({ accounts: (await db.query(`SELECT * FROM linked_accounts WHERE user_id = $1 AND status <> 'unlinked' ORDER BY created_at`, [req.user.id])).rows.map(view) })));

  /** Step 1: get a Mono Connect URL to open in a webview / the Connect SDK. */
  r.post('/link/start', wrap(async (req) => {
    const ref = id('lnk');
    const { url } = await p.mono.initiate({ name: req.user.name || 'Savvy Bee user', email: req.user.email || `${req.user.phone}@users.mysavvybee.com`, ref, scope: 'auth' });
    return { url, ref };
  }));

  /** Step 2: the widget hands the app a one-time `code`; exchange it for a permanent account id and pull data. */
  r.post('/link/complete', wrap(async (req) => {
    const { code } = z.object({ code: z.string() }).parse(req.body);
    const { accountId } = await p.mono.exchange(code);
    const a = await p.mono.account(accountId);
    await db.tx(async (q) => {
      // One link per bank per user: relinking replaces the old one.
      await q.query(`UPDATE linked_accounts SET status = 'unlinked' WHERE user_id = $1 AND bank_code = $2 AND id <> $3`, [req.user.id, a.bankCode, accountId]);
      await q.query(`INSERT INTO linked_accounts (id, user_id, bank_code, bank_name, type, account_number, balance_kobo) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO UPDATE SET status = 'active'`,
        [accountId, req.user.id, a.bankCode, a.bankName, a.type, a.accountNumber, a.balance]);
      await syncAccount(q, p, req.user.id, accountId);
    });
    return { account: view((await db.query(`SELECT * FROM linked_accounts WHERE id = $1`, [accountId])).rows[0]) };
  }));

  r.get('/:id/transactions', wrap(async (req) => {
    const rows = (await db.query(`SELECT * FROM bank_transactions WHERE user_id = $1 AND account_id = $2 ORDER BY date DESC LIMIT 200`, [req.user.id, req.params.id])).rows;
    return { transactions: rows.map((t) => ({ id: t.id, date: t.date, narration: t.narration, amount: Number(t.amount), direction: t.direction, category: t.category, source: t.account_id, internal: t.internal })) };
  }));

  r.post('/:id/sync', wrap(async (req) => {
    const a = (await db.query(`SELECT * FROM linked_accounts WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id])).rows[0];
    if (!a) throw new HttpError(404, 'no_account', 'Unknown account');
    if (a.status === 'reauth') throw new HttpError(409, 'reauth_required', `${a.bank_name} needs you to log in again`);
    await db.tx((q) => syncAccount(q, p, req.user.id, a.id));
    return { account: view((await db.query(`SELECT * FROM linked_accounts WHERE id = $1`, [a.id])).rows[0]) };
  }));

  r.post('/:id/reauth', wrap(async (req) => {
    const { url } = await p.mono.initiate({ name: req.user.name, email: req.user.email || `${req.user.phone}@users.mysavvybee.com`, ref: id('rea'), scope: 'reauth', accountId: req.params.id });
    return { url };
  }));

  r.delete('/:id', wrap(async (req) => {
    await p.mono.unlink(req.params.id);
    await db.query(`UPDATE linked_accounts SET status = 'unlinked' WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]);
    return { ok: true };
  }));

  return r;
}

// Transfers out of the wallet to any Nigerian bank (Flutterwave payouts).
// Pattern: hold -> provider call -> post or release. Pending results are settled by the transfer.completed webhook or the job.
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import type { Providers } from '../providers/types';
import { TRANSFER_FEE } from '../config';
import { hold, settle, notify, naira } from '../ledger';
import { HttpError, id, titleCase, wrap } from '../util';
import { once } from '../idempotency';
import { requirePin } from '../auth';

export async function finishTransfer(db: Db, ref: string, status: 'SUCCESSFUL' | 'FAILED' | 'NEW' | 'PENDING', message: string) {
  if (status === 'NEW' || status === 'PENDING') return;
  await db.tx(async (q) => {
    const t = (await q.query(`SELECT * FROM transfers WHERE ref = $1 FOR UPDATE`, [ref])).rows[0];
    if (!t || t.status !== 'pending') return;
    const ok = status === 'SUCCESSFUL';
    const entries = (await q.query(`SELECT id FROM ledger_entries WHERE user_id = $1 AND ref = ANY($2)`, [t.user_id, [ref, ref + '_fee']])).rows.map((r: any) => r.id);
    await settle(q, entries, ok);
    await q.query(`UPDATE transfers SET status = $2, message = $3 WHERE ref = $1`, [ref, ok ? 'successful' : 'failed', message]);
    if (!ok) await notify(q, t.user_id, 'Transfer reversed', `${naira(Number(t.amount))} to ${titleCase(t.account_name)} did not go through (${message}). The money is back in your wallet.`, 'warn');
  });
}

const view = (t: any) => ({ ref: t.ref, status: t.status, amount: Number(t.amount), fee: Number(t.fee), accountName: t.account_name, accountNumber: t.account_number, bankName: t.bank_name, narration: t.narration, message: t.message, entryId: t.entry_id, createdAt: t.created_at });

export function transferRoutes(db: Db, p: Providers) {
  const r = Router();

  r.get('/banks', wrap(async () => ({ banks: await p.bank.banks() })));

  r.post('/resolve', wrap(async (req) => {
    const b = z.object({ accountNumber: z.string().regex(/^\d{10}$/), bankCode: z.string() }).parse(req.body);
    return { accountName: await p.bank.resolve(b.accountNumber, b.bankCode) };
  }));

  r.post('/', wrap(async (req) => once(db, req, async () => {
    const b = z.object({ bankCode: z.string(), bankName: z.string(), accountNumber: z.string().regex(/^\d{10}$/), accountName: z.string(), amount: z.number().int().min(100_00), narration: z.string().max(100).default(''), pin: z.string() }).parse(req.body);
    requirePin(req.user, b.pin);
    const fee = TRANSFER_FEE(b.amount);
    const ref = id('SBT');
    const [entryId] = await db.tx(async (q) => {
      const ids = await hold(q, req.user, [
        { amount: -b.amount, kind: 'transfer', category: 'Transfers', status: 'held', ref, narration: `To ${titleCase(b.accountName)}`, counterparty: `${b.bankName} · ${b.accountNumber}` },
        { amount: -fee, kind: 'fee', category: 'Transfers', status: 'held', ref: ref + '_fee', narration: 'Transfer fee' },
      ], { checkDailyLimit: true });
      await q.query(`INSERT INTO transfers (ref, user_id, bank_code, bank_name, account_number, account_name, amount, fee, narration, status, entry_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending',$10)`,
        [ref, req.user.id, b.bankCode, b.bankName, b.accountNumber, b.accountName, b.amount, fee, b.narration, ids[0]]);
      return ids;
    });
    try {
      const res = await p.bank.transfer({ bankCode: b.bankCode, accountNumber: b.accountNumber, amount: b.amount, narration: b.narration || 'Savvy Bee transfer', reference: ref });
      await db.query(`UPDATE transfers SET provider_id = $2 WHERE ref = $1`, [ref, res.id]);
      await finishTransfer(db, ref, res.status, res.message);
    } catch {
      // Network error or timeout: the payout may still happen. Keep the hold; the job and webhook settle it.
    }
    const t = (await db.query(`SELECT * FROM transfers WHERE ref = $1`, [ref])).rows[0];
    return { transfer: view(t), entryId };
  })));

  r.get('/:ref', wrap(async (req) => {
    const t = (await db.query(`SELECT * FROM transfers WHERE ref = $1 AND user_id = $2`, [req.params.ref, req.user.id])).rows[0];
    if (!t) throw new HttpError(404, 'not_found', 'Unknown transfer');
    return { transfer: view(t) };
  }));

  return r;
}

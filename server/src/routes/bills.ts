// Bills via VTpass. Same hold -> pay -> post/release pattern. Never refund on a timeout: requery first.
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import type { Providers } from '../providers/types';
import { hold, settle, notify, naira } from '../ledger';
import { HttpError, id, vtRequestId, wrap } from '../util';
import { once } from '../idempotency';
import { requirePin } from '../auth';

const view = (b: any) => ({ id: b.id, date: b.created_at, category: b.category, biller: b.biller, customerRef: b.customer_ref, customerName: b.customer_name, plan: b.plan, amount: Number(b.amount), status: b.status, requestId: b.request_id, token: b.token, units: b.units === null ? undefined : Number(b.units), entryId: b.entry_id });

export async function applyBill(db: Db, billId: string, res: { status: 'delivered' | 'pending' | 'failed' | 'reversed'; token?: string; units?: number }) {
  await db.tx(async (q) => {
    const b = (await q.query(`SELECT * FROM bill_payments WHERE id = $1 FOR UPDATE`, [billId])).rows[0];
    if (!b || (b.status !== 'pending' && !(b.status === 'delivered' && res.status === 'reversed'))) return;
    if (res.status === 'pending') return;
    if (res.status === 'delivered') {
      await settle(q, [b.entry_id], true);
      await q.query(`UPDATE bill_payments SET status = 'delivered', token = $2, units = $3 WHERE id = $1`, [billId, res.token ?? null, res.units ?? null]);
      if (res.token) await notify(q, b.user_id, 'Electricity token ready', `${res.token} · ${res.units} kWh for meter ${b.customer_ref}.`, 'good');
      return;
    }
    // failed, or reversed after the fact
    if (b.status === 'pending') await settle(q, [b.entry_id], false);
    else await q.query(`INSERT INTO ledger_entries (id,user_id,amount,kind,category,status,ref,narration) VALUES ($1,$2,$3,'reversal',$4,'posted',$5,$6)`, [id('led'), b.user_id, Number(b.amount), 'Bills', b.request_id + '_rev', `${b.biller} reversed`]);
    await q.query(`UPDATE bill_payments SET status = $2 WHERE id = $1`, [billId, res.status]);
    await notify(q, b.user_id, `${b.biller} payment ${res.status}`, `${naira(Number(b.amount))} is back in your wallet.`, 'warn');
  });
}

export function billRoutes(db: Db, p: Providers) {
  const r = Router();

  /** Meter / smartcard / phone check before paying. */
  r.post('/verify', wrap(async (req) => {
    const b = z.object({ serviceID: z.string(), billersCode: z.string(), type: z.string().optional() }).parse(req.body);
    return await p.vtpass.verify(b);
  }));

  r.get('/', wrap(async (req) => ({ bills: (await db.query(`SELECT * FROM bill_payments WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`, [req.user.id])).rows.map(view) })));

  r.post('/', wrap(async (req) => once(db, req, async () => {
    const b = z.object({ category: z.enum(['airtime', 'data', 'electricity', 'cable']), biller: z.string(), serviceID: z.string(), billersCode: z.string(), variationCode: z.string().optional(), plan: z.string().optional(), amount: z.number().int().min(50_00), phone: z.string(), customerName: z.string().optional(), pin: z.string() }).parse(req.body);
    requirePin(req.user, b.pin);
    const requestId = vtRequestId();
    const billId = id('bill');
    const cat = b.category === 'airtime' || b.category === 'data' ? 'Data' : b.category === 'electricity' ? 'Utilities' : 'Bills';
    const label = b.category === 'airtime' ? `${b.biller} airtime` : b.category === 'data' ? `${b.biller} data` : b.biller;
    await db.tx(async (q) => {
      const [entryId] = await hold(q, req.user, [{ amount: -b.amount, kind: 'bill', category: cat, status: 'held', ref: requestId, narration: label, counterparty: b.billersCode }], { checkDailyLimit: true });
      await q.query(`INSERT INTO bill_payments (id, user_id, request_id, category, biller, service_id, customer_ref, customer_name, plan, amount, status, entry_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending',$11)`,
        [billId, req.user.id, requestId, b.category, b.biller, b.serviceID, b.billersCode, b.customerName ?? null, b.plan ?? null, b.amount, entryId]);
    });
    try {
      const res = await p.vtpass.pay({ requestId, serviceID: b.serviceID, billersCode: b.billersCode, variationCode: b.variationCode, amount: b.amount, phone: b.phone });
      await applyBill(db, billId, res);
    } catch {
      // Timeout: the biller may still deliver. The job requeries; the hold stays until we know.
    }
    return { bill: view((await db.query(`SELECT * FROM bill_payments WHERE id = $1`, [billId])).rows[0]) };
  })));

  r.get('/:id', wrap(async (req) => {
    const b = (await db.query(`SELECT * FROM bill_payments WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id])).rows[0];
    if (!b) throw new HttpError(404, 'not_found', 'Unknown bill');
    return { bill: view(b) };
  }));

  /** Manual requery (the app's "Check again" button). The job also does this on a schedule. */
  r.post('/:id/requery', wrap(async (req) => {
    const b = (await db.query(`SELECT * FROM bill_payments WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id])).rows[0];
    if (!b) throw new HttpError(404, 'not_found', 'Unknown bill');
    if (b.status === 'pending') { await applyBill(db, b.id, await p.vtpass.requery(b.request_id)); await db.query(`UPDATE bill_payments SET requery_count = requery_count + 1 WHERE id = $1`, [b.id]); }
    return { bill: view((await db.query(`SELECT * FROM bill_payments WHERE id = $1`, [b.id])).rows[0]) };
  }));

  return r;
}

// Background settlement. Runs in-process every minute; move to pg-boss / a cron worker for production so it runs once across instances.
import type { Db } from './db';
import type { Providers } from './providers/types';
import { applyBill } from './routes/bills';
import { finishTransfer } from './routes/transfers';
import { notify } from './ledger';

export async function settlePending(db: Db, p: Providers) {
  // Bills: requery anything pending for 30s+. After 20 tries (~20 min) leave the hold and flag it for ops.
  const bills = (await db.query(`SELECT * FROM bill_payments WHERE status = 'pending' AND created_at < now() - interval '30 seconds' AND requery_count < 20`)).rows;
  for (const b of bills) {
    try {
      await applyBill(db, b.id, await p.vtpass.requery(b.request_id));
      const n = (await db.query(`UPDATE bill_payments SET requery_count = requery_count + 1 WHERE id = $1 RETURNING requery_count, status`, [b.id])).rows[0];
      if (n.status === 'pending' && n.requery_count >= 20) await notify(db, b.user_id, `${b.biller} is taking long`, 'We are checking with the biller. Your money is held, not lost.', 'warn');
    } catch { /* try next run */ }
  }
  // Transfers: ask Flutterwave about anything still pending after 2 minutes (the webhook usually beats us).
  const trs = (await db.query(`SELECT * FROM transfers WHERE status = 'pending' AND provider_id IS NOT NULL AND created_at < now() - interval '2 minutes'`)).rows;
  for (const t of trs) {
    try { const s = await p.bank.getTransfer(t.provider_id); await finishTransfer(db, t.ref, s.status, s.message); } catch { /* next run */ }
  }
  return { bills: bills.length, transfers: trs.length };
}

export function startJobs(db: Db, p: Providers) {
  const t = setInterval(() => { settlePending(db, p).catch((e) => console.error('settlePending', e)); }, 60_000);
  return () => clearInterval(t);
}

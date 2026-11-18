// Provider webhooks. Mounted at /webhooks (no user auth: each provider proves itself with a shared secret).
// Every event is stored raw first; the (provider, event_id) primary key makes retries no-ops.
import { Router, type Request } from 'express';
import type { Db } from '../db';
import type { Providers } from '../providers/types';
import { env } from '../config';
import { insert, limits, notify, naira, type UserRow } from '../ledger';
import { HttpError, titleCase, wrap } from '../util';
import { finishTransfer } from './transfers';
import { applyBill } from './bills';
import { syncAccount } from './banks';

async function record(db: Db, provider: string, eventId: string, payload: unknown) {
  const r = await db.query(`INSERT INTO webhook_events (provider, event_id, payload) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING event_id`, [provider, eventId, JSON.stringify(payload)]);
  return r.rows.length > 0; // false = we have seen this one
}
const done = (db: Db, provider: string, eventId: string, result: string) => db.query(`UPDATE webhook_events SET processed = TRUE, result = $3 WHERE provider = $1 AND event_id = $2`, [provider, eventId, result]);

/** Money into the user's NUBAN. Re-fetch from the wallet partner, match tx_ref, enforce the tier cap, credit once. */
export async function creditInflow(db: Db, p: Providers, partnerId: string): Promise<string> {
  const v = await p.bank.verifyTransaction(partnerId);
  if (v.status !== 'successful' || v.currency !== 'NGN') return 'not_successful';
  const w = (await db.query(`SELECT * FROM wallets WHERE tx_ref = $1`, [v.txRef])).rows[0];
  if (!w) return 'unknown_account';
  const u = (await db.query<UserRow>(`SELECT * FROM users WHERE id = $1`, [w.user_id])).rows[0];
  return db.tx(async (q) => {
    const seen = await q.query(`SELECT 1 FROM ledger_entries WHERE user_id = $1 AND ref = $2`, [u.id, v.partnerRef]);
    if (seen.rows.length) return 'duplicate';
    const l = await limits(q, u);
    if (l.capRoom !== null && v.amount > l.capRoom) {
      // Do not credit past the CBN tier cap. Ops returns the money to the sender (manual until Flutterwave refund API is wired).
      await notify(q, u.id, 'A payment was returned', `${naira(v.amount)} would take you past the ${l.tierName} balance cap. Verify more ID to raise it.`, 'warn');
      return 'balance_cap_return_to_sender';
    }
    const payload = (await q.query(`SELECT payload FROM webhook_events WHERE event_id = $1 OR event_id = $2`, [`charge_${partnerId}`, `inflow_${partnerId}`])).rows[0]?.payload?.data;
    const meta = payload?.meta ?? payload;
    const sender = meta?.originatorname ?? meta?.senderName;
    const from = sender ? titleCase(sender) : 'Bank transfer';
    await insert(q, u.id, { amount: v.amount, kind: 'inflow', category: 'Income', status: 'posted', ref: v.partnerRef, narration: `From ${from}`, counterparty: meta?.bankname ?? null });
    await notify(q, u.id, 'Money in', `${naira(v.amount)} from ${from} landed in your wallet.`, 'good');
    return 'credited';
  });
}

export function webhookRoutes(db: Db, p: Providers) {
  const r = Router();
  const need = (req: Request, header: string, secret: string) => {
    if (env.providers === 'live' && (!secret || req.header(header) !== secret)) throw new HttpError(401, 'bad_signature', 'Bad signature');
  };

  r.post('/flutterwave', wrap(async (req) => {
    need(req, 'verif-hash', env.flw.hash);
    const ev = req.body?.event ?? req.body?.['event.type'];
    const data = req.body?.data ?? {};
    if (ev === 'charge.completed') {
      const eid = `charge_${data.id}`;
      if (!(await record(db, 'flutterwave', eid, req.body))) return { ok: true, result: 'duplicate' };
      const res = await creditInflow(db, p, String(data.id));
      await done(db, 'flutterwave', eid, res);
      return { ok: true, result: res };
    }
    if (ev === 'transfer.completed') {
      const eid = `transfer_${data.id}_${data.status}`;
      if (!(await record(db, 'flutterwave', eid, req.body))) return { ok: true, result: 'duplicate' };
      await finishTransfer(db, data.reference, data.status, data.complete_message ?? '');
      await done(db, 'flutterwave', eid, data.status);
      return { ok: true };
    }
    return { ok: true, result: 'ignored' };
  }));

  /**
   * PayRep. ASSUMED event shape until PayRep's webhook docs arrive; only parsePayrep() should need to change:
   *   { event: 'inflow',   data: { id, accountNumber, amount, senderName, senderBank } }
   *   { event: 'transfer', data: { id, reference, status: 'SUCCESSFUL' | 'FAILED', message } }
   */
  r.post('/payrep', wrap(async (req) => {
    need(req, 'x-payrep-signature', env.payrep.webhookSecret);
    const ev = parsePayrep(req.body);
    if (!ev) return { ok: true, result: 'ignored' };
    const eid = `${ev.kind}_${ev.id}${ev.kind === 'transfer' ? '_' + ev.status : ''}`;
    if (!(await record(db, 'payrep', eid, req.body))) return { ok: true, result: 'duplicate' };
    let result: string;
    if (ev.kind === 'inflow') result = await creditInflow(db, p, ev.id);
    else { await finishTransfer(db, ev.reference, ev.status, ev.message); result = ev.status; }
    await done(db, 'payrep', eid, result);
    return { ok: true, result };
  }));

  r.post('/mono', wrap(async (req) => {
    need(req, 'mono-webhook-secret', env.mono.webhookSecret);
    const ev: string = req.body?.event ?? '';
    const data = req.body?.data ?? {};
    const accountId = data.account?._id ?? data.account?.id ?? data.id;
    const eid = `${ev}_${accountId ?? data.reference}_${data.meta?.updated_at ?? data.updated_at ?? ''}`;
    if (!(await record(db, 'mono', eid, req.body))) return { ok: true, result: 'duplicate' };
    if (ev.endsWith('reauthorisation_required')) await db.query(`UPDATE linked_accounts SET status = 'reauth' WHERE id = $1`, [accountId]);
    if (ev.endsWith('account_reauthorized') || ev.endsWith('account_updated')) {
      const a = (await db.query(`SELECT user_id FROM linked_accounts WHERE id = $1`, [accountId])).rows[0];
      if (a) await db.tx((q) => syncAccount(q, p, a.user_id, accountId));
    }
    if (ev.includes('direct_debit') && ev.includes('successful')) {
      // DirectPay top up settled: reference is the SBF_ ref we created in /v1/wallet/fund.
      const ref = data.reference;
      const acct = (await db.query(`SELECT user_id, bank_name FROM linked_accounts WHERE id = $1`, [data.account ?? accountId])).rows[0];
      if (acct) await db.tx(async (q) => {
        const seen = await q.query(`SELECT 1 FROM ledger_entries WHERE user_id = $1 AND ref = $2`, [acct.user_id, ref]);
        if (!seen.rows.length) {
          await insert(q, acct.user_id, { amount: Number(data.amount), kind: 'inflow', category: 'Transfers', status: 'posted', ref, narration: `Top up from ${acct.bank_name}`, internal: true });
          await notify(q, acct.user_id, 'Money in', `${naira(Number(data.amount))} from ${acct.bank_name} landed in your wallet.`, 'good');
        }
      });
    }
    await done(db, 'mono', eid, ev);
    return { ok: true };
  }));

  /** VTpass transaction-update callback. Unsigned, so we never trust the body: requery and apply that. */
  r.post('/vtpass', wrap(async (req, res) => {
    const requestId = req.body?.data?.requestId ?? req.body?.requestId;
    const b = requestId ? (await db.query(`SELECT id FROM bill_payments WHERE request_id = $1`, [requestId])).rows[0] : null;
    if (b) await applyBill(db, b.id, await p.vtpass.requery(requestId));
    res.json({ response: 'success' });
  }));

  return r;
}

type PayrepEvent = { kind: 'inflow'; id: string } | { kind: 'transfer'; id: string; reference: string; status: 'SUCCESSFUL' | 'FAILED'; message: string };
/** Map PayRep's webhook body to our events. Rewrite this one function when PayRep's real format is known. */
function parsePayrep(body: any): PayrepEvent | null {
  const d = body?.data ?? {};
  if (body?.event === 'inflow' && d.id) return { kind: 'inflow', id: String(d.id) };
  if (body?.event === 'transfer' && d.reference) return { kind: 'transfer', id: String(d.id ?? d.reference), reference: d.reference, status: d.status === 'SUCCESSFUL' ? 'SUCCESSFUL' : 'FAILED', message: d.message ?? '' };
  return null;
}

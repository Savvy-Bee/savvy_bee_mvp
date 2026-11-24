// Budgets, subscriptions, notifications, and the activity feed.
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import { wrap } from '../util';
import { loadState } from '../nahl/state';

export function miscRoutes(db: Db) {
  const r = Router();

  /** Everything the app shows, in the app's own State shape (src/model.ts). The app refreshes from this after every action. */
  r.get('/state', wrap(async (req) => ({ state: await loadState(db, req.user.id) })));

  r.get('/budgets', wrap(async (req) => {
    const rows = (await db.query(`SELECT category, amount FROM budgets WHERE user_id = $1`, [req.user.id])).rows;
    return { budgets: Object.fromEntries(rows.map((b: any) => [b.category, Number(b.amount)])) };
  }));
  r.put('/budgets', wrap(async (req) => {
    const b = z.record(z.string(), z.number().int().min(0)).parse(req.body);
    await db.tx(async (q) => {
      await q.query(`DELETE FROM budgets WHERE user_id = $1`, [req.user.id]);
      for (const [cat, amt] of Object.entries(b)) await q.query(`INSERT INTO budgets (user_id, category, amount) VALUES ($1,$2,$3)`, [req.user.id, cat, amt]);
    });
    return { budgets: b };
  }));

  // Subscriptions are detected from recurring debits (detection job is TODO); the app can also add them by hand.
  r.get('/subscriptions', wrap(async (req) => ({ subscriptions: (await db.query(`SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY amount DESC`, [req.user.id])).rows.map((s: any) => ({ id: s.id, name: s.name, amount: Number(s.amount), source: s.source, day: s.day, lastOpenedDays: s.last_opened_days, cancelled: s.cancelled })) })));
  /** We cannot cancel a merchant subscription for the user. This marks it and stops it counting; the app shows how to cancel. */
  r.post('/subscriptions/:id/cancel', wrap(async (req) => { await db.query(`UPDATE subscriptions SET cancelled = TRUE WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.id]); return { ok: true }; }));

  r.get('/notifications', wrap(async (req) => ({ notifications: (await db.query(`SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`, [req.user.id])).rows.map((n: any) => ({ id: n.id, date: n.created_at, title: n.title, body: n.body, tone: n.tone, read: n.read })) })));
  r.post('/notifications/read', wrap(async (req) => { await db.query(`UPDATE notifications SET read = TRUE WHERE user_id = $1`, [req.user.id]); return { ok: true }; }));

  /** Wallet ledger + linked-bank transactions merged, newest first. What the Activity screen shows. */
  r.get('/activity', wrap(async (req) => {
    const rows = (await db.query(`
      SELECT id, created_at AS date, narration, ABS(amount) AS amount, CASE WHEN amount >= 0 THEN 'in' ELSE 'out' END AS direction, category, 'wallet' AS source, internal, status
        FROM ledger_entries WHERE user_id = $1 AND status <> 'released' AND kind <> 'opening'
      UNION ALL
      SELECT id, date, narration, amount, direction, category, account_id AS source, internal, 'posted' AS status
        FROM bank_transactions WHERE user_id = $1
      ORDER BY date DESC LIMIT 200`, [req.user.id])).rows;
    return { activity: rows.map((t: any) => ({ ...t, amount: Number(t.amount) })) };
  }));

  return r;
}

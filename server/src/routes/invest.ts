// Invest. The broker / fund-manager partner is not signed, so orders fill instantly at the quoted price (same as the app mock).
// When the partner is chosen: hold the cash, place the order, post on fill confirmation. Keep the response shape.
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import { hold, insert } from '../ledger';
import { HttpError, id, wrap } from '../util';
import { requirePin } from '../auth';

export function investRoutes(db: Db) {
  const r = Router();
  r.get('/holdings', wrap(async (req) => ({ holdings: (await db.query(`SELECT * FROM holdings WHERE user_id = $1`, [req.user.id])).rows.map((h: any) => ({ ticker: h.ticker, name: h.name, kind: h.kind, units: Number(h.units), cost: Number(h.cost) })) })));

  r.post('/orders', wrap(async (req) => {
    const b = z.object({ side: z.enum(['buy', 'sell']), ticker: z.string(), name: z.string(), kind: z.enum(['fund', 'stock']), price: z.number().positive(), amount: z.number().int().positive().optional(), units: z.number().positive().optional(), pin: z.string() }).parse(req.body);
    requirePin(req.user, b.pin);
    return await db.tx(async (q) => {
      const h = (await q.query(`SELECT * FROM holdings WHERE user_id = $1 AND ticker = $2 FOR UPDATE`, [req.user.id, b.ticker])).rows[0];
      if (b.side === 'buy') {
        if (!b.amount) throw new HttpError(400, 'amount_required', 'Enter an amount');
        const units = Math.round((b.amount / b.price) * 100) / 100;
        const [eid] = await hold(q, req.user, [{ amount: -b.amount, kind: 'invest', category: 'Investing', status: 'held', ref: id('ord'), narration: `Bought ${b.ticker}`, internal: true }], { checkDailyLimit: false });
        await q.query(`UPDATE ledger_entries SET status = 'posted' WHERE id = $1`, [eid]);
        await q.query(`INSERT INTO holdings (user_id, ticker, name, kind, units, cost) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id, ticker) DO UPDATE SET units = holdings.units + $5, cost = holdings.cost + $6`, [req.user.id, b.ticker, b.name, b.kind, units, b.amount]);
        return { filled: { side: 'buy', units, amount: b.amount } };
      }
      if (!h || !b.units || b.units > Number(h.units) + 0.001) throw new HttpError(422, 'insufficient', `You hold ${h ? Number(h.units) : 0} ${b.ticker}`);
      const proceeds = Math.round(b.units * b.price);
      const left = Math.round((Number(h.units) - b.units) * 100) / 100;
      if (left <= 0.001) await q.query(`DELETE FROM holdings WHERE user_id = $1 AND ticker = $2`, [req.user.id, b.ticker]);
      else await q.query(`UPDATE holdings SET units = $3, cost = $4 WHERE user_id = $1 AND ticker = $2`, [req.user.id, b.ticker, left, Math.round(Number(h.cost) * (left / Number(h.units)))]);
      await insert(q, req.user.id, { amount: proceeds, kind: 'invest', category: 'Investing', status: 'posted', ref: id('ord'), narration: `Sold ${b.ticker}`, internal: true });
      return { filled: { side: 'sell', units: b.units, amount: proceeds } };
    });
  }));
  return r;
}

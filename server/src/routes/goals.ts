// Goals (capsules). Ledger pots inside the wallet: moving money in or out is an internal entry, nothing leaves the partner bank.
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import { hold, insert } from '../ledger';
import { HttpError, id, wrap } from '../util';
import { requirePin } from '../auth';

const view = (g: any) => ({ id: g.id, name: g.name, target: Number(g.target), saved: Number(g.saved), color: g.color, monthly: Number(g.monthly), day: g.day, pausedCycles: g.paused_cycles, lockedUntil: g.locked_until, due: g.due });

export function goalRoutes(db: Db) {
  const r = Router();
  const own = async (userId: string, gid: string, q = db as any) => {
    const g = (await q.query(`SELECT * FROM goals WHERE id = $1 AND user_id = $2 FOR UPDATE`, [gid, userId])).rows[0];
    if (!g) throw new HttpError(404, 'not_found', 'Unknown goal');
    return g;
  };

  r.get('/', wrap(async (req) => ({ goals: (await db.query(`SELECT * FROM goals WHERE user_id = $1 ORDER BY created_at`, [req.user.id])).rows.map(view) })));

  const shape = z.object({ name: z.string().min(1).max(60), target: z.number().int().positive(), color: z.string().default('amber'), monthly: z.number().int().min(0).default(0), day: z.number().int().min(1).max(28).default(1), due: z.string().optional(), lockedUntil: z.string().optional() });

  r.post('/', wrap(async (req) => {
    const b = shape.parse(req.body);
    const g = (await db.query(`INSERT INTO goals (id, user_id, name, target, color, monthly, day, due, locked_until) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [id('g'), req.user.id, b.name, b.target, b.color, b.monthly, b.day, b.due ?? null, b.lockedUntil ?? null])).rows[0];
    return { goal: view(g) };
  }));

  r.patch('/:id', wrap(async (req) => {
    const b = shape.partial().extend({ pausedCycles: z.number().int().min(0).max(6).optional() }).parse(req.body);
    await own(req.user.id, req.params.id);
    const g = (await db.query(`UPDATE goals SET name = COALESCE($3,name), target = COALESCE($4,target), monthly = COALESCE($5,monthly), day = COALESCE($6,day), paused_cycles = COALESCE($7,paused_cycles), locked_until = COALESCE($8,locked_until) WHERE id = $1 AND user_id = $2 RETURNING *`,
      [req.params.id, req.user.id, b.name ?? null, b.target ?? null, b.monthly ?? null, b.day ?? null, b.pausedCycles ?? null, b.lockedUntil ?? null])).rows[0];
    return { goal: view(g) };
  }));

  r.post('/:id/deposit', wrap(async (req) => {
    const { amount } = z.object({ amount: z.number().int().positive() }).parse(req.body);
    const g = await db.tx(async (q) => {
      const g = await own(req.user.id, req.params.id, q);
      const [eid] = await hold(q, req.user, [{ amount: -amount, kind: 'pot', category: 'Savings', status: 'held', ref: id('pot'), narration: `To ${g.name}`, internal: true }], { checkDailyLimit: false });
      await q.query(`UPDATE ledger_entries SET status = 'posted' WHERE id = $1`, [eid]);
      return (await q.query(`UPDATE goals SET saved = saved + $2 WHERE id = $1 RETURNING *`, [g.id, amount])).rows[0];
    });
    return { goal: view(g) };
  }));

  r.post('/:id/withdraw', wrap(async (req) => {
    const { amount, pin } = z.object({ amount: z.number().int().positive(), pin: z.string() }).parse(req.body);
    requirePin(req.user, pin);
    const g = await db.tx(async (q) => {
      const g = await own(req.user.id, req.params.id, q);
      if (g.locked_until && new Date(g.locked_until) > new Date()) throw new HttpError(423, 'locked', 'This vault is locked');
      if (amount > Number(g.saved)) throw new HttpError(422, 'insufficient', `${g.name} does not have that much`);
      await insert(q, req.user.id, { amount, kind: 'pot', category: 'Savings', status: 'posted', ref: id('pot'), narration: `From ${g.name}`, internal: true });
      return (await q.query(`UPDATE goals SET saved = saved - $2 WHERE id = $1 RETURNING *`, [g.id, amount])).rows[0];
    });
    return { goal: view(g) };
  }));

  return r;
}

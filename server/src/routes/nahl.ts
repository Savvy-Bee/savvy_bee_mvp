// Nahl: POST /v1/nahl/ask answers from the user's own data. See src/nahl/answer.ts for how answers stay grounded.
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import { id, wrap } from '../util';
import { loadState } from '../nahl/state';
import { answer, type NahlModel } from '../nahl/answer';
import { CHIPS } from '../../../src/nahl';

export function nahlRoutes(db: Db, model: NahlModel | null) {
  const r = Router();

  r.get('/chips', wrap(async () => ({ chips: CHIPS })));

  r.post('/ask', wrap(async (req) => {
    const b = z.object({
      question: z.string().trim().min(1).max(500),
      history: z.array(z.object({ role: z.enum(['user', 'nahl']), text: z.string().max(2000) })).max(20).optional(),
    }).parse(req.body);
    const t0 = Date.now();
    const s = await loadState(db, req.user.id);
    const res = await answer(b.question, s, model, { history: b.history });
    const ms = Date.now() - t0;
    const logId = id('nl');
    await db.query(`INSERT INTO nahl_logs (id, user_id, question, answer, source, fallback_reason, tools, model, ms) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [logId, req.user.id, b.question, JSON.stringify(res.answer), res.source, res.fallbackReason ?? null, JSON.stringify(res.tools), res.model ?? null, ms]);
    return { ...res, id: logId, ms };
  }));

  /** The user's own recent questions and answers (for the chat history and for evaluation). */
  r.get('/history', wrap(async (req) => ({
    history: (await db.query(`SELECT id, question, answer, source, fallback_reason, tools, model, ms, created_at FROM nahl_logs WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`, [req.user.id])).rows,
  })));

  return r;
}

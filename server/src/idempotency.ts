import type { Request } from 'express';
import type { Db } from './db';
import { HttpError } from './util';

/**
 * Money-moving POSTs must send an Idempotency-Key header (a UUID the app generates per attempt).
 * A retry with the same key gets the first response back instead of moving money twice.
 */
export async function once<T>(db: Db, req: Request, fn: () => Promise<T>): Promise<T> {
  const key = req.header('idempotency-key');
  if (!key) throw new HttpError(400, 'idempotency_key_required', 'Missing Idempotency-Key header');
  const ins = await db.query(`INSERT INTO idempotency_keys (user_id, key) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING key`, [req.user.id, key]);
  if (!ins.rows.length) {
    const prev = await db.query<{ response: T | null }>(`SELECT response FROM idempotency_keys WHERE user_id = $1 AND key = $2`, [req.user.id, key]);
    if (prev.rows[0]?.response) return prev.rows[0].response;
    throw new HttpError(409, 'in_progress', 'This request is already being processed');
  }
  try {
    const out = await fn();
    await db.query(`UPDATE idempotency_keys SET response = $3 WHERE user_id = $1 AND key = $2`, [req.user.id, key, JSON.stringify(out)]);
    return out;
  } catch (e) {
    // Let the client retry with the same key after a clean failure (nothing was held).
    await db.query(`DELETE FROM idempotency_keys WHERE user_id = $1 AND key = $2`, [req.user.id, key]);
    throw e;
  }
}

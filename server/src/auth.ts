import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { env } from './config';
import { HttpError, checkSecret } from './util';
import type { Db } from './db';
import type { UserRow } from './ledger';

export const sign = (userId: string) => jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '30d' });

declare global { namespace Express { interface Request { user: UserRow } } }

/** Bearer token -> req.user. Every /v1 route except /v1/auth/* sits behind this. */
export const requireUser = (db: Db) => async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const h = req.header('authorization') ?? '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    let sub: string;
    try { sub = (jwt.verify(token, env.jwtSecret) as { sub: string }).sub; } catch { throw new HttpError(401, 'unauthenticated', 'Sign in again'); }
    const r = await db.query<UserRow>(`SELECT * FROM users WHERE id = $1`, [sub]);
    if (!r.rows.length) throw new HttpError(401, 'unauthenticated', 'Sign in again');
    req.user = r.rows[0];
    next();
  } catch (e) { next(e); }
};

/** Money-moving endpoints need the 4-digit PIN in the body (the app unlocks it with Face ID on device). */
export function requirePin(user: UserRow, pin: unknown) {
  if (!user.pin_hash) throw new HttpError(409, 'no_pin', 'Set a transaction PIN first');
  if (typeof pin !== 'string' || !checkSecret(pin, user.pin_hash)) throw new HttpError(403, 'bad_pin', 'Wrong PIN');
}

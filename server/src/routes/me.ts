import { Router } from 'express';
import { z } from 'zod';
import type { Db, Q } from '../db';
import { tierOf, limits, type UserRow } from '../ledger';
import { TIERS } from '../config';
import { HttpError, hashSecret, wrap } from '../util';

/** The user as the app sees it. Never includes PIN hash or raw BVN/NIN. */
export async function publicUser(q: Q, u: UserRow) {
  const t = tierOf(u);
  return { id: u.id, phone: u.phone, name: u.name, email: u.email, emailConfirmed: u.email_confirmed, dob: u.dob, bvn: u.bvn_masked ?? '', nin: u.nin_masked ?? '', addressStatus: u.address_status, floor: Number(u.floor_kobo), payday: u.payday, hasPin: !!u.pin_hash, tier: t, tierName: TIERS[t].name };
}

export function meRoutes(db: Db) {
  const r = Router();
  r.get('/', wrap(async (req) => ({ user: await publicUser(db, req.user), limits: await limits(db, req.user) })));

  r.patch('/', wrap(async (req) => {
    const b = z.object({ name: z.string().min(2).max(80).optional(), email: z.string().email().optional(), floor: z.number().int().min(0).optional(), payday: z.number().int().min(1).max(31).optional() }).parse(req.body);
    const u = (await db.query(`UPDATE users SET name = COALESCE($2, name), email = COALESCE($3, email), floor_kobo = COALESCE($4, floor_kobo), payday = COALESCE($5, payday) WHERE id = $1 RETURNING *`, [req.user.id, b.name ?? null, b.email ?? null, b.floor ?? null, b.payday ?? null])).rows[0];
    return { user: await publicUser(db, u) };
  }));

  r.put('/pin', wrap(async (req) => {
    const { pin } = z.object({ pin: z.string().regex(/^\d{4}$/) }).parse(req.body);
    if (/^(\d)\1{3}$/.test(pin)) throw new HttpError(422, 'weak_pin', 'Pick a PIN that is not four of the same digit');
    await db.query(`UPDATE users SET pin_hash = $2 WHERE id = $1`, [req.user.id, hashSecret(pin)]);
    return { ok: true };
  }));
  return r;
}

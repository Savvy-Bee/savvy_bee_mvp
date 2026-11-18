// Phone + OTP sign-in. New phone numbers create a user. Returns a JWT the app sends as Bearer.
import { Router } from 'express';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import type { Db } from '../db';
import type { Providers } from '../providers/types';
import { env, OTP_MAX_ATTEMPTS, OTP_TTL_MIN } from '../config';
import { sign } from '../auth';
import { HttpError, checkSecret, hashSecret, id, wrap } from '../util';
import { publicUser } from './me';

const phone = z.string().transform((v) => v.replace(/\D/g, '')).transform((v) => v.startsWith('0') ? '234' + v.slice(1) : v.startsWith('234') ? v : '234' + v).refine((v) => /^234\d{10}$/.test(v), 'Enter a Nigerian mobile number');

export function authRoutes(db: Db, p: Providers) {
  const r = Router();

  r.post('/otp/start', wrap(async (req) => {
    const { phone: ph } = z.object({ phone }).parse(req.body);
    const code = env.providers === 'mock' ? '123456' : String(randomInt(0, 1_000_000)).padStart(6, '0');
    const cid = id('otp');
    await db.query(`INSERT INTO otp_challenges (id, phone, code_hash, expires_at) VALUES ($1,$2,$3, now() + ($4 || ' minutes')::interval)`, [cid, ph, hashSecret(code), String(OTP_TTL_MIN)]);
    await p.sms.sendOtp(ph, code);
    return { challengeId: cid, expiresInSec: OTP_TTL_MIN * 60 };
  }));

  r.post('/otp/verify', wrap(async (req) => {
    const { challengeId, code } = z.object({ challengeId: z.string(), code: z.string().regex(/^\d{6}$/) }).parse(req.body);
    const c = (await db.query(`SELECT * FROM otp_challenges WHERE id = $1`, [challengeId])).rows[0];
    if (!c || c.used_at || new Date(c.expires_at) < new Date()) throw new HttpError(410, 'otp_expired', 'That code has expired. Request a new one.');
    if (c.attempts >= OTP_MAX_ATTEMPTS) throw new HttpError(429, 'otp_locked', 'Too many tries. Request a new code.');
    if (!checkSecret(code, c.code_hash)) {
      await db.query(`UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1`, [challengeId]);
      throw new HttpError(401, 'otp_wrong', 'That code is wrong');
    }
    await db.query(`UPDATE otp_challenges SET used_at = now() WHERE id = $1`, [challengeId]);
    let u = (await db.query(`SELECT * FROM users WHERE phone = $1`, [c.phone])).rows[0];
    const isNew = !u;
    if (!u) u = (await db.query(`INSERT INTO users (id, phone) VALUES ($1, $2) RETURNING *`, [id('usr'), c.phone])).rows[0];
    return { token: sign(u.id), isNew, user: await publicUser(db, u) };
  }));

  return r;
}

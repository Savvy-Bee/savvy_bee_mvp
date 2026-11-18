// KYC via Mono Lookup. The first successful BVN or NIN check opens the wallet (Tier 1).
import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db';
import type { Providers } from '../providers/types';
import { WALLET_BANK_NAME } from '../config';
import { tierOf, insert, notify, type UserRow } from '../ledger';
import { HttpError, decrypt, encrypt, id, mask, titleCase, wrap } from '../util';
import { publicUser } from './me';
import { walletView } from './wallet';

/** Creates the user's permanent NUBAN once they reach Tier 1. Safe to call repeatedly. */
export async function ensureWallet(db: Db, p: Providers, userId: string, ids: { bvn?: string; nin?: string }) {
  const u = (await db.query<UserRow>(`SELECT * FROM users WHERE id = $1`, [userId])).rows[0];
  const has = await db.query(`SELECT 1 FROM wallets WHERE user_id = $1`, [userId]);
  if (has.rows.length || tierOf(u) < 1) return;
  const [firstname = 'Savvy', ...rest] = (u.name || 'Savvy Bee').split(' ');
  const txRef = `sbw_${u.id}`;
  const va = await p.bank.createVirtualAccount({ email: u.email || `${u.phone}@users.mysavvybee.com`, firstname, lastname: rest.join(' ') || 'Bee', phone: '0' + u.phone.slice(3), bvn: ids.bvn, nin: ids.nin, txRef, narration: `Savvy Bee / ${u.name}` });
  await db.tx(async (q) => {
    await q.query(`INSERT INTO wallets (user_id, account_number, bank_name, account_name, tx_ref, order_ref) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`, [u.id, va.accountNumber, va.bankName || WALLET_BANK_NAME, `Savvy Bee / ${u.name || 'You'}`, txRef, va.orderRef]);
    await insert(q, u.id, { amount: 0, kind: 'opening', category: 'Transfers', status: 'posted', ref: va.partnerRef, narration: 'Wallet opened' });
    await notify(q, u.id, 'Your account number is ready', `${va.bankName} · ${va.accountNumber}. Anyone can pay you here.`, 'good');
  });
}

export function kycRoutes(db: Db, p: Providers) {
  const r = Router();
  const d11 = z.string().regex(/^\d{11}$/, 'Must be 11 digits');

  r.post('/bvn/start', wrap(async (req) => {
    const { bvn } = z.object({ bvn: d11 }).parse(req.body);
    const s = await p.lookup.bvnInitiate(bvn);
    const method = s.methods[0];
    if (!method) throw new HttpError(422, 'no_otp_method', 'This BVN has no phone or email on record. Use NIN instead.');
    await p.lookup.bvnVerify(s.sessionId, method.method);
    // Keep the BVN server-side against the session so the confirm step does not resend it.
    await db.query(`INSERT INTO kyc_checks (id, user_id, kind, provider_session, status, raw) VALUES ($1,$2,'bvn',$3,'started',$4)`, [id('kyc'), req.user.id, s.sessionId, JSON.stringify({ bvn_enc: encrypt(bvn) })]);
    return { sessionId: s.sessionId, hint: method.hint };
  }));

  r.post('/bvn/confirm', wrap(async (req) => {
    const { sessionId, otp } = z.object({ sessionId: z.string(), otp: z.string().min(4).max(8) }).parse(req.body);
    const k = (await db.query(`SELECT * FROM kyc_checks WHERE provider_session = $1 AND user_id = $2 AND kind = 'bvn'`, [sessionId, req.user.id])).rows[0];
    if (!k) throw new HttpError(404, 'no_session', 'Start BVN verification again');
    const det = await p.lookup.bvnDetails(sessionId, otp);
    const bvn = decrypt(k.raw.bvn_enc);
    await db.query(`UPDATE kyc_checks SET status = 'verified' WHERE id = $1`, [k.id]);
    await db.query(`UPDATE users SET bvn_masked = $2, bvn_enc = $3, name = CASE WHEN name = '' THEN $4 ELSE name END, dob = CASE WHEN dob = '' THEN $5 ELSE dob END WHERE id = $1`, [req.user.id, mask(bvn), encrypt(bvn), titleCase(`${det.firstName} ${det.lastName}`), det.dob]);
    await ensureWallet(db, p, req.user.id, { bvn });
    const u = (await db.query(`SELECT * FROM users WHERE id = $1`, [req.user.id])).rows[0];
    return { user: await publicUser(db, u), wallet: await walletView(db, u) };
  }));

  r.post('/nin', wrap(async (req) => {
    const { nin } = z.object({ nin: d11 }).parse(req.body);
    const det = await p.lookup.nin(nin);
    await db.query(`INSERT INTO kyc_checks (id, user_id, kind, status) VALUES ($1,$2,'nin','verified')`, [id('kyc'), req.user.id]);
    await db.query(`UPDATE users SET nin_masked = $2, nin_enc = $3, name = CASE WHEN name = '' THEN $4 ELSE name END WHERE id = $1`, [req.user.id, mask(nin), encrypt(nin), titleCase(`${det.firstName} ${det.lastName}`)]);
    await ensureWallet(db, p, req.user.id, { nin });
    const u = (await db.query(`SELECT * FROM users WHERE id = $1`, [req.user.id])).rows[0];
    return { user: await publicUser(db, u), wallet: await walletView(db, u) };
  }));

  /** Tier 3. documentUrl points at an uploaded utility bill (S3 or similar signed URL). */
  r.post('/address', wrap(async (req) => {
    const b = z.object({ address: z.string().min(8), documentUrl: z.string().url() }).parse(req.body);
    const res = await p.lookup.address(b);
    await db.query(`INSERT INTO kyc_checks (id, user_id, kind, status) VALUES ($1,$2,'address',$3)`, [id('kyc'), req.user.id, res.status === 'verified' ? 'verified' : 'in_review']);
    await db.query(`UPDATE users SET address = $2, address_status = $3 WHERE id = $1`, [req.user.id, b.address, res.status === 'verified' ? 'verified' : 'in_review']);
    return { addressStatus: res.status === 'verified' ? 'verified' : 'in_review' };
  }));

  return r;
}

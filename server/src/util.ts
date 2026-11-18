import { randomBytes, scryptSync, timingSafeEqual, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { env } from './config';

export const id = (prefix: string) => `${prefix}_${randomBytes(9).toString('base64url')}`;
export const mask = (v: string) => v.slice(0, 2) + '•••••' + v.slice(-4);
export const now = () => new Date().toISOString();

/** Errors the client can act on. `code` is stable; `message` is human copy the app can show. */
export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public extra?: Record<string, unknown>) { super(message); }
}
export const wrap = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next: NextFunction) => { fn(req, res).then((body) => { if (!res.headersSent) res.json(body ?? { ok: true }); }).catch(next); };

// PIN and OTP hashing (scrypt, salted).
export function hashSecret(v: string) { const salt = randomBytes(16); return salt.toString('hex') + ':' + scryptSync(v, salt, 32).toString('hex'); }
export function checkSecret(v: string, stored: string) {
  const [salt, hash] = stored.split(':');
  const a = scryptSync(v, Buffer.from(salt, 'hex'), 32), b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

// BVN / NIN at rest: AES-256-GCM. With no PII_KEY (local dev) we derive one so tests run; production must set it.
const key = () => env.piiKey ? Buffer.from(env.piiKey, 'base64') : createHash('sha256').update('savvybee-dev-pii').digest();
export function encrypt(plain: string) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
  const out = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), out].map((b) => b.toString('base64')).join('.');
}
export function decrypt(blob: string) {
  const [iv, tag, data] = blob.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = createDecipheriv('aes-256-gcm', key(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}

export const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/** VTpass wants request_id to start with YYYYMMDDHHII in Africa/Lagos time. */
export function vtRequestId(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g('year')}${g('month')}${g('day')}${g('hour')}${g('minute')}${randomBytes(5).toString('hex')}`;
}

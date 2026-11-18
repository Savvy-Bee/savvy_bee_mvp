// End to end against in-memory Postgres and mock providers: the money paths the app depends on.
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { connect, type Db } from '../src/db';
import { createApp } from '../src/app';
import { mockProviders, mockInflows } from '../src/providers/mock';
import { settlePending } from '../src/jobs';

let db: Db; let app: ReturnType<typeof createApp>; let token = '';
const p = mockProviders();
const H = () => ({ authorization: `Bearer ${token}` });
let key = 0; const idem = () => ({ ...H(), 'idempotency-key': `k${++key}` });

beforeAll(async () => { db = await connect(''); app = createApp(db, p); });

const inflow = async (partnerId: number, naira: number, txRef: string) => {
  mockInflows.set(String(partnerId), { status: 'successful', amount: naira * 100, txRef, partnerRef: `PRP-${partnerId}`, currency: 'NGN' });
  return request(app).post('/webhooks/payrep').send({ event: 'inflow', data: { id: partnerId, accountNumber: '7800000000', amount: naira, senderName: 'TUNDE BAKARE', senderBank: 'Access Bank' } });
};

describe('Savvy Bee API', () => {
  let txRef = '';

  it('signs up with phone + OTP', async () => {
    const s = await request(app).post('/v1/auth/otp/start').send({ phone: '08031234567' });
    expect(s.status).toBe(200);
    const bad = await request(app).post('/v1/auth/otp/verify').send({ challengeId: s.body.challengeId, code: '000000' });
    expect(bad.body.error.code).toBe('otp_wrong');
    const v = await request(app).post('/v1/auth/otp/verify').send({ challengeId: s.body.challengeId, code: '123456' });
    expect(v.body.isNew).toBe(true);
    expect(v.body.user.phone).toBe('2348031234567');
    token = v.body.token;
    expect((await request(app).put('/v1/me/pin').set(H()).send({ pin: '4826' })).status).toBe(200);
  });

  it('has no wallet before KYC', async () => {
    const r = await request(app).get('/v1/wallet').set(H());
    expect(r.body.wallet).toBeNull();
  });

  it('opens the wallet on BVN verification (Tier 1)', async () => {
    const s = await request(app).post('/v1/kyc/bvn/start').set(H()).send({ bvn: '22123456789' });
    expect(s.body.hint).toMatch(/OTP/);
    const c = await request(app).post('/v1/kyc/bvn/confirm').set(H()).send({ sessionId: s.body.sessionId, otp: '123456' });
    expect(c.status).toBe(200);
    expect(c.body.user.tier).toBe(1);
    expect(c.body.user.bvn).toBe('22•••••6789');
    expect(c.body.user.name).toBe('Ope Ogundipe');
    expect(c.body.wallet.accountNumber).toMatch(/^\d{10}$/);
    const u = (await db.query(`SELECT id FROM users`)).rows[0];
    txRef = `sbw_${u.id}`;
  });

  it('credits an inflow once, even when the webhook repeats', async () => {
    expect((await inflow(1001, 100_000, txRef)).body.result).toBe('credited');
    expect((await inflow(1001, 100_000, txRef)).body.result).toBe('duplicate');
    const w = await request(app).get('/v1/wallet').set(H());
    expect(w.body.wallet.balance).toBe(100_000_00);
  });

  it('refuses an inflow past the Tier 1 cap', async () => {
    expect((await inflow(1002, 250_000, txRef)).body.result).toBe('balance_cap_return_to_sender');
    expect((await request(app).get('/v1/wallet').set(H())).body.wallet.balance).toBe(100_000_00);
  });

  it('sends money: hold, then post with fee', async () => {
    const name = await request(app).post('/v1/transfers/resolve').set(H()).send({ accountNumber: '0691234567', bankCode: '044' });
    expect(name.body.accountName).toBe('TUNDE BAKARE');
    const t = await request(app).post('/v1/transfers').set(idem()).send({ bankCode: '044', bankName: 'Access Bank', accountNumber: '0691234567', accountName: 'TUNDE BAKARE', amount: 10_000_00, narration: 'Rent share', pin: '4826' });
    expect(t.body.transfer.status).toBe('successful');
    expect(t.body.transfer.fee).toBe(25_00);
    expect((await request(app).get('/v1/wallet').set(H())).body.wallet.balance).toBe(100_000_00 - 10_000_00 - 25_00);
  });

  it('releases the hold when a transfer fails', async () => {
    const before = (await request(app).get('/v1/wallet').set(H())).body.wallet.balance;
    const t = await request(app).post('/v1/transfers').set(idem()).send({ bankCode: '044', bankName: 'Access Bank', accountNumber: '0691234567', accountName: 'TUNDE BAKARE', amount: 5_000_00, narration: 'FAIL please', pin: '4826' });
    expect(t.body.transfer.status).toBe('failed');
    expect((await request(app).get('/v1/wallet').set(H())).body.wallet.balance).toBe(before);
  });

  it('enforces PIN, balance, Tier 1 daily limit and idempotency', async () => {
    const base = { bankCode: '044', bankName: 'Access Bank', accountNumber: '0691234567', accountName: 'TUNDE BAKARE', narration: '' };
    expect((await request(app).post('/v1/transfers').set(idem()).send({ ...base, amount: 1_000_00, pin: '1111' })).body.error.code).toBe('bad_pin');
    expect((await request(app).post('/v1/transfers').set(idem()).send({ ...base, amount: 500_000_00, pin: '4826' })).body.error.code).toBe('insufficient');
    expect((await request(app).post('/v1/transfers').set(idem()).send({ ...base, amount: 45_000_00, pin: '4826' })).body.error.code).toBe('limit');
    const h = { ...H(), 'idempotency-key': 'same-key' };
    const a = await request(app).post('/v1/transfers').set(h).send({ ...base, amount: 1_000_00, pin: '4826' });
    const b = await request(app).post('/v1/transfers').set(h).send({ ...base, amount: 1_000_00, pin: '4826' });
    expect(b.body.transfer.ref).toBe(a.body.transfer.ref);
    expect((await db.query(`SELECT count(*)::int AS n FROM transfers WHERE status = 'successful'`)).rows[0].n).toBe(2);
  });

  it('pays electricity and returns a token', async () => {
    const r = await request(app).post('/v1/bills').set(idem()).send({ category: 'electricity', biller: 'Ikeja Electric', serviceID: 'ikeja-electric', billersCode: '45012345678', variationCode: 'prepaid', amount: 5_000_00, phone: '08031234567', pin: '4826' });
    expect(r.body.bill.status).toBe('delivered');
    expect(r.body.bill.token).toBeTruthy();
  });

  it('keeps a pending bill held and settles it by requery', async () => {
    const before = (await request(app).get('/v1/wallet').set(H())).body.wallet;
    const r = await request(app).post('/v1/bills').set(idem()).send({ category: 'cable', biller: 'DSTV', serviceID: 'dstv', billersCode: '7021230000', variationCode: 'dstv-premium', amount: 2_000_00, phone: '08031234567', pin: '4826' });
    expect(r.body.bill.status).toBe('pending');
    const mid = (await request(app).get('/v1/wallet').set(H())).body.wallet;
    expect(mid.held).toBe(2_000_00);
    expect(mid.balance).toBe(before.balance - 2_000_00);
    await request(app).post(`/v1/bills/${r.body.bill.id}/requery`).set(H());
    const done = await request(app).post(`/v1/bills/${r.body.bill.id}/requery`).set(H());
    expect(done.body.bill.status).toBe('delivered');
    expect((await request(app).get('/v1/wallet').set(H())).body.wallet.held).toBe(0);
  });

  it('moves money into and out of a goal without changing the wallet total', async () => {
    const g = await request(app).post('/v1/goals').set(H()).send({ name: 'Rent', target: 200_000_00 });
    const bal = (await request(app).get('/v1/wallet').set(H())).body.wallet.balance;
    const d = await request(app).post(`/v1/goals/${g.body.goal.id}/deposit`).set(H()).send({ amount: 20_000_00 });
    expect(d.body.goal.saved).toBe(20_000_00);
    expect((await request(app).get('/v1/wallet').set(H())).body.wallet.balance).toBe(bal - 20_000_00);
    const w = await request(app).post(`/v1/goals/${g.body.goal.id}/withdraw`).set(H()).send({ amount: 5_000_00, pin: '4826' });
    expect(w.body.goal.saved).toBe(15_000_00);
  });

  it('links a bank, categorises its transactions, and shows them in activity', async () => {
    const s = await request(app).post('/v1/banks/link/start').set(H());
    expect(s.body.url).toMatch(/mono/);
    const c = await request(app).post('/v1/banks/link/complete').set(H()).send({ code: 'code_058' });
    expect(c.body.account.name).toBe('GTBank');
    const tx = await request(app).get(`/v1/banks/${c.body.account.id}/transactions`).set(H());
    expect(tx.body.transactions.find((t: any) => /CHOWDECK/.test(t.narration)).category).toBe('Food delivery');
    const act = await request(app).get('/v1/activity').set(H());
    expect(act.body.activity.some((a: any) => a.source === 'wallet')).toBe(true);
    expect(act.body.activity.some((a: any) => a.source === c.body.account.id)).toBe(true);
  });

  it('buys and sells a fund', async () => {
    const b = await request(app).post('/v1/invest/orders').set(H()).send({ side: 'buy', ticker: 'FGNBOND', name: 'FGN Bond Fund', kind: 'fund', price: 100_00, amount: 10_000_00, pin: '4826' });
    expect(b.body.filled.units).toBe(100);
    const s = await request(app).post('/v1/invest/orders').set(H()).send({ side: 'sell', ticker: 'FGNBOND', name: 'FGN Bond Fund', kind: 'fund', price: 100_00, units: 40, pin: '4826' });
    expect(s.body.filled.amount).toBe(4_000_00);
    expect((await request(app).get('/v1/invest/holdings').set(H())).body.holdings[0].units).toBe(60);
  });

  it('still accepts the Flutterwave fallback webhook', async () => {
    mockInflows.set('2001', { status: 'successful', amount: 1_000_00, txRef, partnerRef: 'FLW-2001', currency: 'NGN' });
    const r = await request(app).post('/webhooks/flutterwave').send({ event: 'charge.completed', data: { id: 2001, meta: { originatorname: 'ADA EZE' } } });
    expect(r.body.result).toBe('credited');
  });

  it('settles a transfer from a PayRep transfer event', async () => {
    const t = (await db.query(`SELECT ref FROM transfers ORDER BY created_at LIMIT 1`)).rows[0];
    const r = await request(app).post('/webhooks/payrep').send({ event: 'transfer', data: { id: 'x1', reference: t.ref, status: 'SUCCESSFUL' } });
    expect(r.body.ok).toBe(true);
  });

  it('writes notifications and the settle job runs clean', async () => {
    const n = await request(app).get('/v1/notifications').set(H());
    expect(n.body.notifications.map((x: any) => x.title)).toContain('Money in');
    expect(await settlePending(db, p)).toEqual({ bills: 0, transfers: 0 });
  });

  it('rejects requests without a token', async () => {
    expect((await request(app).get('/v1/me')).status).toBe(401);
  });
});

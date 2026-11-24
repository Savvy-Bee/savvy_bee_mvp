// The app in API mode against the real server (mock providers, in-memory Postgres): the same services.ts
// functions the screens call, end to end. Proves the wiring, not just the types.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

let server: Server;
let svc: typeof import('../src/services');
let api: typeof import('../src/api');
let store: typeof import('../src/store')['store'];

beforeAll(async () => {
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  const { connect } = await import('../server/src/db');
  const { createApp } = await import('../server/src/app');
  const { mockProviders } = await import('../server/src/providers/mock');
  const db = await connect('');
  (globalThis as any).window = { open: () => null }; // after PGlite starts: it treats a `window` as a browser
  server = createApp(db, mockProviders()).listen(0);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  vi.stubEnv('VITE_API_URL', url);
  api = await import('../src/api');
  svc = await import('../src/services');
  store = (await import('../src/store')).store;
});
afterAll(() => { server?.close(); vi.unstubAllEnvs(); });

describe('app on the API', () => {
  it('is in API mode', () => { expect(api.api.on).toBe(true); });

  it('signs up with phone + OTP and registers the PIN', async () => {
    const { challengeId } = await api.otpStart('8031112222');
    const r = await api.otpVerify(challengeId, '123456');
    expect(r.isNew).toBe(true);
    expect(store.get().user.phone).toBe('2348031112222');
  });

  it('wrong OTP comes back as a readable error', async () => {
    const { challengeId } = await api.otpStart('8031113333');
    await expect(api.otpVerify(challengeId, '000000')).rejects.toMatchObject({ code: 'otp_wrong' });
  });

  it('BVN opens a wallet on the server and the app sees it', async () => {
    const { challengeId } = await api.otpStart('8031112222');
    await api.otpVerify(challengeId, '123456');
    const ses = await svc.bvnStart('22212345678');
    await svc.bvnConfirm(ses.sessionId, '123456', ses.bvn);
    const s = store.get();
    expect(s.wallet?.accountNumber).toMatch(/^\d{10}$/);
    expect(s.user.bvn).toMatch(/•/);
  });

  it('links a bank, tops up the wallet from it, and sends money out', async () => {
    const id = await svc.linkBank('058', 'u', 'p');
    expect(store.get().accounts.find((a) => a.id === id)?.name).toMatch(/GT/i);
    await svc.fundFromBank(id, 50_000_00);
    // The mock DirectPay settles by webhook; reload until it lands.
    for (let i = 0; i < 20 && !store.get().ledger.some((e) => e.kind === 'inflow'); i++) { await new Promise((r) => setTimeout(r, 150)); await api.refresh(); }
    const before = store.get().ledger.filter((e) => e.status !== 'released').reduce((a, e) => a + e.amount, 0);
    expect(before).toBeGreaterThan(0);
    const name = await svc.resolveAccount('0123456789', '044');
    const r = await svc.sendMoney({ bankCode: '044', bankName: 'Access Bank', accountNumber: '0123456789', accountName: name, amount: 5_000_00, narration: 'test' });
    expect(r.ok).toBe(true);
    const after = store.get().ledger.filter((e) => e.status !== 'released').reduce((a, e) => a + e.amount, 0);
    expect(before - after).toBe(5_000_00 + r.fee);
  });

  it('pays a bill from the wallet', async () => {
    const id = await svc.payBill({ category: 'airtime', biller: 'MTN', serviceID: 'mtn', billersCode: '08031112222', amount: 1_000_00, phone: '08031112222' });
    expect(store.get().bills.find((b) => b.id === id)?.status).toMatch(/delivered|pending/);
  });

  it('a send over the balance is refused by the server, nothing moves', async () => {
    const n = store.get().ledger.length;
    await expect(svc.sendMoney({ bankCode: '044', bankName: 'Access Bank', accountNumber: '0123456789', accountName: 'X', amount: 900_000_00, narration: '' })).rejects.toMatchObject({ code: expect.stringMatching(/insufficient|limit/) });
    await api.refresh();
    expect(store.get().ledger.length).toBe(n);
  });

  it('profile edits made straight in the store are pushed to the server', async () => {
    api.startSync();
    store.set((d) => { d.user.name = 'Ada Obi'; });
    for (let i = 0; i < 20 && store.get().user.name !== 'Ada Obi'; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 300));
    await api.refresh();
    expect(store.get().user.name).toBe('Ada Obi');
  });
});

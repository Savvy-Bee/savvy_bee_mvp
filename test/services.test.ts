import { describe, it, expect, beforeEach } from 'vitest';
import { store } from '../src/store';
import { demo } from '../src/seed';
import { payBill, requeryBill, simulateInflow, sendMoney, bvnStart, bvnConfirm } from '../src/services';
import { walletBalance, tierOf } from '../src/engine';

describe('money flows against the mock rails', () => {
  beforeEach(() => store.replace(demo()));

  it('bill: hold, then settle on delivery with a token', async () => {
    const before = walletBalance(store.get().ledger);
    const id = await payBill({ category: 'electricity', biller: 'Ikeja Electric (IKEDC)', serviceID: 'ikeja-electric', billersCode: '1111111111111', amount: 5_000_00, phone: '08030000000' });
    const b = store.get().bills.find((x) => x.id === id)!;
    expect(b.status).toBe('delivered');
    expect(b.token).toMatch(/\d{4}-/);
    expect(walletBalance(store.get().ledger)).toBe(before - 5_000_00);
  }, 15000);

  it('bill: pending keeps the money held until requery settles it', async () => {
    const id = await payBill({ category: 'electricity', biller: 'Ikeja Electric (IKEDC)', serviceID: 'ikeja-electric', billersCode: '201000000000', amount: 2_000_00, phone: '08030000000' });
    let b = store.get().bills.find((x) => x.id === id)!;
    expect(b.status).toBe('pending');
    expect(store.get().ledger.find((e) => e.id === b.entryId)!.status).toBe('held');
    await requeryBill(id);
    b = store.get().bills.find((x) => x.id === id)!;
    expect(b.status).toBe('delivered');
    expect(store.get().ledger.find((e) => e.id === b.entryId)!.status).toBe('posted');
  }, 15000);

  it('inflow: idempotent and respects the tier balance cap', () => {
    const s = store.get();
    const before = walletBalance(s.ledger);
    expect(simulateInflow(10_000).ok).toBe(true);
    expect(walletBalance(store.get().ledger)).toBe(before + 10_000_00);
    // Drop to Tier 1 (cap ₦300k): the wallet already holds more, so any inflow is returned.
    store.set((d) => { d.user.nin = ''; d.user.addressStatus = 'none'; });
    expect(tierOf(store.get().user)).toBe(1);
    expect(simulateInflow(1_000).reason).toBe('balance_cap');
  });

  it('transfer: blocked over the tier daily limit', async () => {
    store.set((d) => { d.user.nin = ''; d.user.addressStatus = 'none'; });
    await expect(sendMoney({ bankCode: '044', bankName: 'Access Bank', accountNumber: '0691234567', accountName: 'X', amount: 60_000_00, narration: '' })).rejects.toThrow(/Tier 1/);
  });

  it('kyc: BVN verification opens the wallet with a NUBAN', async () => {
    store.set((d) => { d.wallet = null; d.ledger = []; d.user.bvn = ''; d.user.nin = ''; d.user.addressStatus = 'none'; });
    const ses = await bvnStart('12345678901');
    await bvnConfirm(ses.sessionId, '123456', ses.bvn);
    const s = store.get();
    expect(tierOf(s.user)).toBe(1);
    expect(s.wallet?.accountNumber).toMatch(/^\d{10}$/);
  }, 15000);
});

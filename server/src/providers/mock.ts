// Deterministic mocks so the API runs end to end with no keys. Behaviour mirrors ../../src/rails/mock.ts in the app.
// Magic values for testing failure paths:
//   transfer narration containing "FAIL" -> FAILED;  bill billersCode ending 0000 -> pending, delivers on requery;
//   bank password "wrong" is handled by the hosted widget, not here.
import { randomBytes } from 'node:crypto';
import { ProviderError, type Providers, type MonoTxn } from './types';

const rid = (p: string) => `${p}_${randomBytes(6).toString('hex')}`;
const BANKS: Record<string, { name: string; acct: string; bal: number }> = {
  '058': { name: 'GTBank', acct: '0123456789', bal: 184_500_00 },
  '50211': { name: 'Kuda', acct: '2034567891', bal: 96_300_00 },
  '999992': { name: 'OPay', acct: '8031234567', bal: 52_400_00 },
  '044': { name: 'Access Bank', acct: '0691234567', bal: 120_000_00 },
};
const codes = new Map<string, string>(); // widget code -> bank code
const pendingBills = new Map<string, number>(); // requestId -> requeries left

export function mockProviders(): Providers {
  return {
    sms: { async sendOtp() { /* mock: the code is always 123456 */ } },
    mono: {
      async initiate(p) { return { url: `https://link.mono.co/mock_${p.ref}` }; },
      async exchange(code) {
        // Mock codes look like "code_<bankCode>" so tests can pick the bank.
        const bank = code.startsWith('code_') ? code.slice(5) : codes.get(code) ?? '058';
        if (!BANKS[bank]) throw new ProviderError('invalid_code', 'Link code expired');
        return { accountId: `acc_${bank}_${randomBytes(4).toString('hex')}` };
      },
      async account(accountId) {
        const b = BANKS[accountId.split('_')[1]];
        return { bankCode: accountId.split('_')[1], bankName: b.name, type: 'SAVINGS', accountNumber: b.acct, balance: b.bal };
      },
      async transactions(accountId) {
        const day = (n: number) => new Date(Date.now() - n * 86400_000).toISOString();
        const t: MonoTxn[] = [
          { id: rid('mt'), narration: 'SALARY NOV ACME LTD', amount: 450_000_00, type: 'credit', date: day(12) },
          { id: rid('mt'), narration: 'POS CHOWDECK LEKKI', amount: 8_400_00, type: 'debit', date: day(2) },
          { id: rid('mt'), narration: 'UBER TRIP', amount: 4_200_00, type: 'debit', date: day(1) },
          { id: rid('mt'), narration: 'NETFLIX.COM', amount: 4_800_00, type: 'debit', date: day(6) },
        ];
        return accountId ? t : [];
      },
      async unlink() {},
      async directDebit() { return { status: 'successful' }; },
    },
    lookup: {
      async bvnInitiate(bvn) {
        if (!/^\d{11}$/.test(bvn)) throw new ProviderError('invalid_bvn', 'BVN must be 11 digits');
        return { sessionId: rid('bvn'), methods: [{ method: 'phone', hint: 'An OTP was sent to 0803•••••67' }] };
      },
      async bvnVerify() {},
      async bvnDetails(_s, otp) {
        if (otp !== '123456') throw new ProviderError('invalid_otp', 'That code is wrong');
        return { firstName: 'OPE', lastName: 'OGUNDIPE', dob: '1996-04-12', phone: '08031234567' };
      },
      async nin(nin) {
        if (!/^\d{11}$/.test(nin)) throw new ProviderError('invalid_nin', 'NIN must be 11 digits');
        return { firstName: 'OPE', lastName: 'OGUNDIPE', dob: '1996-04-12' };
      },
      async address() { return { status: 'in_review' }; },
    },
    bank: {
      async createVirtualAccount() {
        return { accountNumber: '78' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'), bankName: 'PayRep MFB', orderRef: rid('URF'), partnerRef: rid('FLW') };
      },
      async banks() { return Object.entries(BANKS).map(([code, b]) => ({ code, name: b.name })); },
      async resolve(acct, bank) {
        if (!/^\d{10}$/.test(acct)) throw new ProviderError('invalid_account', 'Account numbers are 10 digits');
        if (!BANKS[bank]) throw new ProviderError('unknown_bank', 'Unknown bank');
        return 'TUNDE BAKARE';
      },
      async transfer(p) {
        const failed = /FAIL/i.test(p.narration);
        return { id: rid('tr'), status: failed ? 'FAILED' : 'SUCCESSFUL', message: failed ? 'DISBURSE FAILED: Insufficient funds in customer wallet' : 'Transaction was successful' };
      },
      async getTransfer() { return { status: 'SUCCESSFUL', message: 'Transaction was successful' }; },
      async verifyTransaction(id) {
        // Mock trusts the body the test sent; live re-fetches from the partner.
        const v = mockInflows.get(id);
        if (!v) throw new ProviderError('not_found', 'Unknown transaction');
        return v;
      },
    },
    vtpass: {
      async verify(p) {
        if (p.billersCode.length < 6) throw new ProviderError('invalid_customer', 'That number did not match a customer');
        return { customerName: 'OPE OGUNDIPE', address: '12 Admiralty Way, Lekki' };
      },
      async pay(p) {
        if (p.billersCode.endsWith('0000')) { pendingBills.set(p.requestId, 1); return { status: 'pending' }; }
        if (p.serviceID.endsWith('-electric')) return { status: 'delivered', token: '4521-8890-1123-7765-0042', units: Math.round(p.amount / 100 / 225 * 10) / 10 };
        return { status: 'delivered' };
      },
      async requery(requestId) {
        const left = pendingBills.get(requestId);
        if (left === undefined) return { status: 'delivered' };
        if (left > 0) { pendingBills.set(requestId, left - 1); return { status: 'pending' }; }
        pendingBills.delete(requestId);
        return { status: 'delivered' };
      },
    },
  };
}

/** Test hook: register an inflow so verifyTransaction can find it, as Flutterwave would. */
export const mockInflows = new Map<string, { status: string; amount: number; txRef: string; partnerRef: string; currency: string }>();

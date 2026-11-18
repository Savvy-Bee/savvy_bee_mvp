// Live provider clients. Written against each provider's public docs (Nov 2026).
// NOT YET RUN AGAINST SANDBOX: verify every path and field with test keys before switching PROVIDERS=live.
// Wallet partner: PayRep (planned, not wired: see payrepBank below) or Flutterwave (fallback).
// Mono amounts are kobo. Flutterwave and VTpass amounts are naira: convert at this boundary.
import { env } from '../config';
import { ProviderError, type Providers } from './types';

async function call(base: string, path: string, init: RequestInit & { headers: Record<string, string> }) {
  const r = await fetch(base + path, { ...init, headers: { 'content-type': 'application/json', accept: 'application/json', ...init.headers }, signal: AbortSignal.timeout(30_000) });
  const body: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new ProviderError(body?.code ?? `http_${r.status}`, body?.message ?? `Provider returned ${r.status}`);
  return body;
}

const MONO = 'https://api.withmono.com';
const mono = (path: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}) =>
  call(MONO, path, { method, body: body ? JSON.stringify(body) : undefined, headers: { 'mono-sec-key': env.mono.secret, ...extra } });

const FLW = 'https://api.flutterwave.com/v3';
const flw = (path: string, method = 'GET', body?: unknown) =>
  call(FLW, path, { method, body: body ? JSON.stringify(body) : undefined, headers: { authorization: `Bearer ${env.flw.secret}` } });

const vt = (path: string, method = 'POST', body?: unknown) =>
  call(env.vtpass.base, path, { method, body: body ? JSON.stringify(body) : undefined, headers: method === 'GET' ? { 'api-key': env.vtpass.apiKey, 'public-key': env.vtpass.publicKey } : { 'api-key': env.vtpass.apiKey, 'secret-key': env.vtpass.secretKey } });

const vtStatus = (s: string): 'delivered' | 'pending' | 'failed' | 'reversed' =>
  s === 'delivered' ? 'delivered' : s === 'failed' ? 'failed' : s === 'reversed' ? 'reversed' : 'pending';

export function liveProviders(): Providers {
  return {
    sms: {
      async sendOtp(phone, code) {
        await call('https://api.ng.termii.com/api', '/sms/send', { method: 'POST', headers: {}, body: JSON.stringify({ api_key: env.termii, to: phone, from: 'SavvyBee', sms: `Your Savvy Bee code is ${code}. It expires in 10 minutes.`, type: 'plain', channel: 'dnd' }) });
      },
    },
    mono: {
      async initiate(p) {
        const r = await mono(p.scope === 'reauth' ? `/v2/accounts/${p.accountId}/reauthorise` : '/v2/accounts/initiate', 'POST', { customer: { name: p.name, email: p.email }, meta: { ref: p.ref }, scope: p.scope, redirect_url: process.env.MONO_REDIRECT_URL });
        return { url: r.data.mono_url };
      },
      async exchange(code) { const r = await mono('/v2/accounts/auth', 'POST', { code }); return { accountId: r.data.id }; },
      async account(id) {
        const a = (await mono(`/v2/accounts/${id}`)).data.account;
        return { bankCode: a.institution.bank_code, bankName: a.institution.name, type: a.type, accountNumber: a.account_number, balance: a.balance };
      },
      async transactions(id) {
        const r = await mono(`/v2/accounts/${id}/transactions?paginate=false`, 'GET', undefined, { 'x-realtime': 'true' });
        return r.data.map((t: any) => ({ id: t.id, narration: t.narration, amount: t.amount, type: t.type, date: t.date }));
      },
      async unlink(id) { await mono(`/v2/accounts/${id}/unlink`, 'POST'); },
      async directDebit(p) {
        const r = await mono('/v2/payments/initiate', 'POST', { amount: p.amount, type: 'onetime-debit', method: 'account', account: p.accountId, description: 'Savvy Bee wallet top up', reference: p.reference, customer: { name: p.name, email: p.email }, redirect_url: process.env.MONO_REDIRECT_URL });
        return { status: 'pending', url: r.data.mono_url };
      },
    },
    lookup: {
      async bvnInitiate(bvn) { const r = await mono('/v2/lookup/bvn/initiate', 'POST', { bvn, scope: 'identity' }); return { sessionId: r.data.session_id, methods: r.data.methods }; },
      async bvnVerify(sessionId, method) { await mono('/v2/lookup/bvn/verify', 'POST', { method }, { 'x-session-id': sessionId }); },
      async bvnDetails(sessionId, otp) {
        const d = (await mono('/v2/lookup/bvn/details', 'POST', { otp }, { 'x-session-id': sessionId })).data;
        return { firstName: d.first_name, lastName: d.last_name, dob: d.dob, phone: d.phone_number };
      },
      async nin(nin) { const d = (await mono('/v3/lookup/nin', 'POST', { nin })).data; return { firstName: d.firstname, lastName: d.surname, dob: d.birthdate }; },
      async address(p) { await mono('/v2/lookup/address', 'POST', { address: p.address, meter_number: undefined, document: p.documentUrl }); return { status: 'in_review' }; },
    },
    bank: env.walletPartner === 'flutterwave' ? flutterwaveBank : payrepBank,
    vtpass: {
      async verify(p) {
        const r = await vt('/merchant-verify', 'POST', { billersCode: p.billersCode, serviceID: p.serviceID, type: p.type });
        if (r.content?.error || r.content?.WrongBillersCode) throw new ProviderError('invalid_customer', r.content.error ?? 'Customer not found');
        return { customerName: r.content.Customer_Name, address: r.content.Address };
      },
      async pay(p) {
        const r = await vt('/pay', 'POST', { request_id: p.requestId, serviceID: p.serviceID, billersCode: p.billersCode, variation_code: p.variationCode, amount: p.amount / 100, phone: p.phone });
        return { status: vtStatus(r.content?.transactions?.status), token: r.mainToken ?? r.purchased_code, units: r.mainTokenUnits };
      },
      async requery(requestId) {
        const r = await vt('/requery', 'POST', { request_id: requestId });
        return { status: vtStatus(r.content?.transactions?.status), token: r.mainToken ?? r.purchased_code, units: r.mainTokenUnits };
      },
    },
  };
}

/** Fallback wallet partner: Flutterwave static virtual accounts. */
const flutterwaveBank: Providers['bank'] = {
      async createVirtualAccount(p) {
        const r = await flw('/virtual-account-numbers', 'POST', { email: p.email, firstname: p.firstname, lastname: p.lastname, phonenumber: p.phone, bvn: p.bvn, nin: p.nin, is_permanent: true, tx_ref: p.txRef, narration: p.narration });
        return { accountNumber: r.data.account_number, bankName: r.data.bank_name, orderRef: r.data.order_ref, partnerRef: r.data.flw_ref };
      },
      async banks() { return (await flw('/banks/NG')).data.map((b: any) => ({ code: b.code, name: b.name })); },
      async resolve(account_number, account_bank) { return (await flw('/accounts/resolve', 'POST', { account_number, account_bank })).data.account_name; },
      async transfer(p) {
        const r = await flw('/transfers', 'POST', { account_bank: p.bankCode, account_number: p.accountNumber, amount: p.amount / 100, narration: p.narration, currency: 'NGN', reference: p.reference, debit_currency: 'NGN' });
        return { id: String(r.data.id), status: r.data.status, message: r.data.complete_message ?? '' };
      },
      async getTransfer(id) { const r = await flw(`/transfers/${id}`); return { status: r.data.status, message: r.data.complete_message ?? '' }; },
      async verifyTransaction(id) {
        const d = (await flw(`/transactions/${id}/verify`)).data;
        return { status: d.status, amount: Math.round(d.amount * 100), txRef: d.tx_ref, partnerRef: d.flw_ref, currency: d.currency };
      },
    };

/**
 * PayRep: the planned wallet partner (docs/MONEY_MODEL.md). PayRep's API is not public, so nothing here is wired yet.
 * When PayRep sends API docs and sandbox keys, implement each method against them. Rules that do not change:
 *  - amounts cross this interface in KOBO; convert if PayRep wants naira
 *  - createVirtualAccount opens ONE account per user, in the user's KYC name, keyed by our txRef (sbw_<userId>)
 *  - transfer must accept OUR reference so a retry cannot pay twice; status must come back as NEW/PENDING/SUCCESSFUL/FAILED
 *  - verifyTransaction re-fetches an inflow by PayRep's id before we credit it (never trust the webhook body alone)
 * Questions to put to PayRep are listed in docs/BACKEND.md section 9.
 */
const notWired = (what: string) => { throw new ProviderError('payrep_not_wired', `PayRep ${what} is not wired yet. Set WALLET_PARTNER=flutterwave or PROVIDERS=mock.`); };
const payrepBank: Providers['bank'] = {
  async createVirtualAccount() { return notWired('account opening'); },
  async banks() { return notWired('bank list'); },
  async resolve() { return notWired('name enquiry'); },
  async transfer() { return notWired('transfers'); },
  async getTransfer() { return notWired('transfer status'); },
  async verifyTransaction() { return notWired('inflow verification'); },
};

// MOCK PROVIDERS. Each function returns exactly what the real API returns (see types.ts),
// so swapping in the live client is a change to live.ts only. Latency and failures are simulated.
// Chaos mode (Screens menu) makes roughly a third of calls fail or hang the way the real rails do.

import type {
  MonoInitiateRes, MonoAuthRes, MonoAccountRes, MonoTxnsRes, BvnInitiateRes, BvnDetailsRes, NinLookupRes,
  FlwCreateVaReq, FlwCreateVaRes, FlwInflowWebhook, FlwResolveRes, FlwTransferRes, VtVerifyRes, VtPayRes,
} from './types';
import { BANKS, bankByCode, monthSpend } from './synth';

export const chaos = { on: false };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const roll = () => chaos.on && Math.random() < 0.35;
export class RailError extends Error { constructor(public code: string, msg: string) { super(msg); } }

let seq = 1000;
const id = (p: string) => `${p}_${(++seq).toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// ---------------- Mono Connect v2 ----------------
const linked = new Map<string, { bank: string; holder: string }>();

export const mono = {
  /** POST /v2/accounts/initiate */
  async initiate(customer: { name: string; email: string }, ref: string): Promise<MonoInitiateRes> {
    await sleep(300);
    return { status: 'successful', data: { mono_url: `https://link.mono.co/${id('ML')}`, customer: id('cus'), meta: { ref }, scope: 'auth' } };
  },
  /** The hosted widget. Returns the one-time `code` the widget hands back on success. */
  async widgetLogin(bankCode: string, username: string, password: string): Promise<{ code: string }> {
    await sleep(1400);
    if (!username || !password) throw new RailError('invalid_credentials', 'Enter your internet banking details');
    if (password === 'wrong' || roll()) throw new RailError('institution_timeout', `${bankByCode(bankCode)?.name ?? 'The bank'} took too long to respond. Try again.`);
    const code = id('code');
    linked.set(code, { bank: bankCode, holder: username });
    return { code };
  },
  /** POST /v2/accounts/auth */
  async auth(code: string): Promise<MonoAuthRes> {
    await sleep(400);
    const l = linked.get(code);
    if (!l) throw new RailError('invalid_code', 'Link code expired');
    const accountId = `acc_${l.bank}_${Math.random().toString(36).slice(2, 8)}`;
    linked.set(accountId, l);
    return { status: 'successful', data: { id: accountId } };
  },
  /** GET /v2/accounts/{id} */
  async account(accountId: string, holderName: string): Promise<MonoAccountRes> {
    await sleep(250);
    const code = accountId.split('_')[1];
    const b = bankByCode(code)!;
    return { status: 'successful', data: {
      account: { id: accountId, name: holderName.toUpperCase(), currency: 'NGN', type: 'SAVINGS', account_number: b.accountNumber, balance: b.balance, bvn: null, institution: { name: b.name, bank_code: b.code, type: 'PERSONAL_BANKING' } },
      meta: { data_status: 'AVAILABLE', auth_method: 'internet_banking', retrieved_data: ['account', 'balance', 'transactions', 'identity'] },
    } };
  },
  /** GET /v2/accounts/{id}/transactions (one page, this month) */
  async transactions(accountId: string, today = new Date()): Promise<MonoTxnsRes> {
    await sleep(300);
    const code = accountId.split('_')[1];
    const b = bankByCode(code)!;
    const rows = [...monthSpend(code, today, Number(code.slice(-3)) || 7), ...b.extra(today)].filter((t) => new Date(t.date) <= today)
      .sort((x, y) => y.date.localeCompare(x.date));
    let bal = b.balance;
    const data = rows.map((t) => { const row = { id: t.id, narration: t.narration, amount: t.amount, type: t.type, balance: bal, date: t.date, category: t.category }; bal += t.type === 'debit' ? t.amount : -t.amount; return row; });
    return { status: 'successful', data, meta: { total: data.length, page: 1, previous: null, next: null } };
  },
  /** POST /v2/accounts/{id}/unlink */
  async unlink(accountId: string) { await sleep(300); linked.delete(accountId); return { status: 'successful' as const }; },
  institutions: () => BANKS.map((b) => ({ code: b.code, name: b.name, type: b.type })),
};

// ---------------- Mono Lookup (KYC) ----------------
const sessions = new Map<string, { bvn: string; otp?: string }>();

export const lookup = {
  /** POST /v2/lookup/bvn/initiate. Every call is billable, so the client validates 11 digits first. */
  async bvnInitiate(bvn: string): Promise<BvnInitiateRes> {
    await sleep(900);
    if (!/^\d{11}$/.test(bvn)) throw new RailError('invalid_bvn', 'A BVN is 11 digits');
    if (bvn === '00000000000' || roll()) throw new RailError('bvn_not_found', 'NIBSS could not find that BVN. Check the digits.');
    const session_id = id('ses');
    sessions.set(session_id, { bvn });
    return { status: 'successful', data: { session_id, methods: [{ method: 'phone', hint: '0803****000' }, { method: 'email', hint: 'o***@gmail.com' }] } };
  },
  /** POST /v2/lookup/bvn/verify (x-session-id). Triggers the iGree OTP. Session lives 10 minutes. */
  async bvnVerify(sessionId: string, method: string) {
    await sleep(600);
    const s = sessions.get(sessionId);
    if (!s) throw new RailError('session_expired', 'That session expired. Start again.');
    s.otp = '123456';
    return { status: 'successful' as const, message: `OTP sent via ${method}` };
  },
  /** POST /v2/lookup/bvn/details. Any 6 digits pass in the mock. */
  async bvnDetails(sessionId: string, otp: string, name: string): Promise<BvnDetailsRes> {
    await sleep(800);
    const s = sessions.get(sessionId);
    if (!s) throw new RailError('session_expired', 'That session expired. Start again.');
    if (!/^\d{6}$/.test(otp)) throw new RailError('invalid_otp', 'That code is not right');
    const [first = 'Ope', last = 'Ogundipe'] = (name || 'Ope Ogundipe').split(' ');
    return { status: 'successful', data: { bvn: s.bvn, first_name: first.toUpperCase(), last_name: last.toUpperCase(), dob: '1996-04-12', phone_number: '08030000000', gender: 'Female' } };
  },
  /** POST /v3/lookup/nin */
  async nin(nin: string, name: string): Promise<NinLookupRes> {
    await sleep(1100);
    if (!/^\d{11}$/.test(nin)) throw new RailError('invalid_nin', 'A NIN is 11 digits');
    if (nin === '00000000000' || roll()) throw new RailError('nin_not_found', 'NIMC could not match that NIN.');
    const [first = 'Ope', last = 'Ogundipe'] = (name || 'Ope Ogundipe').split(' ');
    return { status: 'successful', data: { nin, firstname: first.toUpperCase(), surname: last.toUpperCase(), birthdate: '12-04-1996', telephoneno: '08030000000', gender: 'f' } };
  },
  /** Address check (vendor TBC). Goes to review, then clears. */
  async address(_address: string, _fileName: string) { await sleep(900); return { status: 'in_review' as const, eta_seconds: 6 }; },
};

// ---------------- Flutterwave static virtual account ----------------
export const flw = {
  /** POST /v3/virtual-account-numbers with is_permanent: true. Needs BVN or NIN. */
  async createVirtualAccount(req: FlwCreateVaReq): Promise<FlwCreateVaRes> {
    await sleep(1200);
    if (!req.bvn && !req.nin) throw new RailError('kyc_required', 'BVN or NIN is required for a permanent account');
    const nuban = '78' + String(Math.floor(10_000_000 + Math.random() * 89_999_999)).slice(0, 6) + '91';
    return { status: 'success', message: 'Virtual account created', data: { response_code: '02', flw_ref: id('FLW'), order_ref: id('URF'), account_number: nuban, account_status: 'active', bank_name: 'Flutterwave MFB', amount: null, created_at: new Date().toISOString(), expiry_date: 'N/A' } };
  },
  /** What Flutterwave POSTs to our webhook when someone pays into the NUBAN. Naira. */
  inflowWebhook(txRef: string, naira: number, from: { name: string; bank: string; account: string }): FlwInflowWebhook {
    return { event: 'charge.completed', 'event.type': 'BANK_TRANSFER_TRANSACTION', data: { id: ++seq, tx_ref: txRef, flw_ref: id('FLW'), amount: naira, currency: 'NGN', charged_amount: naira, app_fee: Math.min(naira * 0.01, 300), status: 'successful', payment_type: 'bank_transfer', created_at: new Date().toISOString(), customer: { email: '' }, meta: { originatoraccountnumber: from.account, originatorname: from.name, bankname: from.bank } } };
  },
  /** GET /v3/accounts/resolve (name enquiry) */
  async resolve(accountNumber: string, bankCode: string): Promise<FlwResolveRes> {
    await sleep(900);
    if (!/^\d{10}$/.test(accountNumber)) throw new RailError('invalid_account', 'Account numbers are 10 digits');
    if (accountNumber.endsWith('0000') || roll()) throw new RailError('resolve_failed', 'We could not confirm that account. Check the number and bank.');
    const names = ['ADAEZE NWOSU', 'TUNDE BAKARE', 'CHIDINMA OKAFOR', 'EMEKA OBI', 'FATIMA BELLO', 'SEGUN ADEYEMI'];
    return { status: 'success', data: { account_number: accountNumber, account_name: names[(Number(accountNumber.slice(-2)) + bankCode.length) % names.length] } };
  },
  /** POST /v3/transfers */
  async transfer(p: { account_bank: string; account_number: string; amount: number; narration: string; reference: string }): Promise<FlwTransferRes> {
    await sleep(1500);
    const fail = roll();
    return { status: 'success', data: { id: ++seq, reference: p.reference, status: fail ? 'FAILED' : 'SUCCESSFUL', amount: p.amount, fee: 0, complete_message: fail ? 'Beneficiary bank unavailable' : 'Transaction was successful' } };
  },
};

// ---------------- VTpass ----------------
export const BILLERS = {
  airtime: [{ serviceID: 'mtn', name: 'MTN' }, { serviceID: 'glo', name: 'Glo' }, { serviceID: 'airtel', name: 'Airtel' }, { serviceID: 'etisalat', name: '9mobile' }],
  data: [{ serviceID: 'mtn-data', name: 'MTN' }, { serviceID: 'glo-data', name: 'Glo' }, { serviceID: 'airtel-data', name: 'Airtel' }, { serviceID: 'etisalat-data', name: '9mobile' }],
  electricity: [
    { serviceID: 'ikeja-electric', name: 'Ikeja Electric (IKEDC)' }, { serviceID: 'eko-electric', name: 'Eko Electric (EKEDC)' },
    { serviceID: 'abuja-electric', name: 'Abuja Electric (AEDC)' }, { serviceID: 'ibadan-electric', name: 'Ibadan Electric (IBEDC)' },
    { serviceID: 'enugu-electric', name: 'Enugu Electric (EEDC)' }, { serviceID: 'portharcourt-electric', name: 'Port Harcourt Electric (PHED)' },
    { serviceID: 'kano-electric', name: 'Kano Electric (KEDCO)' }, { serviceID: 'jos-electric', name: 'Jos Electric (JED)' },
  ],
  tv: [{ serviceID: 'dstv', name: 'DStv' }, { serviceID: 'gotv', name: 'GOtv' }, { serviceID: 'startimes', name: 'StarTimes' }, { serviceID: 'showmax', name: 'Showmax' }],
  internet: [{ serviceID: 'smile-direct', name: 'Smile' }, { serviceID: 'spectranet', name: 'Spectranet' }],
};

export const VARIATIONS: Record<string, { variation_code: string; name: string; variation_amount: number }[]> = {
  'mtn-data': [{ variation_code: 'mtn-1gb', name: '1GB · 1 day', variation_amount: 500 }, { variation_code: 'mtn-2gb-7', name: '2GB · 7 days', variation_amount: 1500 }, { variation_code: 'mtn-10gb', name: '10GB · 30 days', variation_amount: 4500 }, { variation_code: 'mtn-25gb', name: '25GB · 30 days', variation_amount: 9000 }],
  'glo-data': [{ variation_code: 'glo-2gb', name: '2.6GB · 30 days', variation_amount: 1000 }, { variation_code: 'glo-10gb', name: '10GB · 30 days', variation_amount: 4000 }],
  'airtel-data': [{ variation_code: 'airtel-1gb', name: '1.5GB · 7 days', variation_amount: 1000 }, { variation_code: 'airtel-10gb', name: '10GB · 30 days', variation_amount: 5000 }],
  'etisalat-data': [{ variation_code: '9mob-1gb', name: '1GB · 30 days', variation_amount: 1000 }],
  dstv: [{ variation_code: 'dstv-padi', name: 'Padi', variation_amount: 4400 }, { variation_code: 'dstv-yanga', name: 'Yanga', variation_amount: 6000 }, { variation_code: 'dstv-confam', name: 'Confam', variation_amount: 11000 }, { variation_code: 'dstv-compact', name: 'Compact', variation_amount: 19000 }, { variation_code: 'dstv-compact-plus', name: 'Compact Plus', variation_amount: 31200 }],
  gotv: [{ variation_code: 'gotv-smallie', name: 'Smallie', variation_amount: 1900 }, { variation_code: 'gotv-jinja', name: 'Jinja', variation_amount: 3900 }, { variation_code: 'gotv-max', name: 'Max', variation_amount: 8500 }],
  startimes: [{ variation_code: 'nova', name: 'Nova', variation_amount: 1900 }, { variation_code: 'basic', name: 'Basic', variation_amount: 3700 }],
  showmax: [{ variation_code: 'showmax-mobile', name: 'Mobile', variation_amount: 1600 }, { variation_code: 'showmax-pro', name: 'Pro', variation_amount: 4500 }],
  'smile-direct': [{ variation_code: 'smile-10gb', name: '10GB · 30 days', variation_amount: 8000 }],
  spectranet: [{ variation_code: 'spec-7k', name: 'Ultra 7000', variation_amount: 7000 }, { variation_code: 'spec-18k', name: 'Unlimited 18000', variation_amount: 18000 }],
};

const vtRequests = new Map<string, VtPayRes>();

/** request_id must start with Africa/Lagos YYYYMMDDHHII. */
export function vtRequestId(now = new Date()) {
  const l = new Date(now.getTime() + 60 * 60 * 1000); // Lagos is UTC+1, no DST
  const p = (n: number) => String(n).padStart(2, '0');
  return `${l.getUTCFullYear()}${p(l.getUTCMonth() + 1)}${p(l.getUTCDate())}${p(l.getUTCHours())}${p(l.getUTCMinutes())}${Math.random().toString(36).slice(2, 10)}`;
}

export const vtpass = {
  /** POST /api/merchant-verify. Sandbox meters: 1111111111111 prepaid ok, 1010101010101 postpaid ok,
   *  201000000000 pending, 300000000000 timeout, 400000000000 no response, 500000000000 unexpected. */
  async verify(p: { billersCode: string; serviceID: string; type?: string }): Promise<VtVerifyRes> {
    await sleep(1000);
    const c = p.billersCode.replace(/\s/g, '');
    if (c.length < 10 || c.endsWith('9999')) return { code: '011', content: { WrongBillersCode: true, error: 'This number is not registered with the biller' } };
    const names = ['OPE OGUNDIPE', 'ADAEZE NWOSU', 'TUNDE BAKARE'];
    const isPower = p.serviceID.includes('electric');
    return { code: '000', content: { Customer_Name: names[Number(c.slice(-1)) % 3], Address: isPower ? '14 ADEOLA ODEKU ST, VICTORIA ISLAND' : undefined, Meter_Type: isPower ? (p.type ?? 'prepaid').toUpperCase() : undefined, Minimum_Amount: isPower ? 1000 : undefined, Customer_Arrears: 0, WrongBillersCode: false, commission_details: { amount: 0, rate: isPower ? '1.50' : '3.00' } } };
  },
  /** POST /api/pay */
  async pay(p: { request_id: string; serviceID: string; billersCode: string; variation_code?: string; amount: number; phone: string; productName: string }): Promise<VtPayRes> {
    const c = p.billersCode.replace(/\s/g, '');
    const timeout = c === '300000000000' || c === '400000000000' || (chaos.on && Math.random() < 0.15);
    await sleep(timeout ? 4000 : 1600);
    if (timeout) throw new RailError('timeout', 'The biller did not respond in time. We will check the status.');
    const pending = c === '201000000000' || (chaos.on && Math.random() < 0.25);
    const failed = c === '500000000000';
    const isPower = p.serviceID.includes('electric');
    const status = failed ? 'failed' : pending ? 'pending' : 'delivered';
    const tok = Array.from({ length: 5 }, () => String(Math.floor(1000 + Math.random() * 8999))).join('-');
    const res: VtPayRes = {
      code: failed ? '016' : pending ? '099' : '000', response_description: failed ? 'TRANSACTION FAILED' : pending ? 'TRANSACTION IS PROCESSING' : 'TRANSACTION SUCCESSFUL',
      requestId: p.request_id, amount: p.amount,
      content: { transactions: { status, product_name: p.productName, unique_element: c, total_amount: p.amount, commission: Math.round(p.amount * 0.015), transactionId: String(Date.now()) } },
      ...(isPower && status === 'delivered' ? { purchased_code: `Token : ${tok}`, mainToken: tok, mainTokenUnits: Math.round((p.amount / 68.4) * 10) / 10 } : {}),
    };
    vtRequests.set(p.request_id, res);
    return res;
  },
  /** POST /api/requery. Pending settles to delivered, or reverses (code 040) in chaos mode. */
  async requery(requestId: string): Promise<VtPayRes | null> {
    await sleep(900);
    const r = vtRequests.get(requestId);
    if (!r) return null;
    if (r.content.transactions.status === 'pending' || r.content.transactions.status === 'initiated') {
      const reverse = chaos.on && Math.random() < 0.4;
      r.content.transactions.status = reverse ? 'reversed' : 'delivered';
      r.code = reverse ? '040' : '000';
      if (!reverse && r.content.transactions.product_name.toLowerCase().includes('electric')) {
        r.mainToken = Array.from({ length: 5 }, () => String(Math.floor(1000 + Math.random() * 8999))).join('-');
        r.mainTokenUnits = Math.round((r.amount / 68.4) * 10) / 10; r.purchased_code = `Token : ${r.mainToken}`;
      }
    }
    return r;
  },
  /** Mock helper: pretend a timed-out request actually went through, so requery can find it. */
  registerTimedOut(p: { request_id: string; amount: number; productName: string; billersCode: string }) {
    vtRequests.set(p.request_id, { code: '099', response_description: 'TRANSACTION IS PROCESSING', requestId: p.request_id, amount: p.amount, content: { transactions: { status: 'pending', product_name: p.productName, unique_element: p.billersCode, total_amount: p.amount, commission: 0, transactionId: String(Date.now()) } } });
  },
};

/** Nigerian banks for transfers (CBN codes). */
export const NG_BANKS = [
  { code: '058', name: 'GTBank' }, { code: '044', name: 'Access Bank' }, { code: '057', name: 'Zenith Bank' }, { code: '011', name: 'First Bank' },
  { code: '033', name: 'UBA' }, { code: '50211', name: 'Kuda' }, { code: '999992', name: 'OPay' }, { code: '50515', name: 'Moniepoint' },
  { code: '999991', name: 'PalmPay' }, { code: '035', name: 'Wema Bank' }, { code: '232', name: 'Sterling Bank' }, { code: '070', name: 'Fidelity Bank' },
  { code: '214', name: 'FCMB' }, { code: '221', name: 'Stanbic IBTC' }, { code: '090567', name: 'Flutterwave MFB' },
];

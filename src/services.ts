// The app's money flows. Each one calls the rails (mock today, live later) and writes the result
// into state the way the backend will: hold first, settle on confirmation, release on failure.
import { store, uid } from './store';
import { mono, lookup, flw, vtpass, vtRequestId, RailError } from './rails/mock';
import type { FlwInflowWebhook } from './rails/types';
import { fromMono } from './seed';
import { tierOf, walletBalance, limitLeft, capRoom, fmt } from './engine';
import { TIERS, TRANSFER_FEE, WALLET_PARTNER } from './config';
import type { LedgerEntry, Note, BillReceipt } from './model';
import { api, call, refresh } from './api';

// With VITE_API_URL set (api.on), each flow below calls the backend and then reloads State from it;
// the mock path underneath is the in-browser demo and stays exactly as it was.
const pin = () => store.get().user.pin || '1234';
/** Local, optimistic edit plus the matching API call; a failed call is undone by the refresh and shown as a note. */
const alsoOnServer = (p: Promise<unknown>) => { p.then(refresh).catch((e) => { note('That did not save', e?.message ?? 'Try again', 'warn'); refresh().catch(() => {}); }); };

const now = () => new Date().toISOString();
const mask = (v: string) => v.slice(0, 2) + '•••••' + v.slice(-4);

export function note(title: string, body: string, tone: Note['tone'] = 'info') {
  store.set((s) => { s.notes.unshift({ id: uid('n'), date: now(), title, body, tone }); });
}

// ---------------- Bank linking (Mono Connect) ----------------
export async function linkBank(bankCode: string, username: string, password: string) {
  if (api.on) { await call('POST', '/banks/link/start'); /* live: open the returned Mono Connect url; the widget returns the code */ const { account } = await call('POST', '/banks/link/complete', { code: `code_${bankCode}` }); await refresh(); return account.id as string; }
  const s = store.get();
  await mono.initiate({ name: s.user.name || 'Savvy Bee user', email: s.user.email || `${s.user.phone}@users.mysavvybee.com` }, uid('ref'));
  const { code } = await mono.widgetLogin(bankCode, username, password);
  const { data: { id } } = await mono.auth(code);
  const acct = await mono.account(id, s.user.name || username);
  const tx = await mono.transactions(id);
  const a = acct.data.account;
  store.set((d) => {
    d.accounts = d.accounts.filter((x) => x.bankCode !== a.institution.bank_code);
    d.accounts.push({ id, bankCode: a.institution.bank_code, name: a.institution.name, type: a.type, accountNumber: a.account_number, balance: a.balance, lastSynced: now(), status: 'active', txns: fromMono(id, tx.data) });
  });
  return id;
}

export async function syncBank(id: string) {
  if (api.on) { try { await call('POST', `/banks/${id}/sync`); } finally { await refresh(); } return; }
  const s = store.get();
  const a = s.accounts.find((x) => x.id === id);
  if (!a) return;
  if (s.chaos && Math.random() < 0.4) { store.set((d) => { const x = d.accounts.find((y) => y.id === id); if (x) x.status = 'reauth'; }); throw new RailError('reauth_required', `${a.name} needs you to log in again`); }
  const tx = await mono.transactions(id);
  store.set((d) => { const x = d.accounts.find((y) => y.id === id); if (x) { x.txns = fromMono(id, tx.data); x.lastSynced = now(); x.status = 'active'; } });
}

export async function unlinkBank(id: string) {
  if (api.on) { await call('DELETE', `/banks/${id}`); await refresh(); return; }
  await mono.unlink(id);
  store.set((d) => { d.accounts = d.accounts.filter((x) => x.id !== id); });
}

// ---------------- KYC (Mono Lookup) ----------------
export async function bvnStart(bvn: string) {
  if (api.on) { const r = await call('POST', '/kyc/bvn/start', { bvn }); return { sessionId: r.sessionId as string, hint: r.hint as string, bvn }; }
  const r = await lookup.bvnInitiate(bvn);
  await lookup.bvnVerify(r.data.session_id, r.data.methods[0].method);
  return { sessionId: r.data.session_id, hint: r.data.methods[0].hint, bvn };
}
export async function bvnConfirm(sessionId: string, otp: string, bvn: string) {
  if (api.on) { await call('POST', '/kyc/bvn/confirm', { sessionId, otp }); await refresh(); return; }
  const r = await lookup.bvnDetails(sessionId, otp, store.get().user.name);
  store.set((d) => {
    d.user.bvn = mask(bvn);
    if (!d.user.name) d.user.name = cap(`${r.data.first_name} ${r.data.last_name}`);
  });
  await ensureWallet(bvn, undefined);
}
export async function verifyNin(nin: string) {
  if (api.on) { await call('POST', '/kyc/nin', { nin }); await refresh(); return; }
  const r = await lookup.nin(nin, store.get().user.name);
  store.set((d) => { d.user.nin = mask(nin); if (!d.user.name) d.user.name = cap(`${r.data.firstname} ${r.data.surname}`); });
  await ensureWallet(undefined, nin);
}
export async function submitAddress(address: string, file: string) {
  if (api.on) { /* no upload bucket yet (docs/BACKEND.md section 4): send a placeholder until signed uploads exist */ await call('POST', '/kyc/address', { address, documentUrl: /^https?:\/\//.test(file) ? file : `https://uploads.pending.mysavvybee.com/${encodeURIComponent(file || 'document')}` }); await refresh(); return; }
  await lookup.address(address, file);
  store.set((d) => { d.user.address = address; d.user.addressFile = file; d.user.addressStatus = 'in_review'; });
  setTimeout(() => {
    store.set((d) => { if (d.user.addressStatus === 'in_review') d.user.addressStatus = 'verified'; });
    const t = tierOf(store.get().user);
    note('Address verified', `You are now on ${TIERS[t].name}. ${t === 3 ? 'Your wallet has no balance cap.' : ''}`, 'good');
  }, 6000);
}
const cap = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/** Creates the user's permanent NUBAN the first time BVN or NIN is verified. */
export async function ensureWallet(bvn?: string, nin?: string) {
  if (api.on) return; // the server opens the wallet inside KYC
  const s = store.get();
  if (s.wallet || tierOf(s.user) < 1) return;
  const [firstname = 'Savvy', lastname = 'Bee'] = (s.user.name || 'Savvy Bee').split(' ');
  const txRef = `sbw_${s.user.phone || uid('u')}`;
  const r = await flw.createVirtualAccount({ email: s.user.email || `${s.user.phone}@users.mysavvybee.com`, firstname, lastname, phonenumber: '0' + s.user.phone, bvn, nin, is_permanent: true, tx_ref: txRef, narration: `Savvy Bee / ${s.user.name}` });
  store.set((d) => {
    d.wallet = { accountNumber: r.data.account_number, bankName: r.data.bank_name || WALLET_PARTNER.bankName, accountName: `Savvy Bee / ${d.user.name || 'You'}`, orderRef: r.data.order_ref, txRef, createdAt: now() };
    d.ledger.push({ id: uid('led'), date: now(), narration: 'Wallet opened', amount: 0, kind: 'opening', category: 'Transfers', status: 'posted', ref: r.data.flw_ref });
  });
  note('Your account number is ready', `${r.data.bank_name} · ${r.data.account_number}. Anyone can pay you here.`, 'good');
}

// ---------------- Wallet inflows (Flutterwave webhook) ----------------
/** Mirrors the server handler: verify, dedupe on flw_ref, enforce the tier cap, then credit. */
export function handleInflowWebhook(w: FlwInflowWebhook): { ok: boolean; reason?: string } {
  const s = store.get();
  if (!s.wallet || w.data.tx_ref !== s.wallet.txRef) return { ok: false, reason: 'unknown_account' };
  if (s.ledger.some((e) => e.ref === w.data.flw_ref)) return { ok: true, reason: 'duplicate' };
  const amount = Math.round(w.data.amount * 100);
  if (amount > capRoom(s)) {
    const t = tierOf(s.user);
    note('A payment was returned', `${fmt(amount)} from ${w.data.meta?.originatorname ?? 'a sender'} would take you past the ${TIERS[t].name} balance cap of ${fmt(TIERS[t].maxBalance ?? 0)}. Verify more ID to raise it.`, 'warn');
    return { ok: false, reason: 'balance_cap' };
  }
  const from = w.data.meta?.originatorname ?? 'Bank transfer';
  store.set((d) => { d.ledger.push({ id: uid('led'), date: w.data.created_at, narration: `From ${cap(from)}`, amount, kind: 'inflow', category: /SAVVY|OGUNDIPE/i.test(from) ? 'Transfers' : 'Income', status: 'posted', ref: w.data.flw_ref, counterparty: from, internal: false }); });
  note('Money in', `${fmt(amount)} from ${cap(from)} landed in your wallet.`, 'good');
  return { ok: true };
}

/** Demo control: someone sends money to the user's NUBAN. */
export function simulateInflow(nairaAmount: number, from = { name: 'TUNDE BAKARE', bank: 'Access Bank', account: '0691234567' }) {
  if (api.on) return { ok: false, reason: 'not_in_api_mode' }; // inflows arrive by webhook on the server
  const s = store.get();
  if (!s.wallet) return { ok: false, reason: 'no_wallet' };
  return handleInflowWebhook(flw.inflowWebhook(s.wallet.txRef, nairaAmount, from));
}

/** Fund from a linked bank (Mono DirectPay one-time debit). */
export async function fundFromBank(accountId: string, amount: number) {
  if (api.on) { const r = await call('POST', '/wallet/fund', { accountId, amount, pin: pin() }, { money: true }); if (r.authorizeUrl) window.open(r.authorizeUrl, '_blank'); await refresh(); return; }
  const s = store.get();
  const a = s.accounts.find((x) => x.id === accountId);
  if (!a || !s.wallet) throw new RailError('no_wallet', 'Open your wallet first');
  if (amount > a.balance) throw new RailError('insufficient', `${a.name} only has ${fmt(a.balance)}`);
  if (amount > capRoom(s)) throw new RailError('balance_cap', `That would pass your ${TIERS[tierOf(s.user)].name} balance cap. Verify more ID first.`);
  await new Promise((r) => setTimeout(r, 1600));
  if (s.chaos && Math.random() < 0.3) throw new RailError('debit_declined', `${a.name} declined the debit. Nothing left your account.`);
  store.set((d) => {
    const x = d.accounts.find((y) => y.id === accountId)!;
    x.balance -= amount;
    x.txns.unshift({ id: uid('mt'), date: now(), narration: 'SAVVY BEE WALLET TOP UP', amount, direction: 'out', category: 'Transfers', source: x.id, internal: true });
  });
  const ref = uid('FLW');
  store.set((d) => { d.ledger.push({ id: uid('led'), date: now(), narration: `Top up from ${a.name}`, amount, kind: 'inflow', category: 'Transfers', status: 'posted', ref, internal: true }); });
}

// ---------------- Transfers out ----------------
export async function resolveAccount(accountNumber: string, bankCode: string) {
  if (api.on) return (await call('POST', '/transfers/resolve', { accountNumber, bankCode })).accountName as string;
  const r = await flw.resolve(accountNumber, bankCode);
  return r.data.account_name;
}

export async function sendMoney(p: { bankCode: string; bankName: string; accountNumber: string; accountName: string; amount: number; narration: string }) {
  if (api.on) { const { transfer } = await call('POST', '/transfers', { ...p, pin: pin() }, { money: true }); await refresh(); return { ok: transfer.status !== 'failed', ref: transfer.ref as string, fee: transfer.fee as number, message: (transfer.message ?? '') as string, entryId: transfer.entryId as string }; }
  const s = store.get();
  const fee = TRANSFER_FEE(p.amount);
  if (!s.wallet) throw new RailError('no_wallet', 'Verify your BVN or NIN to open your wallet');
  if (p.amount + fee > walletBalance(s.ledger)) throw new RailError('insufficient', 'Not enough in your wallet');
  if (p.amount > limitLeft(s)) throw new RailError('limit', `${TIERS[tierOf(s.user)].name} lets you send ${fmt(limitLeft(s))} more today`);
  const ref = uid('SBT');
  const holdId = uid('led'), feeId = uid('led');
  store.set((d) => {
    d.ledger.push({ id: holdId, date: now(), narration: `To ${cap(p.accountName)}`, amount: -p.amount, kind: 'transfer', category: 'Transfers', status: 'held', ref, counterparty: `${p.bankName} · ${p.accountNumber}` });
    d.ledger.push({ id: feeId, date: now(), narration: 'Transfer fee', amount: -fee, kind: 'fee', category: 'Transfers', status: 'held', ref: ref + '_fee' });
  });
  const r = await flw.transfer({ account_bank: p.bankCode, account_number: p.accountNumber, amount: p.amount / 100, narration: p.narration, reference: ref });
  const ok = r.data.status === 'SUCCESSFUL';
  store.set((d) => { for (const e of d.ledger) if (e.id === holdId || e.id === feeId) e.status = ok ? 'posted' : 'released'; });
  if (!ok) note('Transfer reversed', `${fmt(p.amount)} to ${cap(p.accountName)} did not go through (${r.data.complete_message}). The money is back in your wallet.`, 'warn');
  return { ok, ref, fee, message: r.data.complete_message, entryId: holdId };
}

// ---------------- Bills (VTpass) ----------------
export async function payBill(p: { category: string; biller: string; serviceID: string; billersCode: string; variation?: string; plan?: string; amount: number; phone: string; customerName?: string }) {
  if (api.on) { const { bill } = await call('POST', '/bills', { category: p.category, biller: p.biller, serviceID: p.serviceID, billersCode: p.billersCode, variationCode: p.variation, plan: p.plan, amount: p.amount, phone: p.phone, customerName: p.customerName, pin: pin() }, { money: true }); await refresh(); if (bill.status === 'pending') setTimeout(() => requeryBill(bill.id), 5000); return bill.id as string; }
  const s = store.get();
  if (!s.wallet) throw new RailError('no_wallet', 'Verify your BVN or NIN to open your wallet');
  if (p.amount > walletBalance(s.ledger)) throw new RailError('insufficient', 'Not enough in your wallet');
  if (p.amount > limitLeft(s)) throw new RailError('limit', `${TIERS[tierOf(s.user)].name} lets you spend ${fmt(limitLeft(s))} more today`);
  const requestId = vtRequestId();
  const entryId = uid('led'), billId = uid('bill');
  const cat = p.category === 'airtime' || p.category === 'data' ? 'Data' : p.category === 'electricity' ? 'Utilities' : 'Bills';
  const label = p.category === 'airtime' ? `${p.biller} airtime` : p.category === 'data' ? `${p.biller} data` : p.biller;
  store.set((d) => {
    d.ledger.push({ id: entryId, date: now(), narration: label, amount: -p.amount, kind: 'bill', category: cat, status: 'held', ref: requestId, counterparty: p.billersCode });
    d.bills.unshift({ id: billId, date: now(), category: p.category, biller: p.biller, customerRef: p.billersCode, customerName: p.customerName, plan: p.plan, amount: p.amount, status: 'pending', requestId, entryId });
  });
  try {
    const r = await vtpass.pay({ request_id: requestId, serviceID: p.serviceID, billersCode: p.billersCode, variation_code: p.variation, amount: p.amount / 100, phone: p.phone, productName: p.biller });
    applyBillResult(billId, r.content.transactions.status, r.mainToken, r.mainTokenUnits);
  } catch (e) {
    // Timeout: the biller may still deliver. Keep the hold and requery, never refund blind.
    vtpass.registerTimedOut({ request_id: requestId, amount: p.amount / 100, productName: p.biller, billersCode: p.billersCode });
    setTimeout(() => requeryBill(billId), 5000);
  }
  return billId;
}

function applyBillResult(billId: string, status: string, token?: string, units?: number) {
  store.set((d) => {
    const b = d.bills.find((x) => x.id === billId); if (!b) return;
    const e = d.ledger.find((x) => x.id === b.entryId);
    if (status === 'delivered') { b.status = 'delivered'; b.token = token; b.units = units; if (e) e.status = 'posted'; }
    else if (status === 'failed' || status === 'reversed') { b.status = status as BillReceipt['status']; if (e) e.status = 'released'; }
    else b.status = 'pending';
  });
  const b = store.get().bills.find((x) => x.id === billId)!;
  if (b.status === 'pending') setTimeout(() => requeryBill(billId), 5000);
  if (b.status === 'reversed' || b.status === 'failed') note(`${b.biller} payment ${b.status}`, `${fmt(b.amount)} is back in your wallet.`, 'warn');
  if (b.status === 'delivered' && b.token) note('Electricity token ready', `${b.token} · ${b.units} kWh for meter ${b.customerRef}.`, 'good');
}

export async function requeryBill(billId: string) {
  if (api.on) { const { bill } = await call('POST', `/bills/${billId}/requery`); await refresh(); if (bill.status === 'pending') setTimeout(() => requeryBill(billId), 5000); return; }
  const b = store.get().bills.find((x) => x.id === billId);
  if (!b || b.status !== 'pending') return;
  const r = await vtpass.requery(b.requestId);
  if (r) applyBillResult(billId, r.content.transactions.status, r.mainToken, r.mainTokenUnits);
}

// ---------------- Pots (capsules) ----------------
export function moveToGoal(goalId: string, amount: number) {
  const s = store.get();
  const g = s.goals.find((x) => x.id === goalId)!;
  if (amount > walletBalance(s.ledger)) throw new RailError('insufficient', 'Not enough in your wallet');
  store.set((d) => {
    d.ledger.push({ id: uid('led'), date: now(), narration: `To ${g.name}`, amount: -amount, kind: 'pot', category: 'Savings', status: 'posted', ref: uid('pot'), internal: true });
    d.goals.find((x) => x.id === goalId)!.saved += amount;
  });
  if (api.on) alsoOnServer(call('POST', `/goals/${goalId}/deposit`, { amount }));
}
export function withdrawFromGoal(goalId: string, amount: number) {
  const g = store.get().goals.find((x) => x.id === goalId)!;
  if (g.lockedUntil && new Date(g.lockedUntil) > new Date()) throw new RailError('locked', 'This vault is locked');
  if (amount > g.saved) throw new RailError('insufficient', `${g.name} has ${fmt(g.saved)}`);
  store.set((d) => {
    d.ledger.push({ id: uid('led'), date: now(), narration: `From ${g.name}`, amount, kind: 'pot', category: 'Savings', status: 'posted', ref: uid('pot'), internal: true });
    d.goals.find((x) => x.id === goalId)!.saved -= amount;
  });
  if (api.on) alsoOnServer(call('POST', `/goals/${goalId}/withdraw`, { amount, pin: pin() }, { money: true }));
}
export function pauseGoal(goalId: string, cycles: number) {
  store.set((d) => { const g = d.goals.find((x) => x.id === goalId); if (g) g.pausedCycles = cycles; });
}

// ---------------- Invest (broker partner TBC: mock fills at the quoted price) ----------------
export function buyAsset(p: { ticker: string; name: string; price: number; amount: number; kind: 'fund' | 'stock' }) {
  const s = store.get();
  if (!s.wallet) throw new RailError('no_wallet', 'Open your wallet first');
  if (p.amount > walletBalance(s.ledger)) throw new RailError('insufficient', 'Not enough in your wallet');
  store.set((d) => {
    d.ledger.push({ id: uid('led'), date: now(), narration: `Bought ${p.ticker}`, amount: -p.amount, kind: 'invest', category: 'Investing', status: 'posted', ref: uid('ord'), internal: true });
    const h = d.holdings.find((x) => x.ticker === p.ticker);
    const units = p.kind === 'fund' ? p.amount / p.price : p.amount / p.price;
    if (h) { h.units = Math.round((h.units + units) * 100) / 100; h.cost += p.amount; }
    else d.holdings.push({ ticker: p.ticker, name: p.name, units: Math.round(units * 100) / 100, price: p.price, cost: p.amount, kind: p.kind });
  });
  if (api.on) alsoOnServer(call('POST', '/invest/orders', { side: 'buy', ticker: p.ticker, name: p.name, kind: p.kind, price: p.price, amount: p.amount, pin: pin() }, { money: true }));
}
export function sellAsset(ticker: string, units: number) {
  const h = store.get().holdings.find((x) => x.ticker === ticker);
  if (!h || units > h.units + 0.001) throw new RailError('insufficient', `You hold ${h?.units ?? 0} ${ticker}`);
  const proceeds = Math.round(units * h.price);
  store.set((d) => {
    const x = d.holdings.find((y) => y.ticker === ticker)!;
    x.cost = Math.round(x.cost * (1 - units / x.units)); x.units = Math.round((x.units - units) * 100) / 100;
    if (x.units <= 0.001) d.holdings = d.holdings.filter((y) => y.ticker !== ticker);
    d.ledger.push({ id: uid('led'), date: now(), narration: `Sold ${ticker}`, amount: proceeds, kind: 'invest', category: 'Investing', status: 'posted', ref: uid('ord'), internal: true });
  });
  if (api.on) alsoOnServer(call('POST', '/invest/orders', { side: 'sell', ticker, name: h.name, kind: h.kind ?? 'stock', price: h.price, units, pin: pin() }, { money: true }));
  return proceeds;
}

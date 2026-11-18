// Starting states. `fresh` is a brand-new user. `demo` is the persona the website demo shows:
// combined ₦1,575,900, wallet ₦847,200, GTBank ₦184,500, Kuda ₦96,300, OPay ₦52,400.
import type { State, LinkedAccount, LedgerEntry, Txn } from './model';
import { BANKS, monthSpend } from './rails/synth';
import type { MonoTxn } from './rails/types';
import { naira } from './engine';

export const STATE_VERSION = 4;

export function fresh(): State {
  return {
    v: STATE_VERSION, stage: 'welcome',
    user: { phone: '', email: '', emailConfirmed: false, name: '', dob: '', address: '', addressFile: '', addressStatus: 'none', bvn: '', nin: '', faceId: false, floor: naira(45_000), floorSet: false, pin: '' },
    wallet: null, ledger: [], accounts: [], goals: [], commitments: [], subs: [], bills: [], notes: [], holdings: [], circles: [],
    payday: 1, dark: false, chaos: false, hide: false,
  };
}

/** Normalise Mono transactions into app Txns. Used by the live sync too. */
export function fromMono(accountId: string, rows: MonoTxn[]): Txn[] {
  return rows.map((t) => ({
    id: t.id, date: t.date, narration: t.narration, amount: t.amount, direction: t.type === 'credit' ? 'in' : 'out',
    category: (t.category as Txn['category']) ?? (t.type === 'credit' ? 'Income' : 'Shopping'), source: accountId,
    internal: /SAVVY BEE/i.test(t.narration),
  }));
}

function linkedFromSynth(code: string, now: Date): LinkedAccount {
  const b = BANKS.find((x) => x.code === code)!;
  const id = `acc_${code}_demo`;
  const rows = [...monthSpend(code, now, Number(code.slice(-3)) || 7), ...b.extra(now)].filter((t) => new Date(t.date) <= now).map((t) => ({ ...t, type: t.type, balance: 0 }));
  return { id, bankCode: code, name: b.name, type: b.type, accountNumber: b.accountNumber, balance: b.balance, lastSynced: new Date(now.getTime() - 40 * 60_000).toISOString(), status: 'active', txns: fromMono(id, rows as MonoTxn[]) };
}

const at = (now: Date, day: number, h = 10) => new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), h).toISOString();

export function demo(now = new Date()): State {
  const s = fresh();
  s.stage = 'app';
  s.user = { phone: '8030000000', email: 'ope@ogundipe.ng', emailConfirmed: true, name: 'Ope Ogundipe', dob: '12/04/1996', address: '14 Adeola Odeku St, Victoria Island', addressFile: 'GTBank-statement.pdf', addressStatus: 'verified', bvn: '22•••••8901', nin: '•••••••8901', faceId: true, floor: naira(45_000), floorSet: true, pin: '1234' };
  s.wallet = { accountNumber: '7812344291', bankName: 'Flutterwave MFB', accountName: 'Savvy Bee / Ope Ogundipe', orderRef: 'URF_demo', txRef: 'sbw_demo', createdAt: at(now, 1) };
  s.accounts = ['058', '50211', '999992'].map((c) => linkedFromSynth(c, now));

  // Wallet ledger: this month's activity, then an opening balance that lands the wallet on ₦847,200.
  const month: LedgerEntry[] = [];
  const e = (day: number, narration: string, amt: number, kind: LedgerEntry['kind'], category: LedgerEntry['category'], internal = false): LedgerEntry =>
    ({ id: `led_${month.length}_${day}`, date: at(now, day), narration, amount: amt, kind, category, status: 'posted', ref: `seed_${month.length}`, internal });
  month.push(e(2, 'Top up from GTBank', naira(150_000), 'inflow', 'Transfers', true));
  month.push(e(2, 'Auto-save → Emergency', -naira(35_000), 'pot', 'Savings', true));
  month.push(e(4, 'Bought GTCO · 40 units', -naira(40_000), 'invest', 'Investing', true));
  month.push(e(5, 'Auto-save → Rent goal', -naira(25_000), 'pot', 'Savings', true));
  for (const t of monthSpend('wallet', now, 42)) month.push({ id: t.id, date: t.date, narration: t.narration, amount: -t.amount, kind: 'transfer', category: t.category, status: 'posted', ref: t.id });
  const net = month.reduce((a, x) => a + x.amount, 0);
  const opening: LedgerEntry = { id: 'led_open', date: new Date(now.getFullYear(), now.getMonth(), 1, 0, 1).toISOString(), narration: 'Balance brought forward', amount: naira(847_200) - net, kind: 'opening', category: 'Transfers', status: 'posted', ref: 'open' };
  s.ledger = [opening, ...month].sort((a, b) => a.date.localeCompare(b.date));

  s.goals = [
    { id: 'g_rent', name: 'Rent', target: naira(200_000), saved: naira(124_000), color: '#185FA5', monthly: naira(45_000), day: 25, pausedCycles: 0, due: new Date(now.getFullYear() + 1, 1, 28).toISOString(), lockedUntil: new Date(now.getTime() + 61 * 86400_000).toISOString() },
    { id: 'g_emerg', name: 'Emergency', target: naira(100_000), saved: naira(57_000), color: '#3A8566', monthly: naira(35_000), day: 2, pausedCycles: 0 },
    { id: 'g_laptop', name: 'Laptop', target: naira(100_000), saved: naira(34_000), color: '#B8860B', monthly: naira(30_000), day: 27, pausedCycles: 0 },
  ];
  s.commitments = [
    { id: 'c_ikedc', name: 'IKEDC prepaid', amount: naira(25_000), day: 20, kind: 'bill' },
    { id: 'c_spec', name: 'Spectranet', amount: naira(18_000), day: 22, kind: 'bill' },
    { id: 'c_rent', name: 'Rent 2027 transfer', amount: naira(45_000), day: 25, kind: 'goal', goalId: 'g_rent' },
    { id: 'c_gym', name: 'BodyFit gym', amount: naira(12_200), day: 26, kind: 'bill' },
    { id: 'c_laptop', name: 'Laptop transfer', amount: naira(30_000), day: 27, kind: 'goal', goalId: 'g_laptop' },
    { id: 'c_service', name: 'Estate service charge', amount: naira(60_000), day: 28, kind: 'bill' },
  ];
  s.subs = [
    { id: 's_notion', name: 'Notion', amount: naira(2_400), source: 'GTBank', day: (now.getDate() + 3) % 28 || 1, lastOpenedDays: 64 },
    { id: 's_netflix', name: 'Netflix', amount: naira(4_800), source: 'Kuda', day: (now.getDate() + 12) % 28 || 1, lastOpenedDays: 61 },
    { id: 's_dstv', name: 'DSTV Premium', amount: naira(24_500), source: 'GTBank', day: (now.getDate() + 9) % 28 || 1, lastOpenedDays: 4 },
    { id: 's_apple', name: 'Apple Music', amount: naira(1_800), source: 'Kuda', day: (now.getDate() + 15) % 28 || 1, lastOpenedDays: 9 },
    { id: 's_spotify', name: 'Spotify', amount: naira(1_200), source: 'Kuda', day: (now.getDate() + 20) % 28 || 1, lastOpenedDays: 0 },
  ];
  s.holdings = [
    { ticker: 'NGXEQ', name: 'NGX Equity Basket', units: 1, price: naira(36_000), cost: naira(34_000), kind: 'fund' },
    { ticker: 'FGNBOND', name: 'FGN Bond Fund', units: 1, price: naira(15_000), cost: naira(14_600), kind: 'fund' },
    { ticker: 'LOTUS', name: 'Lotus Halal (Sukuk)', units: 1, price: naira(9_000), cost: naira(8_900), kind: 'fund' },
    { ticker: 'DANGCEM', name: 'Dangote Cement', units: 50, price: naira(485), cost: naira(21_575), kind: 'stock' },
    { ticker: 'GTCO', name: 'GTCO Holdings', units: 200, price: naira(58.2), cost: naira(10_400), kind: 'stock' },
    { ticker: 'ZENITHBANK', name: 'Zenith Bank', units: 156.82, price: naira(42.15), cost: naira(6_100), kind: 'stock' },
  ];
  s.circles = [
    { id: 'h_ajo', name: 'Lekki Ladies Ajo', kind: 'ajo', contribution: naira(20_000), held: naira(120_000), myShare: naira(60_000), position: 4, nextPayout: new Date(now.getFullYear(), now.getMonth() + 1, 5).toISOString(),
      members: [{ name: 'Ope Ogundipe', paid: true, me: true }, { name: 'Adaeze N.', paid: true }, { name: 'Fatima B.', paid: true }, { name: 'Chidinma O.', paid: false }, { name: 'Tolu A.', paid: true }, { name: 'Ngozi E.', paid: true }] },
    { id: 'h_accra', name: 'Accra in December', kind: 'goal', contribution: naira(15_000), target: naira(900_000), held: naira(324_000), myShare: naira(18_000),
      members: [{ name: 'Ope Ogundipe', paid: true, me: true }, { name: 'Tunde B.', paid: true }, { name: 'Segun A.', paid: false }, { name: 'Emeka O.', paid: true }] },
  ];
  s.notes = [
    { id: 'n1', date: at(now, now.getDate(), 8), title: 'You are ₦5,400 over on food delivery', body: 'Everything else is under budget. Net, you are in good shape.', tone: 'warn' },
    { id: 'n2', date: at(now, now.getDate() - 1, 9), title: 'Showmax renews on the 11th', body: 'You have not opened it in 64 days. Cancelling saves ₦54,000 a year.', tone: 'info' },
    { id: 'n3', date: at(now, 1, 9), title: 'Salary landed in GTBank', body: '₦320,000 arrived. Payday auto-save ran the next morning.', tone: 'good', read: true },
  ];
  return s;
}

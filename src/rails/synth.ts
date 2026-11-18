// Synthetic money life, generated deterministically. Feeds the mock rails only.
// Kobo throughout.

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Category = 'Food' | 'Transport' | 'Shopping' | 'Data & airtime' | 'Entertainment' | 'Bills' | 'Subscriptions' | 'Income' | 'Transfers' | 'Savings' | 'Investing' | 'Hive';

export const BUDGET_RAILS: { cat: Category; limit: number }[] = [
  { cat: 'Food', limit: 25_000_00 },
  { cat: 'Transport', limit: 22_000_00 },
  { cat: 'Shopping', limit: 24_000_00 },
  { cat: 'Data & airtime', limit: 13_350_00 },
  { cat: 'Entertainment', limit: 25_000_00 },
];

/** This month's discretionary spend per rail across all accounts (demo persona). Sums to ₦96,900. */
export const MONTH_SPEND: Record<string, number> = {
  Food: 30_000_00, Transport: 18_400_00, Shopping: 21_500_00, 'Data & airtime': 9_800_00, Entertainment: 17_200_00,
};

const MERCHANTS: Record<string, string[]> = {
  Food: ['Chicken Republic', 'Kilimanjaro', 'Glovo', 'Shoprite', "Domino's Pizza", 'Cafe Neo', 'Mama Cass'],
  Transport: ['Bolt', 'Uber', 'Rida', 'Total Energies', 'LAMATA Cowry'],
  Shopping: ['Jumia', 'Ebeano Supermarket', 'Konga', 'Spar', 'Miniso'],
  'Data & airtime': ['MTN Data', 'Airtel Airtime', 'MTN Airtime'],
  Entertainment: ['Filmhouse Cinemas', 'Genesis Cinemas', 'Hard Rock Cafe', 'Landmark Beach'],
};

export interface SynthTxn { id: string; date: string; narration: string; amount: number; type: 'debit' | 'credit'; category: Category }

/** Account shares of the demo persona's spend. The wallet slice is seeded into the ledger, not into Mono. */
export const SHARE: Record<string, number> = { wallet: 0.45, '058': 0.3, '50211': 0.15, '999992': 0.1 };

function iso(y: number, m: number, d: number, h = 12) { return new Date(y, m, d, h, 0, 0).toISOString(); }

/** Split one month's category spend for one account into dated transactions up to `today`. */
export function monthSpend(source: string, today: Date, seed: number, scale = 1): SynthTxn[] {
  const r = rng(seed);
  const y = today.getFullYear(), m = today.getMonth(), days = today.getDate();
  const share = (SHARE[source] ?? 0.12) * scale;
  const out: SynthTxn[] = [];
  for (const [cat, total] of Object.entries(MONTH_SPEND)) {
    let left = Math.round((total * share) / 100) * 100; // whole naira
    const n = Math.max(1, Math.round((left / 100 / 4000)));
    for (let i = 0; i < n && left > 0; i++) {
      const amt = i === n - 1 ? left : Math.round((left / (n - i)) * (0.6 + r() * 0.8) / 100) * 100;
      const a = Math.min(left, Math.max(100_00, amt));
      left -= a;
      const d = 1 + Math.floor(r() * days);
      const list = MERCHANTS[cat];
      out.push({ id: `${source}-${cat}-${i}-${seed}`, date: iso(y, m, d, d === days ? 7 : 8 + Math.floor(r() * 12)), narration: list[Math.floor(r() * list.length)], amount: a, type: 'debit', category: cat as Category });
    }
  }
  return out;
}

export interface SynthBank { code: string; name: string; type: string; balance: number; accountNumber: string; holder: string; extra: (today: Date) => SynthTxn[] }

export const BANKS: SynthBank[] = [
  { code: '058', name: 'GTBank', type: 'Guaranty Trust', balance: 184_500_00, accountNumber: '0123456789', holder: '', extra: (t) => [
    { id: 'gt-salary', date: iso(t.getFullYear(), t.getMonth(), 1, 9), narration: 'SALARY NOV · PAYSTACK', amount: 320_000_00, type: 'credit', category: 'Income' },
    { id: 'gt-dstv', date: iso(t.getFullYear(), t.getMonth(), 3, 10), narration: 'DSTV COMPACT PLUS', amount: 31_200_00, type: 'debit', category: 'Bills' },
  ] },
  { code: '044', name: 'Access Bank', type: 'Access Holdings', balance: 212_000_00, accountNumber: '0691234567', holder: '', extra: () => [] },
  { code: '057', name: 'Zenith Bank', type: 'Zenith', balance: 143_800_00, accountNumber: '2081234567', holder: '', extra: () => [] },
  { code: '50211', name: 'Kuda', type: 'Microfinance', balance: 96_300_00, accountNumber: '2001234567', holder: '', extra: (t) => [
    { id: 'kd-netflix', date: iso(t.getFullYear(), t.getMonth(), 6, 7), narration: 'NETFLIX.COM', amount: 7_000_00, type: 'debit', category: 'Subscriptions' },
    { id: 'kd-spotify', date: iso(t.getFullYear(), t.getMonth(), 9, 7), narration: 'SPOTIFY P1B2C3', amount: 1_900_00, type: 'debit', category: 'Subscriptions' },
  ] },
  { code: '999992', name: 'OPay', type: 'Wallet', balance: 52_400_00, accountNumber: '8031234567', holder: '', extra: (t) => [
    { id: 'op-showmax', date: iso(t.getFullYear(), t.getMonth(), 11, 7), narration: 'SHOWMAX', amount: 4_500_00, type: 'debit', category: 'Subscriptions' },
    { id: 'op-audiomack', date: iso(t.getFullYear(), t.getMonth(), 14, 7), narration: 'AUDIOMACK PREMIUM', amount: 2_700_00, type: 'debit', category: 'Subscriptions' },
  ] },
];

export const bankByCode = (code: string) => BANKS.find((b) => b.code === code);

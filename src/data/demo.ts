// Static content for screens the money engine doesn't model yet (markets, circles, co-ownership,
// archetypes). Copy and figures are taken from the demo screens. Naira, not kobo.

export const STOCKS = [
  { t: 'DANGCEM', n: 'Dangote Cement', p: 485.0, ch: 4.2, cap: '₦8.2Tn', sector: 'Industrials' },
  { t: 'BUACEMENT', n: 'BUA Cement', p: 142.5, ch: 3.8, cap: '₦4.8Tn', sector: 'Industrials' },
  { t: 'GTCO', n: 'GTCO Holdings', p: 58.2, ch: 3.1, cap: '₦1.7Tn', sector: 'Banking' },
  { t: 'MTNN', n: 'MTN Nigeria', p: 268.0, ch: 2.9, cap: '₦5.5Tn', sector: 'Telcos' },
  { t: 'ZENITHBANK', n: 'Zenith Bank', p: 42.15, ch: 2.4, cap: '₦1.3Tn', sector: 'Banking' },
  { t: 'NESTLE', n: 'Nestlé Nigeria', p: 1420.0, ch: 1.9, cap: '₦1.1Tn', sector: 'Consumer' },
  { t: 'AIRTELAFRI', n: 'Airtel Africa', p: 2150.0, ch: 1.4, cap: '₦8.1Tn', sector: 'Telcos' },
  { t: 'SEPLAT', n: 'Seplat Energy', p: 3900.0, ch: -0.6, cap: '₦2.3Tn', sector: 'Oil & gas' },
  { t: 'ACCESSCORP', n: 'Access Holdings', p: 21.4, ch: -1.2, cap: '₦760bn', sector: 'Banking' },
  { t: 'FBNH', n: 'FBN Holdings', p: 26.9, ch: -1.8, cap: '₦965bn', sector: 'Banking' },
  { t: 'UBA', n: 'United Bank for Africa', p: 28.6, ch: -2.1, cap: '₦980bn', sector: 'Banking' },
  { t: 'FLOURMILL', n: 'Flour Mills', p: 61.0, ch: -2.6, cap: '₦250bn', sector: 'Consumer' },
];
export const EARNINGS_SOON = [
  { t: 'ZENITHBANK', when: 'in 3 days', what: 'Q3 results' }, { t: 'DANGCEM', when: 'in 21 days', what: 'Q3 results' }, { t: 'MTNN', when: 'in 26 days', what: 'Q3 results' }, { t: 'GTCO', when: 'in 34 days', what: 'Q3 results' },
];
export const MY_STOCKS = [
  { t: 'DANGCEM', shares: 103, avg: 431.5 }, { t: 'GTCO', shares: 160, avg: 52.0 }, { t: 'ZENITHBANK', shares: 140, avg: 39.0 },
];

export const FUNDS = [
  { n: 'NGX Equity Basket', kind: 'Equities', pct: 60, amt: 36_000, color: '#3C3489', yld: '+11.2% 1y' },
  { n: 'FGN Bond Fund', kind: 'Fixed income', pct: 25, amt: 15_000, color: '#185FA5', yld: '18.5% yield' },
  { n: 'Lotus Halal (Sukuk)', kind: 'Sukuk', pct: 15, amt: 9_000, color: '#B8860B', yld: '14.1% yield' },
];
export const PORTFOLIO = [
  { n: 'Parthian Partners Aggressive Growth', kind: 'Equities', pct: 62, amt: 178_250, ch: 2.4, color: '#27500A' },
  { n: 'FGN Bond Fund', kind: 'Fixed income', pct: 23, amt: 66_125, ch: 0.3, color: '#185FA5' },
  { n: 'Lotus Halal Fixed Income', kind: 'Sukuk', pct: 15, amt: 43_125, ch: -0.2, color: '#B8860B' },
];

export const MEMBERS6 = [
  { n: 'You (Ope)', amt: 180_000, s: 'on track' }, { n: 'Chidi N.', amt: 150_000, s: 'on track' }, { n: 'Funmi B.', amt: 140_000, s: 'on track' },
  { n: 'Kemi E.', amt: 100_000, s: 'on track' }, { n: 'Sola A.', amt: 80_000, s: 'on track' }, { n: 'Tunde A.', amt: 90_000, s: '2 days behind · Nahl eased their pace', warn: true },
];
export const GROUP_GOALS = [
  { id: 'detty', name: 'Detty December Trip', pooled: 740_000, target: 1_200_000, by: 'Dec 1', who: '6 contributing', color: 'var(--coral)', names: ['Ope O', 'Tunde A', 'Chidi N'], extra: 3 },
  { id: 'mum60', name: "Mum's 60th Gift", pooled: 164_000, target: 400_000, by: 'Aug 9', who: '4 siblings', color: 'var(--indigo)', names: ['Ope O', 'Femi O', 'Kemi O'] },
];
export const CIRCLES = [
  { id: 'lagos-devs', name: 'Lagos Devs Ajo', amt: 20_000, per: 'week', members: 8, payout: 160_000, pos: 4, payoutDate: 'Apr 12', health: 'Healthy', cycle: 4, cycles: 8 },
];
export const MARKET = [
  { id: 'yaba', name: 'Yaba Traders Esusu', ontime: '94% on-time', line: '₦50k / week · 10 members · escrow-backed', spots: '2 spots open', icon: 'hex', tone: 'amber' },
  { id: 'lekki', name: 'Lekki Mums Savings', ontime: '100% on-time', line: '₦25k / month · 12 members', spots: '1 spot open', icon: 'heart', tone: 'coral' },
  { id: 'detty26', name: 'Detty December 2026', ontime: 'New group', line: 'Group goal · ₦2M target · 9 in', spots: 'Open to join', icon: 'arrowUp', tone: 'purple' },
];
export const CLUBS = [
  { id: 'ngx-blue', name: 'NGX Blue-Chip Club', style: 'Dividend-focused · monthly', ytd: 8.4, pooled: 2_140_000, members: 6, mix: [[50, '#3C3489'], [30, '#185FA5'], [20, '#0D7A5F']] as [number, string][], legend: ['Equities', 'Growth Fund', 'Cash'] },
  { id: 'tech-telcos', name: 'Tech & Telcos', style: 'Growth · higher risk', ytd: 12.1, pooled: 860_000, members: 4, mix: [[80, '#3C3489'], [20, '#0D7A5F']] as [number, string][], legend: ['Equities', 'Cash'] },
];
export const ASSETS = [
  { id: 'epe', name: 'Epe Farmland Plot', share: '1/4', value: 450_000, total: 1_800_000, line: 'Co-owned with 3 others · +6% this yr', detail: '2 acres · cassava lease · Lagos', icon: 'house', tone: 'teal', bg: 'var(--t-teal)', income: 62_000, owners: ['You (Ope)', 'Musa I.', 'Ngozi A.', 'Sade O.'], instal: 37_500 },
  { id: 'generator', name: 'Estate Generator', share: '1/8', value: 120_000, total: 960_000, line: '8 households · shared running cost', detail: '150 kVA · Lekki Phase 1 estate', icon: 'bolt', tone: 'amber', bg: 'var(--t-amber)', income: 0, owners: ['You (Ope)', 'Bisi O.', 'Kunle A.', 'Ifeoma D.', 'Tayo B.', 'Musa I.', 'Ada E.', 'Femi K.'], instal: 15_000 },
];

export const MILESTONES = [
  { t: 'First month all goals on track', d: 'Jun 2026', b: 'Spend, save and invest all green in the same month for the first time. Quiet, but it means your system finally holds on its own.', icon: 'check', tone: 'amber' },
  { t: 'Emergency fund reached full', d: 'May 2026', b: 'Three full months of expenses, untouchable. The thing that used to keep you up at night is now just handled.', chip: '₦450,000 held', icon: 'lock', tone: 'teal' },
  { t: 'Survived a hard month, floor intact', d: 'Mar 2026', b: 'A car repair and a medical bill in the same fortnight, and you covered both without breaching your Safety Floor. That is resilience, not luck.', icon: 'shield', tone: 'teal' },
  { t: 'Crossed ₦1,000,000 net worth', d: 'Feb 2026', b: 'Your first million. Eight months of small, boring, consistent moves compounding into something that no longer feels small.', chip: '₦1,000,000', icon: 'invest', tone: 'purple' },
  { t: 'First investment', d: 'Nov 2025', b: 'You put money to work for the first time, a modest start in the Parthian Partners fund. The day saving became building.', chip: '₦40,000 → Parthian Partners', icon: 'arrowUp', tone: 'blue' },
  { t: 'First ₦100,000 saved', d: 'Aug 2025', b: 'The hardest hundred thousand. Proof to yourself that you could keep more than you spend.', chip: '₦100,000', icon: 'target', tone: 'blue' },
  { t: 'You joined Savvy Bee', d: 'Jun 2025', b: 'Net worth near zero, one month from trouble. The day you decided the next year would look different.', icon: 'star', tone: 'coral' },
];

export const TWINS = [
  { id: 'millionaire', name: 'The quiet millionaire', line: '32, Lagos · ₦50M net worth · travels 4x/yr · no debt', icon: 'invest', tone: 'purple', target: '₦50M', need: 120, gap: 35,
    note: 'To hit ₦50M by 32, you need ₦120k/month momentum by month 24. You\'re at ₦85k. The gap is your invest allocation: it\'s at 18% where it needs to be 25%.',
    path: [['Months 1–6', '+₦35k', 'Hold steady: save ₦25k/mo, invest ₦10k/mo. Build the habit and let the emergency fund finish topping up.'], ['Months 7–18', '+₦65k', 'After a 15% raise, redirect 60% of it to investing. Your invest allocation climbs from 18% toward 25%.'], ['Months 19–36', '+₦120k', 'Compounding starts doing real work. Rebalance yearly; keep lifestyle creep under 30% of each raise.'], ['Months 37–48', '+₦160k', 'Net worth crosses ₦20M. The path to ₦50M is now mostly time and discipline.']] },
  { id: 'builder', name: 'The builder', line: '28 · ₦15M-revenue business · saving for a first home', icon: 'house', tone: 'teal', target: '₦18M', need: 95, gap: 10,
    note: 'To match the builder, you need ₦95k/month momentum and a separate business runway. The gap is income concentration: they diversified into a side venture by month 12; you haven\'t yet.',
    path: [['Months 1–6', '+₦40k', 'Keep your job, save aggressively, and seed ₦150k as startup capital for a small side venture.'], ['Months 7–18', '+₦70k', 'Launch the side venture. Reinvest its first profits, keep personal saving flat so business and home goals both grow.'], ['Months 19–30', '+₦95k', 'Side income covers your house-goal contributions. Your salary is now free for investing.'], ['Months 31–48', '+₦130k', 'First-home deposit lands. The business has its own runway.']] },
  { id: 'workoptional', name: 'The work-optional one', line: '40 · ₦80M invested · lives off yield · 6 months off/yr', icon: 'sabb', tone: 'blue', target: '₦80M', need: 150, gap: 65,
    note: 'Work-optional by 40 needs ₦150k/month momentum sustained and a yield-first portfolio. Your gap is time horizon: you\'re investing for growth, not yet for income. Both, eventually.',
    path: [['Months 1–9', '+₦45k', 'Max your tax-advantaged saving, keep costs flat, and route every raise straight to investing.'], ['Months 10–24', '+₦90k', 'Tilt 70% of new money into broad index + dividend funds. Let the income sleeve start to grow.'], ['Months 25–48', '+₦150k', 'Yield covers one month of expenses a year, then two. Work becomes a choice in stages.']] },
];

export const SCENARIOS = [
  { id: 'lagos', name: 'Relocate to Lagos', sub: 'Higher rent, higher income', icon: 'house', tone: 'blue', color: 'var(--blue)', drift: 1.05,
    summary: 'Lagos lifts income ~25% but rent ~40%. Net momentum edges up ₦4k/mo once you settle. The first three months are tight, so Nahl widens your Safety Floor to cover the move.',
    stats: [['+25%', 'income', 'var(--teal)'], ['+40%', 'rent', 'var(--amber)'], ['+₦4k', 'net momentum', 'var(--teal)']],
    reroute: 'For the move, Nahl temporarily raises your Safety Floor to two months\' rent and pauses aggressive investing until your first Lagos payday clears.' },
  { id: 'job', name: 'I might lose my job', sub: 'Stress-test your resilience', icon: 'alert', tone: 'red', color: 'var(--red)', drift: -0.05,
    summary: 'If income stops, save and invest pause automatically. Your emergency fund covers 8.3 months, comfortably safe. Your house goal delays about 6 months, then resumes. Here\'s the reroute.',
    stats: [['8.3 mo', 'emergency runway', 'var(--teal)'], ['+6 mo', 'house goal delay', 'var(--amber)'], ['Above', 'safety floor held', 'var(--teal)']],
    reroute: 'Nahl pauses all contributions, freezes your invest auto-buy, and draws living costs from the emergency buffer first, never the floor. The moment income returns, your old plan switches back on automatically.' },
  { id: 'married', name: 'Getting married', sub: 'A big planned outflow', icon: 'heart', tone: 'coral', color: 'var(--coral)', drift: 0.85,
    summary: 'A ₦1.2M wedding over the next 8 months. Nahl ring-fences it as its own goal so it never touches your emergency fund. Momentum dips ₦12k/mo during the save-up, then fully recovers.',
    stats: [['₦1.2M', 'wedding goal', 'var(--red)'], ['−₦12k', 'momentum (temp)', 'var(--amber)'], ['Intact', 'emergency fund', 'var(--teal)']],
    reroute: 'The wedding becomes a separate, dated goal. Contributions come from spendable surplus only, your floor and emergency fund stay sealed off the entire time.' },
  { id: 'naira', name: 'Naira softens 10%', sub: 'Currency shock, hedged', icon: 'dollar', tone: 'amber', color: 'var(--amber)', drift: 1.08,
    summary: 'A 10% naira slide. Your USD + gold hedge gains ₦450k in naira terms; local invest yield dips about 2%. Net effect across the next two years: +₦120k, with the tradeoff shown.',
    stats: [['+₦450k', 'hedge gain (FX)', 'var(--teal)'], ['−2%', 'local yield dip', 'var(--red)'], ['+₦120k', 'net 24-mo effect', 'var(--teal)']],
    reroute: 'Your hedge did its job. Nahl suggests holding the USD + gold position steady rather than chasing the move, and rebalancing only if FX exposure climbs past 30% of your portfolio.' },
  { id: 'raise', name: 'I get a 20% raise', sub: 'Extra ₦64k/mo to allocate', icon: 'invest', tone: 'purple', color: 'var(--indigo)', drift: 1.4, fork: true,
    summary: 'Your 20% raise adds ₦64k/month. Pushed toward investing, momentum jumps to +₦150k/mo and your ₦10M goal unlocks 36 months earlier.',
    stats: [['+₦150k', 'monthly momentum', 'var(--teal)'], ['36 mo', 'goal unlocked sooner', 'var(--ink)'], ['₦5.00M', 'net worth in 24mo', 'var(--ink)']],
    reroute: '' },
  { id: 'sabbatical', name: 'Take a sabbatical', sub: 'A year off, planned', icon: 'sabb', tone: 'teal', color: 'var(--teal)', drift: 0.02,
    summary: 'A 12-month sabbatical next year. Nahl front-loads saving now so you can draw ₦180k/mo through the year off without breaching your floor. House goal pauses, then resumes.',
    stats: [['₦2.2M', 'pre-saved buffer', 'var(--teal)'], ['12 mo', 'covered runway', 'var(--ink)'], ['Paused', 'house goal', 'var(--amber)']],
    reroute: 'Starting now, Nahl redirects 70% of your momentum into a dedicated sabbatical fund. Once it hits ₦2.2M you\'re cleared to go, and the floor is never touched.' },
];

export const FORECAST_GOALS = [
  { id: 'laptop', name: 'Laptop', target: 100_000, by: '30 Sep', status: 'late', late: '12 days late', reach: 82_000, miss: 18_000, dot: 'var(--red)' },
  { id: 'japa', name: 'Japa / Travel', target: 500_000, by: '31 Dec', status: 'late', late: '3 weeks late', reach: 430_000, miss: 70_000, dot: 'var(--red)' },
  { id: 'emergency', name: 'Emergency', target: 100_000, by: '15 Aug', status: 'ok', late: '3 weeks early', reach: 100_000, miss: 0, dot: 'var(--teal)' },
  { id: 'rent', name: 'Rent', target: 200_000, by: '28 Feb', status: 'ok', late: 'On track', reach: 200_000, miss: 0, dot: 'var(--teal)' },
];

export const NEWS = [
  { src: 'NAIRAMETRICS', h: 'Dangote Cement rallies as investors rotate into industrials outlook', t: '2h ago', c: 'var(--t-amber)' },
  { src: 'BUSINESSDAY', h: 'Q3 earnings beat expectations as Dangote Cement margins expand', t: '5h ago', c: 'var(--t-blue)' },
  { src: 'REUTERS', h: 'Dangote Cement analysts lift price target to ₦540', t: '1d ago', c: 'var(--t-teal)' },
  { src: 'THE CABLE', h: 'Dangote Cement declares 5.2% dividend yield for the year', t: '2d ago', c: 'var(--t-purple)' },
];

export const AUDIT_LOG = [
  { t: 'You contributed', s: 'Cycle 4 · Apr 5, 09:12', a: '+₦20,000', icon: 'arrowDown', tone: 'teal' },
  { t: 'Chidi N. contributed', s: 'Cycle 4 · Apr 5, 08:40', a: '+₦20,000', icon: 'arrowDown', tone: 'teal' },
  { t: 'Payout released to Bola K.', s: 'Cycle 3 · Mar 29, 12:00', a: '−₦160,000', icon: 'arrowUp', tone: 'amber' },
  { t: 'Escrow buffer topped up', s: 'Cycle 3 · Mar 29, 12:00', a: '+₦8,000', icon: 'shield', tone: 'blue' },
  { t: 'You contributed', s: 'Cycle 3 · Mar 22, 09:05', a: '+₦20,000', icon: 'arrowDown', tone: 'teal' },
  { t: 'Payout released to Ifeoma D.', s: 'Cycle 2 · Mar 15, 12:00', a: '−₦160,000', icon: 'arrowUp', tone: 'amber' },
];

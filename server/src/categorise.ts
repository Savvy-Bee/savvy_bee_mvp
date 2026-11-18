// Our own categoriser for linked-bank transactions (Mono charges per call for theirs).
// Mirrors the categories in ../src/rails/synth.ts. Replace with a proper model later; keep the output shape.
const RULES: [RegExp, string][] = [
  [/SALARY|PAYROLL/i, 'Income'],
  [/CHOWDECK|GLOVO|JUMIA FOOD|KFC|CHICKEN REP|DOMINO|RESTAURANT|EATERY/i, 'Food delivery'],
  [/UBER|BOLT|INDRIVE|LAGRIDE|FUEL|TOTAL ENERG|MOBIL/i, 'Transport'],
  [/MTN|AIRTEL|GLO|9MOBILE|DATA|AIRTIME/i, 'Data'],
  [/IKEDC|EKEDC|AEDC|PHED|DSTV|GOTV|STARTIMES|LAWMA|WATER/i, 'Utilities'],
  [/NETFLIX|SPOTIFY|APPLE\.COM|SHOWMAX|PRIME VIDEO|CINEMA|FILMHOUSE/i, 'Entertainment'],
  [/SAVVY BEE|OWN ACCOUNT|SELF/i, 'Transfers'],
];
export function categorise(narration: string, type: 'debit' | 'credit') {
  for (const [re, cat] of RULES) if (re.test(narration)) return { category: cat, internal: cat === 'Transfers' };
  return { category: type === 'credit' ? 'Income' : 'Shopping', internal: false };
}

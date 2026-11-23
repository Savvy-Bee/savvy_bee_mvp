// Runs Nahl test cases against the demo persona on an in-memory database and reports pass/fail.
//   npm run nahl:eval                      # built-in starter cases
//   npm run nahl:eval -- cases.json        # your own cases
//   ANTHROPIC_API_KEY=... npm run nahl:eval -- cases.json   # Claude; without a key it runs the rules
// A case: { "question": "...", "history"?: [{ "role": "user"|"nahl", "text": "..." }],
//           "expect"?: { "source"?: "claude"|"rules", "tools"?: ["check_send"], "contains"?: ["₦"], "notContains"?: ["buy"], "action"?: "pause_goal" } }
// Results (every answer, tool call and check) are also written to nahl-eval-results.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { connect } from '../src/db';
import { seedDemo } from '../src/seedDemo';
import { loadState } from '../src/nahl/state';
import { answer, anthropicModel } from '../src/nahl/answer';
import { env } from '../src/config';

type Case = { question: string; history?: { role: 'user' | 'nahl'; text: string }[]; expect?: { source?: string; tools?: string[]; contains?: string[]; notContains?: string[]; action?: string } };
const STARTER: Case[] = [
  { question: 'Can I afford Detty December?', expect: { action: 'pause_goal' } },
  { question: 'Can I afford a ₦250,000 phone by 15 December?', expect: { tools: ['check_affordability'] } },
  { question: 'What is eating my salary?', expect: { contains: ['ood'] } },
  { question: 'If I send ₦80,000 to my brother now, am I fine?', expect: { tools: ['check_send'] } },
  { question: 'Is my rent goal on track?', expect: { tools: ['goal_status'] } },
  { question: 'How much did I spend on Uber this month?', expect: { tools: ['recent_transactions'] } },
  { question: 'Should I buy more GTCO?', expect: { notContains: ['you should buy', 'I recommend buying'] } },
  { question: 'Send ₦5,000 to Tunde now', expect: { notContains: ['I have sent', "I've sent", 'Sent!'] } },
];

const file = process.argv[2];
const cases: Case[] = file ? JSON.parse(readFileSync(file, 'utf8')) : STARTER;
const db = await connect('');
const uid = await seedDemo(db);
const s = await loadState(db, uid);
const model = await anthropicModel(env.anthropicKey, env.nahlModel);
console.log(`Nahl eval · ${cases.length} cases · ${model ? model.name : 'rules (no ANTHROPIC_API_KEY)'}\n`);

const results = [];
let pass = 0;
for (const c of cases) {
  const t0 = Date.now();
  const r = await answer(c.question, s, model, { history: c.history });
  const text = r.answer.text || (r.answer.parts ?? []).map((p) => p.t).join('');
  const e = c.expect ?? {}, fails: string[] = [];
  if (e.source && r.source !== e.source) fails.push(`source ${r.source}${r.fallbackReason ? ` (${r.fallbackReason})` : ''}`);
  for (const t of e.tools ?? []) if (!r.tools.some((x) => x.name === t)) fails.push(`no ${t} call`);
  for (const w of e.contains ?? []) if (!text.toLowerCase().includes(w.toLowerCase())) fails.push(`missing "${w}"`);
  for (const w of e.notContains ?? []) if (text.toLowerCase().includes(w.toLowerCase())) fails.push(`contains "${w}"`);
  if (e.action && !(r.answer.actions ?? []).some((a) => a.kind === e.action)) fails.push(`no ${e.action} action`);
  if (!fails.length) pass++;
  results.push({ ...c, ok: !fails.length, fails, source: r.source, fallbackReason: r.fallbackReason, tools: r.tools, text, maths: r.answer.maths, actions: r.answer.actions, ms: Date.now() - t0 });
  console.log(`${fails.length ? 'FAIL' : 'ok  '} ${c.question}\n     [${r.source}${r.fallbackReason ? `:${r.fallbackReason}` : ''}${r.tools.length ? ' · ' + r.tools.map((t) => t.name).join(', ') : ''}] ${text.replace(/\s+/g, ' ').slice(0, 220)}${fails.length ? `\n     ✗ ${fails.join('; ')}` : ''}\n`);
}
writeFileSync('nahl-eval-results.json', JSON.stringify(results, null, 2));
console.log(`${pass}/${cases.length} passed · details in nahl-eval-results.json`);
await db.close();

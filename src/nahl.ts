// Nahl: deterministic answers built from the engine. The maths comes first; words wrap it.
// An LLM can rephrase these later, but every figure comes from here.
import type { State } from './model';
import { fmt, naira, positions, monthStats, safeToSpend, subsSummary, goalEta, ordinal, dueBeforePayday } from './engine';

export interface NahlAction { label: string; kind: 'pause_goal' | 'cancel_subs' | 'open'; goalId?: string; cycles?: number; route?: string }
export interface NahlAnswer { text: string; parts?: { t: string; tone?: 'red' | 'green' | 'bold' }[]; maths?: [string, string][]; actions?: NahlAction[] }

export const CHIPS = ['Can I afford Detty December?', 'What is eating my salary?', 'Is my rent goal on track?', 'Should I buy more GTCO?'];

const amountIn = (q: string) => { const m = q.replace(/,/g, '').match(/(?:₦|n|ngn)\s?(\d+(?:\.\d+)?)\s?(k|m)?/i) ?? q.replace(/,/g, '').match(/(\d{4,})/); if (!m) return null; const n = parseFloat(m[1]) * (m[2]?.toLowerCase() === 'k' ? 1e3 : m[2]?.toLowerCase() === 'm' ? 1e6 : 1); return naira(n); };

export function ask(q: string, s: State, now = new Date()): NahlAnswer {
  const t = q.toLowerCase();
  if (/detty|december|afford|can i (buy|spend)/.test(t)) return afford(q, s, now);
  if (/eating|salary|where.*(money|go)|spend(ing)? (on|most)/.test(t)) return eating(s, now);
  if (/rent|goal|on track|capsule/.test(t)) return rent(s, now);
  if (/buy|sell|stock|gtco|dangote|invest|share/.test(t)) return invest(s);
  if (/safe|how much can/.test(t)) return safe(s, now);
  if (/subscri|netflix|showmax|cancel/.test(t)) return subsAns(s);
  if (/floor/.test(t)) return { text: `Your Safety Floor is ${fmt(s.user.floor)}. Nothing I propose takes your wallet below it after bills. You can change it in Settings.` };
  const p = positions(s);
  return { text: `Here is where you stand: ${fmt(p.total)} across everything, ${fmt(safeToSpend(s, now).value)} safe to spend after bills and your floor. Ask me about a purchase, a goal, your bills or your subscriptions.` };
}

function afford(q: string, s: State, now: Date): NahlAnswer {
  const cost = amountIn(q) ?? naira(1_100_000); // assumed: flights to Accra, Afronation, owambe
  const assumed = !amountIn(q);
  const target = new Date(now.getFullYear(), 11, 20);
  const days = Math.max(1, Math.round((target.getTime() - now.getTime()) / 86400_000));
  const p = positions(s);
  const spendable = p.wallet + p.external;
  const m = monthStats(s, now);
  const pace = Math.round(m.spent / Math.max(1, now.getDate()));
  const everyday = pace * days;
  const paydays = now.getMonth() === 11 ? (now.getDate() < s.payday && s.payday <= 20 ? 1 : 0) : 1;
  const salary = m.inflow * paydays;
  const due = dueBeforePayday(s, now).reduce((a, c) => a + c.amount, 0);
  const decBills = s.commitments.filter((c) => c.day <= 20).reduce((a, c) => a + c.amount, 0);
  const land = spendable + salary - due - decBills - everyday - cost;
  const floor = s.user.floor;
  const maths: [string, string][] = [
    ['Spendable now (wallet + linked)', fmt(spendable)], ['Salary before 20 Dec', fmt(salary, { sign: true })],
    ['Bills and transfers due', fmt(-(due + decBills))], [`Everyday spend at ${fmt(pace)}/day`, fmt(-everyday)],
    [`Detty December${assumed ? ' (assumed)' : ''}`, fmt(-cost)], ['You land on 20 Dec at', fmt(land)], ['Safety Floor', fmt(floor)],
  ];
  if (land >= floor) return { text: `Yes. You land at ${fmt(land)} on 20 December, ${fmt(land - floor)} above your Safety Floor.${assumed ? ` I assumed ${fmt(cost)}; tell me your number.` : ''}`, maths, actions: [] };
  const rentGoal = s.goals.find((g) => g.monthly > 0 && /rent/i.test(g.name)) ?? s.goals.filter((g) => g.monthly > 0).sort((a, b) => b.monthly - a.monthly)[0];
  if (rentGoal) {
    const cycles = Math.min(3, Math.ceil((floor - land) / rentGoal.monthly));
    const freed = rentGoal.monthly * cycles;
    if (land + freed >= floor) {
      const late = goalEta({ ...rentGoal, pausedCycles: cycles }, now).months - goalEta(rentGoal, now).months;
      maths.push([`Pause ${rentGoal.name} × ${cycles}`, fmt(freed, { sign: true })], ['You land instead at', fmt(land + freed)]);
      return {
        text: '',
        parts: [{ t: 'Yes, with one change. ' }, { t: `Your Safety Floor holds at ${fmt(land + freed)}` }, { t: ` if you pause the ${fmt(rentGoal.monthly)} monthly transfer to ${rentGoal.name} for ${cycles === 1 ? 'one cycle' : cycles === 2 ? 'two cycles' : 'three cycles'}. ${rentGoal.name} stays on course, you land about ${late} month${late === 1 ? '' : 's'} late on the goal, not short on a bill.${assumed ? ` (I assumed ${fmt(cost)}.)` : ''}` }],
        maths, actions: [{ label: 'Pause the transfer', kind: 'pause_goal', goalId: rentGoal.id, cycles }],
      };
    }
  }
  return { text: `Not without breaking your floor. You would land at ${fmt(land)} on 20 December, ${fmt(floor - land)} under your ${fmt(floor)} Safety Floor. Trim the plan by ${fmt(floor - land)} or move the date.`, maths };
}

function eating(s: State, now: Date): NahlAnswer {
  const m = monthStats(s, now);
  const top = [...m.rails].sort((a, b) => b.spent - a.spent).slice(0, 3);
  const sub = subsSummary(s);
  const over = m.over[0];
  return {
    text: '',
    parts: [
      { t: `This month: ${fmt(m.spent)} on everyday spending. Biggest: ` },
      { t: top.map((r) => `${r.cat} ${fmt(r.spent)}`).join(', ') + '. ' },
      ...(over ? [{ t: `You are ${fmt(over.spent - over.limit)} over on ${over.cat.toLowerCase()}`, tone: 'red' as const }, { t: ' but under everywhere else. ' }] : [{ t: 'Every rail is inside budget. ' }]),
      ...(sub.unusedMonthly ? [{ t: `Biggest opportunity: ${fmt(sub.unusedMonthly)}/mo in subscriptions you have not opened in a month.`, tone: 'bold' as const }] : []),
    ],
    maths: m.rails.map((r) => [r.cat, `${fmt(r.spent)} of ${fmt(r.limit)}`] as [string, string]),
    actions: sub.unused.length ? [{ label: `Cancel ${sub.unused.map((x) => x.name).join(' and ')}`, kind: 'cancel_subs' }] : [],
  };
}

function rent(s: State, now: Date): NahlAnswer {
  const g = s.goals.find((x) => /rent/i.test(x.name)) ?? s.goals[0];
  if (!g) return { text: 'You have no goals yet. Open a capsule in Save and I will track it.' };
  const eta = goalEta(g, now);
  const due = g.due ? new Date(g.due) : null;
  const pct = Math.round((g.saved / g.target) * 100);
  if (!g.monthly) return { text: `${g.name} is ${pct}% funded (${fmt(g.saved)} of ${fmt(g.target)}) with no auto-save set. Add a rule and I will give you a date.` };
  const etaStr = eta.date ? eta.date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'never';
  const onTrack = !due || (eta.date && eta.date <= due);
  const needed = due ? Math.ceil((g.target - g.saved) / Math.max(1, monthsBetween(now, due))) : 0;
  return {
    text: onTrack
      ? `On track. ${g.name} is ${pct}% funded. At ${fmt(g.monthly)} on the ${ordinal(g.day)} you hit ${fmt(g.target)} by ${etaStr}${due ? `, before it is due in ${due.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}` : ''}.`
      : `Behind. At ${fmt(g.monthly)} a month you reach ${fmt(g.target)} in ${etaStr}, after it is due. You need ${fmt(needed)} a month from now to land on time.`,
    maths: [['Saved', fmt(g.saved)], ['Target', fmt(g.target)], ['Monthly', fmt(g.monthly)], ['Paused cycles', String(g.pausedCycles)], ['Months to go', String(eta.months)]],
  };
}
const monthsBetween = (a: Date, b: Date) => Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth());

function invest(s: State): NahlAnswer {
  const h = s.holdings.find((x) => x.ticker === 'GTCO');
  const p = positions(s);
  return {
    text: `I don't tell you what to buy. What I can tell you: ${h ? `you hold ${h.units} GTCO, worth ${fmt(Math.round(h.units * h.price))}, which is ${Math.round((h.units * h.price * 100) / Math.max(1, p.invested))}% of your portfolio.` : 'you hold no GTCO.'} Any buy comes out of your wallet, so it lowers safe-to-spend one for one. Want me to check a specific amount against your floor?`,
  };
}

function safe(s: State, now: Date): NahlAnswer {
  const x = safeToSpend(s, now);
  return { text: `${fmt(x.value)} is safe to spend. That is your wallet (${fmt(x.wallet)}) minus ${fmt(x.bills)} due before payday and your ${fmt(x.floor)} floor.`, maths: [['Wallet', fmt(x.wallet)], ...x.due.map((c) => [`${c.name} · ${ordinal(c.day)}`, fmt(-c.amount)] as [string, string]), ['Safety Floor', fmt(-x.floor)], ['Safe to spend', fmt(x.value)]] };
}

function subsAns(s: State): NahlAnswer {
  const x = subsSummary(s);
  if (!x.live.length) return { text: 'I have not spotted any subscriptions yet. Link the bank or card you pay them from.' };
  return { text: `You pay ${fmt(x.monthly)} a month across ${x.live.length} subscriptions. ${x.unused.length ? `${x.unused.map((u) => u.name).join(' and ')} have not been opened in over a month: cancelling saves ${fmt(x.unusedMonthly * 12)} a year.` : 'You use all of them.'}`, actions: x.unused.length ? [{ label: 'Cancel unused', kind: 'cancel_subs' }] : [] };
}

// Nahl's tools. Claude never does money maths: it calls these, and each one runs the app's engine
// (../../../src/engine.ts) over the user's real data. Every figure leaves here already formatted (₦12,345),
// and the answer is rejected if it uses a ₦ figure that no tool returned (see answer.ts).
import type { State } from '../../../src/model';
import type { NahlAction } from '../../../src/nahl';
import { fmt, naira, positions, safeToSpend, monthStats, subsSummary, goalEta, affordBy, consequence, limitLeft, tierOf, feed, ordinal } from '../../../src/engine';
import { TIERS, TRANSFER_FEE } from '../config';

export interface ToolResult { data: Record<string, unknown>; maths?: [string, string][]; actions?: NahlAction[] }

type Schema = { type: 'object'; properties: Record<string, unknown>; required?: string[] };
export interface ToolDef { name: string; description: string; input_schema: Schema }

export const TOOLS: ToolDef[] = [
  { name: 'overview', description: 'Where the user stands right now: total across wallet, linked banks, goals and investments; safe-to-spend after bills due before payday and the Safety Floor; KYC tier and today\'s send limit. Call this for general "how am I doing" questions.', input_schema: { type: 'object', properties: {} } },
  { name: 'check_affordability', description: 'Whether the user can spend an amount by a date and stay above their Safety Floor, counting paydays, bills and goal transfers due, and everyday spend at this month\'s pace. If not, says which goal transfer pause would cover it. Use for "can I afford", trips, purchases, big plans.', input_schema: { type: 'object', properties: { amount_naira: { type: 'number', description: 'Cost in naira. Ask the user if they gave none.' }, by_date: { type: 'string', description: 'YYYY-MM-DD when the money is needed. Default: today.' }, label: { type: 'string', description: 'Short name for the plan, e.g. "Accra trip"' } }, required: ['amount_naira'] } },
  { name: 'check_send', description: 'What sending an amount out of the Savvy Bee wallet right now does: transfer fee, wallet after, safe-to-spend after, whether it breaks the Safety Floor or leaves bills unpaid, and whether it fits today\'s CBN tier limit. Use before any send / transfer / pay-someone question.', input_schema: { type: 'object', properties: { amount_naira: { type: 'number' } }, required: ['amount_naira'] } },
  { name: 'spending_breakdown', description: 'This month\'s everyday spending by budget category against the user\'s budgets, overspends, income landed, and unused subscriptions. Use for "where is my money going", "what is eating my salary", budget questions.', input_schema: { type: 'object', properties: {} } },
  { name: 'recent_transactions', description: 'Recent transactions across the wallet and linked banks, newest first. Filter by category or a word in the narration (e.g. "uber", "bolt", "dstv").', input_schema: { type: 'object', properties: { category: { type: 'string' }, search: { type: 'string' }, limit: { type: 'number', description: 'Max 20, default 10' } } } },
  { name: 'goal_status', description: 'Savings goals (capsules): saved, target, monthly auto-save, when each lands and whether it is on track for its due date.', input_schema: { type: 'object', properties: { name: { type: 'string', description: 'Optional goal name to focus on' } } } },
  { name: 'subscriptions', description: 'Live subscriptions, monthly total, and the ones not opened in 30+ days with the yearly saving from cancelling them.', input_schema: { type: 'object', properties: {} } },
];

const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const parseDate = (v: unknown, now: Date) => { const d = typeof v === 'string' ? new Date(v + (v.length === 10 ? 'T12:00:00' : '')) : null; return d && !isNaN(d.getTime()) && d >= now ? d : now; };
const amount = (v: unknown) => { const n = Number(v); if (!Number.isFinite(n) || n <= 0) throw new Error('amount_naira must be a positive number'); return naira(n); };

export function runTool(name: string, input: Record<string, unknown>, s: State, now = new Date()): ToolResult {
  switch (name) {
    case 'overview': {
      const p = positions(s), x = safeToSpend(s, now), t = tierOf(s.user);
      return {
        data: {
          total: fmt(p.total), wallet: fmt(p.wallet), linked_banks: s.accounts.map((a) => ({ bank: a.name, balance: fmt(a.balance), status: a.status })),
          goals: fmt(p.saved), investments: fmt(p.invested), safe_to_spend: fmt(x.value), safety_floor: fmt(x.floor),
          due_before_payday: x.due.map((c) => ({ name: c.name, amount: fmt(c.amount), day: ordinal(c.day) })), payday: ordinal(s.payday),
          has_wallet: !!s.wallet, tier: TIERS[t].name, send_limit_left_today: fmt(limitLeft(s, now)),
        },
        maths: [['Wallet', fmt(x.wallet)], ['Due before payday', fmt(-x.bills)], ['Safety Floor', fmt(-x.floor)], ['Safe to spend', fmt(x.value)]],
      };
    }
    case 'check_affordability': {
      const cost = amount(input.amount_naira), by = parseDate(input.by_date, now), label = String(input.label ?? 'This plan').slice(0, 40);
      const a = affordBy(s, cost, by, now);
      const maths: [string, string][] = [
        ['Spendable now (wallet + linked)', fmt(a.spendable)], [`Salary × ${a.paydays}`, fmt(a.salary, { sign: true })],
        ['Bills and transfers due', fmt(-a.bills)], [`Everyday spend at ${fmt(a.pace)}/day × ${a.days} days`, fmt(-a.everyday)],
        [label, fmt(-cost)], [`You land on ${day(by)} at`, fmt(a.land)], ['Safety Floor', fmt(a.floor)],
      ];
      const data: Record<string, unknown> = { affordable: a.ok, by: day(by), lands_at: fmt(a.land), safety_floor: fmt(a.floor), above_floor_by: a.ok ? fmt(a.land - a.floor) : undefined, short_by: a.ok ? undefined : fmt(a.shortBy), salary_paydays_counted: a.paydays, bills_due: a.due.map((c) => ({ ...c, amount: fmt(c.amount) })), everyday_pace_per_day: fmt(a.pace) };
      if (a.ok) return { data, maths };
      // One lever, same as the app: pause the biggest goal transfer for up to 3 cycles.
      const g = s.goals.filter((x) => x.monthly > 0 && !x.pausedCycles).sort((x, y) => y.monthly - x.monthly)[0];
      if (g) {
        const cycles = Math.ceil(a.shortBy / g.monthly);
        if (cycles <= 3) {
          const late = goalEta({ ...g, pausedCycles: cycles }, now).months - goalEta(g, now).months;
          maths.push([`Pause ${g.name} × ${cycles}`, fmt(g.monthly * cycles, { sign: true })], ['You land instead at', fmt(a.land + g.monthly * cycles)]);
          data.lever = { pause_goal: g.name, monthly: fmt(g.monthly), cycles, frees: fmt(g.monthly * cycles), lands_instead_at: fmt(a.land + g.monthly * cycles), goal_months_late: late };
          return { data, maths, actions: [{ label: `Pause ${g.name} transfer`, kind: 'pause_goal', goalId: g.id, cycles }] };
        }
      }
      data.lever = null;
      return { data, maths };
    }
    case 'check_send': {
      const amt = amount(input.amount_naira), fee = TRANSFER_FEE(amt), c = consequence(s, amt + fee, now), left = limitLeft(s, now);
      return {
        data: {
          has_wallet: !!s.wallet, amount: fmt(amt), fee: fmt(fee), wallet_after: fmt(c.after), safe_to_spend_after: fmt(c.safeAfter),
          breaks_safety_floor: c.breachesFloor, insufficient_funds: c.short, bills_at_risk: c.billsAtRisk.map((b) => ({ name: b.name, amount: fmt(b.amount), day: ordinal(b.day) })),
          within_daily_limit: amt <= left, send_limit_left_today: fmt(left), tier: TIERS[tierOf(s.user)].name,
        },
        maths: [['Send', fmt(-amt)], ['Fee', fmt(-fee)], ['Wallet after', fmt(c.after)], ['Safe to spend after', fmt(c.safeAfter)]],
      };
    }
    case 'spending_breakdown': {
      const m = monthStats(s, now), sub = subsSummary(s);
      return {
        data: {
          month: now.toLocaleString('en-GB', { month: 'long', year: 'numeric' }), spent: fmt(m.spent), budget: fmt(m.budget), under_budget_by: fmt(m.under), income_landed: fmt(m.inflow), days_left: m.daysLeft,
          categories: [...m.rails].sort((a, b) => b.spent - a.spent).map((r) => ({ category: r.cat, spent: fmt(r.spent), budget: fmt(r.limit), over_by: r.spent > r.limit ? fmt(r.spent - r.limit) : undefined })),
          unused_subscriptions: sub.unused.map((u) => ({ name: u.name, monthly: fmt(u.amount), days_since_opened: u.lastOpenedDays })), unused_subscriptions_monthly: fmt(sub.unusedMonthly),
        },
        maths: m.rails.map((r) => [r.cat, `${fmt(r.spent)} of ${fmt(r.limit)}`] as [string, string]),
        actions: sub.unused.length ? [{ label: `Cancel ${sub.unused.map((x) => x.name).join(' and ')}`, kind: 'cancel_subs' }] : [],
      };
    }
    case 'recent_transactions': {
      const cat = typeof input.category === 'string' ? input.category.toLowerCase() : '', q = typeof input.search === 'string' ? input.search.toLowerCase() : '';
      const lim = Math.min(20, Math.max(1, Number(input.limit) || 10));
      const names = new Map(s.accounts.map((a) => [a.id, a.name]));
      const rows = feed(s).filter((t) => new Date(t.date) <= now && (!cat || t.category.toLowerCase().includes(cat)) && (!q || t.narration.toLowerCase().includes(q)));
      const total = rows.filter((t) => t.direction === 'out').reduce((a, t) => a + t.amount, 0);
      return { data: { matches: rows.length, total_out_across_matches: fmt(total), transactions: rows.slice(0, lim).map((t) => ({ date: t.date.slice(0, 10), narration: t.narration, amount: fmt(t.direction === 'out' ? -t.amount : t.amount), category: t.category, from: t.source === 'wallet' ? 'Savvy Bee wallet' : names.get(t.source) ?? t.source })) } };
    }
    case 'goal_status': {
      const q = typeof input.name === 'string' ? input.name.toLowerCase() : '';
      const gs = s.goals.filter((g) => !q || g.name.toLowerCase().includes(q));
      return {
        data: {
          goals: gs.map((g) => {
            const eta = goalEta(g, now), due = g.due ? new Date(g.due) : null;
            return { name: g.name, saved: fmt(g.saved), target: fmt(g.target), percent: Math.round((g.saved / g.target) * 100), monthly: fmt(g.monthly), auto_save_day: ordinal(g.day), paused_cycles: g.pausedCycles, lands: eta.date ? eta.date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'never (no auto-save)', due: due ? due.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : null, on_track: !due || (!!eta.date && eta.date <= due), locked: !!g.lockedUntil && new Date(g.lockedUntil) > now };
          }),
        },
      };
    }
    case 'subscriptions': {
      const x = subsSummary(s);
      return {
        data: { monthly_total: fmt(x.monthly), live: x.live.map((u) => ({ name: u.name, monthly: fmt(u.amount), paid_from: u.source, days_since_opened: u.lastOpenedDays })), unused: x.unused.map((u) => u.name), yearly_saving_if_unused_cancelled: fmt(x.unusedMonthly * 12) },
        actions: x.unused.length ? [{ label: 'Cancel unused', kind: 'cancel_subs' }] : [],
      };
    }
    default: throw new Error(`unknown tool ${name}`);
  }
}

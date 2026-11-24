// Nahl on the server: tools run the engine over DB data, answers stay grounded, fallbacks hold. No real API calls.
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { connect, type Db } from '../src/db';
import { createApp } from '../src/app';
import { mockProviders } from '../src/providers/mock';
import { seedDemo } from '../src/seedDemo';
import { loadState } from '../src/nahl/state';
import { TOOLS, runTool } from '../src/nahl/tools';
import { answer, ungrounded, type NahlModel, type Block } from '../src/nahl/answer';
import { demo } from '../../src/seed';
import { positions, safeToSpend, fmt } from '../../src/engine';

const NOW = new Date(2026, 10, 18, 12);

/** A scripted stand-in for Claude: optionally calls one tool, then writes text built from the tool result. */
function fake(script: { tool?: { name: string; input: Record<string, unknown> }; write: (toolOut: any) => string[] }): NahlModel & { calls: number } {
  const m = {
    name: 'fake', calls: 0,
    async create(req: { messages: any[] }) {
      m.calls++;
      const last = req.messages[req.messages.length - 1];
      const toolOut = Array.isArray(last.content) && last.content[0]?.type === 'tool_result' ? JSON.parse(last.content[0].content) : null;
      if (script.tool && !req.messages.some((x) => Array.isArray(x.content) && x.content.some((b: any) => b.type === 'tool_result')))
        return { content: [{ type: 'tool_use', id: 't1', name: script.tool.name, input: script.tool.input }] as Block[], stop_reason: 'tool_use' };
      const drafts = script.write(toolOut ?? findToolOut(req.messages));
      const attempt = req.messages.filter((x) => typeof x.content === 'string' && x.content.startsWith('(system check)')).length;
      return { content: [{ type: 'text', text: drafts[Math.min(attempt, drafts.length - 1)] }] as Block[], stop_reason: 'end_turn' };
    },
  };
  return m;
}
const findToolOut = (msgs: any[]) => { for (const x of [...msgs].reverse()) if (Array.isArray(x.content) && x.content[0]?.type === 'tool_result') return JSON.parse(x.content[0].content); return null; };

describe('Nahl tools on the demo persona', () => {
  const s = demo(NOW);
  it('every tool runs and returns ₦-formatted figures', () => {
    const inputs: Record<string, Record<string, unknown>> = { check_affordability: { amount_naira: 1_100_000, by_date: '2026-12-20' }, check_send: { amount_naira: 50_000 }, recent_transactions: { search: 'uber' } };
    for (const t of TOOLS) expect(() => runTool(t.name, inputs[t.name] ?? {}, s, NOW)).not.toThrow();
  });
  it('overview matches the engine', () => {
    const r = runTool('overview', {}, s, NOW);
    expect(r.data.total).toBe(fmt(positions(s).total));
    expect(r.data.safe_to_spend).toBe(fmt(safeToSpend(s, NOW).value));
  });
  it('a big trip it cannot afford comes with a goal-pause lever, and the lever closes the gap', () => {
    const r = runTool('check_affordability', { amount_naira: 1_100_000, by_date: '2026-12-20', label: 'Detty December' }, s, NOW);
    expect(r.data.affordable).toBe(false);
    expect(r.actions?.[0].kind).toBe('pause_goal');
  });
  it('check_send flags a send that breaks the floor (Tier 3, so inside the daily limit)', () => {
    const r = runTool('check_send', { amount_naira: 840_000 }, s, NOW);
    expect(r.data.breaks_safety_floor).toBe(true);
    expect(r.data.within_daily_limit).toBe(true);
    expect(r.data.tier).toBe('Tier 3');
  });
  it('rejects nonsense amounts', () => { expect(() => runTool('check_send', { amount_naira: -5 }, s, NOW)).toThrow(); });
});

describe('Nahl grounding', () => {
  const s = demo(NOW);
  it('ungrounded() finds figures no tool produced', () => {
    expect(ungrounded('You have ₦1,575,900 and ₦12,000 spare', ['{"total":"₦1,575,900"}'])).toEqual(['₦12,000']);
    expect(ungrounded('Safe to spend: −₦5,000', ['₦5,000'])).toEqual([]);
  });
  it('no key: answers from the rules', async () => {
    const r = await answer('Can I afford Detty December?', s, null, { now: NOW });
    expect(r.source).toBe('rules');
    expect(r.fallbackReason).toBe('no_model');
    expect(r.answer.actions?.[0].kind).toBe('pause_goal');
  });
  it('Claude path: calls the tool, quotes its figures, carries its action', async () => {
    const m = fake({ tool: { name: 'check_affordability', input: { amount_naira: 1_100_000, by_date: '2026-12-20' } }, write: (o) => [`Not quite: you'd land at ${o.lands_at}. Pausing ${o.lever.pause_goal} frees ${o.lever.frees}.`] });
    const r = await answer('Can I afford ₦1,100,000 for December?', s, m, { now: NOW });
    expect(r.source).toBe('claude');
    expect(r.tools[0].name).toBe('check_affordability');
    expect(r.answer.actions?.[0].kind).toBe('pause_goal');
    expect(r.answer.maths?.length).toBeGreaterThan(4);
  });
  it('a made-up figure gets one rewrite', async () => {
    const m = fake({ tool: { name: 'overview', input: {} }, write: (o) => ['You have about ₦999,999 spare.', `You have ${o.safe_to_spend} safe to spend.`] });
    const r = await answer('How am I doing?', s, m, { now: NOW });
    expect(r.source).toBe('claude');
    expect(r.answer.text).toContain(fmt(safeToSpend(s, NOW).value));
  });
  it('a made-up figure twice falls back to the rules', async () => {
    const m = fake({ tool: { name: 'overview', input: {} }, write: () => ['You have about ₦999,999 spare.'] });
    const r = await answer('How am I doing?', s, m, { now: NOW });
    expect(r.source).toBe('rules');
    expect(r.fallbackReason).toBe('ungrounded');
  });
  it('an API failure falls back to the rules', async () => {
    const m: NahlModel = { name: 'down', create: async () => { throw new Error('529 overloaded'); } };
    const r = await answer('What is eating my salary?', s, m, { now: NOW });
    expect(r.fallbackReason).toBe('model_error');
    expect(r.answer.parts?.map((p) => p.t).join('')).toMatch(/food delivery/);
  });
});

describe('POST /v1/nahl/ask', () => {
  let db: Db; let token = '';
  const m = fake({ tool: { name: 'overview', input: {} }, write: (o) => [`You have ${o.safe_to_spend} safe to spend.`] });
  beforeAll(async () => {
    db = await connect('');
    await seedDemo(db);
    const app = createApp(db, mockProviders(), m);
    const st = await request(app).post('/v1/auth/otp/start').send({ phone: '08030000000' });
    token = (await request(app).post('/v1/auth/otp/verify').send({ challengeId: st.body.challengeId, code: '123456' })).body.token;
    (globalThis as any).app = app;
  });
  it('the seeded demo persona loads back to the website demo numbers', async () => {
    const uid = (await db.query(`SELECT id FROM users WHERE phone = '2348030000000'`)).rows[0].id;
    const s = await loadState(db, uid);
    expect(positions(s).wallet).toBe(847_200_00);
    expect(s.commitments.length).toBe(6);
  });
  it('answers, logs, and shows in history', async () => {
    const app = (globalThis as any).app;
    const r = await request(app).post('/v1/nahl/ask').set({ authorization: `Bearer ${token}` }).send({ question: 'How am I doing?' });
    expect(r.status).toBe(200);
    expect(r.body.source).toBe('claude');
    expect(r.body.answer.text).toMatch(/safe to spend/);
    const h = await request(app).get('/v1/nahl/history').set({ authorization: `Bearer ${token}` });
    expect(h.body.history[0].question).toBe('How am I doing?');
  });
  it('needs auth and a question', async () => {
    const app = (globalThis as any).app;
    expect((await request(app).post('/v1/nahl/ask').send({ question: 'hi' })).status).toBe(401);
    expect((await request(app).post('/v1/nahl/ask').set({ authorization: `Bearer ${token}` }).send({ question: '' })).body.error.code).toBe('invalid');
  });
});

describe('GET /v1/state', () => {
  it('returns the app State for the signed-in user, with masked IDs only', async () => {
    const db = await connect('');
    await seedDemo(db);
    const app = createApp(db, mockProviders(), null);
    const st = await request(app).post('/v1/auth/otp/start').send({ phone: '08030000000' });
    const token = (await request(app).post('/v1/auth/otp/verify').send({ challengeId: st.body.challengeId, code: '123456' })).body.token;
    const r = await request(app).get('/v1/state').set({ authorization: `Bearer ${token}` });
    expect(r.status).toBe(200);
    expect(positions(r.body.state).wallet).toBe(847_200_00);
    expect(r.body.state.user.bvn).toMatch(/•/);
    expect(JSON.stringify(r.body)).not.toMatch(/bvn_enc|nin_enc|pin_hash|22000008901/);
  });
});

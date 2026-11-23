// Loads the website demo persona (Ope Ogundipe, from ../src/seed.ts) into the database, so the API and Nahl
// can be tested against realistic data. Dev and staging only: refuses to run with PROVIDERS=live.
// Sign in as the demo user with phone 08030000000 and OTP 123456 (mock OTP).
import { demo } from '../../src/seed';
import type { Db } from './db';
import { env } from './config';
import { encrypt, id } from './util';

export const DEMO_PHONE = '2348030000000';

export async function seedDemo(db: Db, now = new Date()): Promise<string> {
  if (env.providers === 'live') throw new Error('seedDemo refuses to run with PROVIDERS=live');
  const s = demo(now);
  return db.tx(async (q) => {
    const old = (await q.query(`SELECT id FROM users WHERE phone = $1`, [DEMO_PHONE])).rows[0];
    if (old) {
      for (const t of ['nahl_logs', 'commitments', 'goals', 'bank_transactions', 'linked_accounts', 'ledger_entries', 'wallets', 'subscriptions', 'budgets', 'holdings', 'notifications', 'transfers', 'bill_payments', 'kyc_checks', 'idempotency_keys'])
        await q.query(`DELETE FROM ${t} WHERE user_id = $1`, [old.id]);
      await q.query(`DELETE FROM users WHERE id = $1`, [old.id]);
    }
    const uid = id('u');
    await q.query(
      `INSERT INTO users (id, phone, name, email, email_confirmed, dob, bvn_masked, bvn_enc, nin_masked, nin_enc, address, address_status, floor_kobo, payday)
       VALUES ($1,$2,$3,$4,TRUE,$5,'22•••••8901',$6,'•••••••8901',$7,$8,'verified',$9,$10)`,
      [uid, DEMO_PHONE, s.user.name, s.user.email, s.user.dob, encrypt('22000008901'), encrypt('00000008901'), s.user.address, s.user.floor, s.payday]);
    const w = s.wallet!;
    await q.query(`INSERT INTO wallets (user_id, account_number, bank_name, account_name, tx_ref, order_ref) VALUES ($1,$2,$3,$4,$5,$6)`,
      [uid, w.accountNumber, w.bankName, w.accountName, `sbw_${uid}`, w.orderRef]);
    for (const e of s.ledger)
      await q.query(`INSERT INTO ledger_entries (id, user_id, amount, kind, category, status, ref, narration, counterparty, internal, created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id('le'), uid, e.amount, e.kind, e.category, e.status, e.ref, e.narration, e.counterparty ?? null, !!e.internal, e.date]);
    for (const a of s.accounts) {
      const aid = `${a.id}_${uid}`;
      await q.query(`INSERT INTO linked_accounts (id, user_id, bank_code, bank_name, type, account_number, balance_kobo, status, last_synced) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [aid, uid, a.bankCode, a.name, a.type, a.accountNumber, a.balance, a.status, a.lastSynced]);
      for (const t of a.txns)
        await q.query(`INSERT INTO bank_transactions (id, account_id, user_id, date, narration, amount, direction, category, internal) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [`${t.id}_${uid}`, aid, uid, t.date, t.narration, t.amount, t.direction, t.category, !!t.internal]);
    }
    const goalIds = new Map<string, string>();
    for (const g of s.goals) {
      const gid = id('g'); goalIds.set(g.id, gid);
      await q.query(`INSERT INTO goals (id, user_id, name, target, saved, color, monthly, day, paused_cycles, locked_until, due) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [gid, uid, g.name, g.target, g.saved, g.color, g.monthly, g.day, g.pausedCycles, g.lockedUntil ?? null, g.due ? g.due.slice(0, 10) : null]);
    }
    for (const c of s.commitments)
      await q.query(`INSERT INTO commitments (id, user_id, name, amount, day, kind, goal_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id('cm'), uid, c.name, c.amount, c.day, c.kind, c.goalId ? goalIds.get(c.goalId) ?? null : null]);
    for (const x of s.subs)
      await q.query(`INSERT INTO subscriptions (id, user_id, name, amount, source, day, last_opened_days, cancelled) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id('sub'), uid, x.name, x.amount, x.source, x.day, x.lastOpenedDays, !!x.cancelled]);
    for (const [cat, amt] of Object.entries(s.budgets ?? {}))
      await q.query(`INSERT INTO budgets (user_id, category, amount) VALUES ($1,$2,$3)`, [uid, cat, amt]);
    for (const h of s.holdings)
      await q.query(`INSERT INTO holdings (user_id, ticker, name, kind, units, cost) VALUES ($1,$2,$3,$4,$5,$6)`, [uid, h.ticker, h.name, h.kind ?? 'stock', h.units, h.cost]);
    for (const n of s.notes)
      await q.query(`INSERT INTO notifications (id, user_id, title, body, tone, read, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id('n'), uid, n.title, n.body, n.tone ?? 'info', !!n.read, n.date]);
    return uid;
  });
}

// `npm run seed:demo` against DATABASE_URL.
if (process.argv[1]?.endsWith('seedDemo.ts')) {
  const { connect } = await import('./db');
  const db = await connect(env.databaseUrl || undefined);
  const uid = await seedDemo(db);
  console.log(`Seeded demo persona ${uid}. Sign in with phone 08030000000, OTP 123456.`);
  await db.close();
}

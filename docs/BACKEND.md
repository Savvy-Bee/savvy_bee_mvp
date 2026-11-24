# Savvy Bee backend: brief for the backend developer

**Your job:** build the backend infrastructure and the APIs behind the app in this repo. The app (frontend) is done for the MVP and runs today on mocked data in the browser. You are replacing those mocks with a real server, a real database and the real provider integrations: **PayRep** (our banking partner: wallet accounts and transfers), **Mono** (bank linking and KYC) and **VTpass** (bills).

**Read `docs/MONEY_MODEL.md` too.** It is the agreed money model: each user has one real account at PayRep, and our ledger splits it into an available balance and one pot per savings goal.

You are not starting from zero. `server/` is a working skeleton: Express + TypeScript + Postgres, every core endpoint implemented against mocked providers, 15 end-to-end tests passing. Your work is to harden it, wire the live providers, deploy it, and connect the app to it.

---

## 1. What is in this repo

```
savvy-bee/
  src/                  The app (React + TypeScript + Vite). Mobile layout under 1024px, desktop web layout above.
    services.ts         Every money flow the app performs. THIS is what your API replaces (section 7).
    rails/              Provider payload types + browser mocks (reference for shapes).
    engine.ts           Derived numbers (safe to spend, tier limits, month stats). Pure functions.
    model.ts            The app's data shapes.
  server/               The backend skeleton. Start here.
    db/schema.sql       Postgres schema (all money in BIGINT kobo).
    src/app.ts          Route wiring + one error shape.
    src/ledger.ts       Wallet ledger: balance, hold/post/release, tier limits. All money maths lives here.
    src/routes/*.ts     One file per area (auth, kyc, wallet, banks, transfers, bills, goals, invest, misc, webhooks).
    src/providers/      types.ts (interface), mock.ts (runs today), live.ts (written from docs, not yet run).
    src/jobs.ts         Settles pending bills and transfers.
    test/flow.test.ts   End-to-end tests: signup, KYC, inflow webhook, transfers, bills, goals, banks, invest.
  docs/
    BACKEND.md          This file.
    RAILS.md            Provider-by-provider notes (PayRep, Mono, VTpass), tiers, ledger rules.
    MONEY_MODEL.md      Where every naira lives: PayRep account, ledger pots, circle escrow.
    ROUTES.md           Every app screen and its route name.
```

## 2. Run it

```bash
cd server
npm install
npm test          # 15 end-to-end tests on in-memory Postgres
npm run dev       # API on :8080, in-memory Postgres, mock providers
```

With no `DATABASE_URL` it uses PGlite (Postgres compiled to WASM, in memory) so you need nothing installed. For a real database: set `DATABASE_URL`, run `npm run migrate`, then `npm run dev`. Copy `.env.example` to `.env`.

Mock behaviour you can drive: OTP and BVN OTP are always `123456`; a transfer narration containing `FAIL` fails; a bill `billersCode` ending in `0000` goes pending and delivers on the second requery; bank link codes are `code_058` (GTBank), `code_50211` (Kuda), `code_999992` (OPay), `code_044` (Access).

## 3. Scope and order of work

Do these in order. Each one ends with something the app can use. Dates come from the launch plan (web app launches Thu 3 Dec).

| # | Milestone | Done when | Needed by |
|---|---|---|---|
| 1 | **Infrastructure** | Postgres (managed), API deployed to staging with HTTPS, secrets in a secret manager (not `.env` files), logs + error alerts, CI running `npm test` and typecheck on every push. | **Fri 20 Nov** (staging live) |
| 2 | **Auth + KYC live** | Real SMS OTP (Termii or similar). Mono Lookup BVN + NIN live in sandbox. A new user reaches Tier 1 and gets a real PayRep sandbox account number. | **Wed 25 Nov** (staging demo) |
| 3 | **Wallet live (PayRep)** | `providers/live.ts` `payrepBank` wired to PayRep's API. Inflow webhook verified and re-fetched, credited once, tier cap enforced. Transfers out live, settled by PayRep's transfer webhook. | **Wed 25 Nov** (staging demo needs a PayRep account) |
| 4 | **Bills live** | VTpass sandbox: airtime, data, electricity (token), cable. Requery job running on a real scheduler. | Fri 27 Nov (feature freeze) |
| 5 | **Banks live** | Mono Connect widget in the app, `/link/complete` exchange, sync, reauth webhook, DirectPay top up. | **Wed 25 Nov** (staging demo needs a Mono link) |
| 6 | **App on the API** | `services.ts` calls the API instead of mocks (section 7). Mock mode stays available for demos. | Fri 27 Nov (feature freeze) |
| 7 | **Hardening** | Rate limits on `/v1/auth/*` and money endpoints, reconciliation job, audit log, ops view for stuck holds and capped inflows. | Mon 30 Nov (private beta) |

**PayRep is the critical path.** Its API is not public, so milestone 3 cannot start until PayRep sends API docs and sandbox keys. Chase that on day one. If they have not arrived by Mon 23 Nov, the 25 Nov demo runs the wallet on mocks (or on the Flutterwave fallback, `WALLET_PARTNER=flutterwave`), and that is a call for Obum and the CEO, not something to decide quietly.

**Sending money needs a second pair of eyes.** Anything that moves real money out (PayRep payouts) gets reviewed by an experienced backend engineer before it is switched on for users. If that review cannot happen before launch, launch with receiving, viewing, bank linking and Nahl only, and switch sending on later.

Out of scope for now (frontend stays mocked, see section 9): Hive / savings circles, the Invest broker. Nahl on Claude is built server-side (section 10).

## 4. Stack and infrastructure

What the skeleton uses, and what is still your call:

| Piece | Skeleton | Your decision |
|---|---|---|
| Runtime | Node 20+, TypeScript, Express 4, zod | Keep, or move to Fastify/Nest if you prefer. Keep the route contract. |
| Database | Postgres (`pg`, plain SQL), PGlite for local/tests | The team chose **Supabase** (Postgres) for hosting. Daily backups + point-in-time recovery are a must (it holds a ledger). The team also chose **Sequelize** earlier; the skeleton uses plain SQL. Either is fine, but agree it with Obum before converting. |
| Jobs | `setInterval` in-process | Must run once across instances: pg-boss (no Redis) or a cron worker. |
| Hosting | none | Render, Fly.io, Railway or AWS. Keep it simple. Region close to Lagos if available (PayRep, Mono and VTpass are in Nigeria; latency matters for webhooks). |
| Secrets | `.env` | Platform secret store. Provider keys never in the repo. |
| Monitoring | `console.error` | Sentry (or similar) + uptime check on `/health`. Alert on 5xx and on any hold older than 1 hour. |
| Files | none | Address proof upload (Tier 3): S3-compatible bucket, signed upload URL, pass the URL to `/v1/kyc/address`. |

Compliance notes you must respect: BVN and NIN are encrypted at rest (`PII_KEY`, AES-GCM) and the API only ever returns masked values. Never store bank login details (Mono's widget handles them). Nigeria Data Protection Act applies: keep personal data in a known region and log access to it.

## 5. Money rules (do not break these)

1. **Kobo everywhere.** BIGINT in Postgres, integers in JSON. If PayRep or VTpass want naira, convert only inside `providers/live.ts`.
2. **The Savvy Bee Wallet (the user's PayRep account) is the only account money moves in.** Savings goals are pots in our ledger inside that account, not separate bank accounts (see `MONEY_MODEL.md`). Linked banks are read-only. The only money that leaves a linked bank is a user-approved Mono DirectPay debit into the wallet.
3. **The ledger is append-only.** Balance = sum of `posted` + `held` entries. You change an entry's status, never its amount. Corrections are new entries (`kind = 'reversal'`).
4. **Hold before you call a provider.** Transfers and bills write a `held` debit inside a transaction that locks the wallet row (`SELECT ... FOR UPDATE`), then call the provider, then `posted` on success or `released` on failure.
5. **Never refund on a timeout.** If the provider call errors or times out, the hold stays and the job requeries. Only a definite failure releases money.
6. **Idempotency at both ends.** The app sends an `Idempotency-Key` on every money-moving POST. Webhooks are stored in `webhook_events` keyed by provider event id, and ledger entries are unique on `(user_id, ref)`, so a repeated webhook can never credit twice.
7. **Never trust a webhook body.** PayRep: check the signature, then re-fetch the transaction by id (`verifyTransaction`). VTpass callbacks are unsigned: requery and apply the requery result.
8. **CBN tier limits** (in `config.ts`, keep in sync with the app's `src/config.ts`):

| Tier | Needs | Send per day | Max balance |
|---|---|---|---|
| 0 | Phone only | none (no wallet) | n/a |
| 1 | BVN or NIN | ₦50,000 | ₦300,000 |
| 2 | BVN and NIN | ₦200,000 | ₦500,000 |
| 3 | BVN, NIN, address | ₦5,000,000 | no cap |

An inflow that would breach the balance cap is not credited; the user is notified and ops returns it to the sender (manual until automated, milestone 7).

## 6. API contract

Base path `/v1`. JSON in and out. Auth: `Authorization: Bearer <token>` from the OTP flow (every route except `/v1/auth/*`, `/health`, `/webhooks/*`).

**Errors** always look like this, with a stable `code` the app switches on and a `message` it can show as-is:

```json
{ "error": { "code": "insufficient", "message": "Not enough in your wallet", "balance": 4210000 } }
```

Codes in use: `invalid`, `unauthenticated`, `otp_wrong`, `otp_expired`, `otp_locked`, `no_pin`, `bad_pin`, `weak_pin`, `no_wallet`, `frozen`, `insufficient`, `limit`, `balance_cap`, `locked`, `idempotency_key_required`, `in_progress`, `reauth_required`, `debit_declined`, `not_found`, plus provider codes passed through with HTTP 502.

**Money-moving POSTs** (marked 💸) need the 4-digit `pin` in the body (the app unlocks it with Face ID on device) and an `Idempotency-Key` header. Amounts are kobo.

### Auth
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/otp/start` | `{ phone }` (any Nigerian format) | `{ challengeId, expiresInSec }` |
| POST | `/auth/otp/verify` | `{ challengeId, code }` | `{ token, isNew, user }` |

### Me
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/me` | | `{ user, limits }` |
| PATCH | `/me` | `{ name?, email?, floor?, payday? }` | `{ user }` |
| PUT | `/me/pin` | `{ pin }` | `{ ok }` |

`user` = `{ id, phone, name, email, emailConfirmed, dob, bvn (masked), nin (masked), addressStatus, floor, payday, hasPin, tier, tierName }`
`limits` = `{ tier, tierName, balance, held, available, dailyLimit, limitLeftToday, maxBalance, capRoom }`

### KYC
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/kyc/bvn/start` | `{ bvn }` | `{ sessionId, hint }` (OTP sent to the BVN phone) |
| POST | `/kyc/bvn/confirm` | `{ sessionId, otp }` | `{ user, wallet }` (wallet opens on first Tier 1) |
| POST | `/kyc/nin` | `{ nin }` | `{ user, wallet }` |
| POST | `/kyc/address` | `{ address, documentUrl }` | `{ addressStatus }` |

### Wallet
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/wallet` | | `{ wallet }` = `{ accountNumber, bankName, accountName, frozen, ...limits }` or `null` |
| GET | `/wallet/ledger?before=&limit=` | | `{ entries[], next }` |
| POST | `/wallet/freeze` | `{ frozen }` | `{ frozen }` |
| 💸 POST | `/wallet/fund` | `{ accountId, amount, pin }` | `{ status, reference, authorizeUrl }` (live: open `authorizeUrl`, the Mono webhook credits) |

### Linked banks (Mono Connect)
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/banks` | | `{ accounts[] }` |
| POST | `/banks/link/start` | | `{ url, ref }` open in the Connect widget |
| POST | `/banks/link/complete` | `{ code }` from the widget | `{ account }` |
| GET | `/banks/:id/transactions` | | `{ transactions[] }` (categorised by us) |
| POST | `/banks/:id/sync` | | `{ account }` or `409 reauth_required` |
| POST | `/banks/:id/reauth` | | `{ url }` |
| DELETE | `/banks/:id` | | `{ ok }` |

### Transfers (PayRep)
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/transfers/banks` | | `{ banks[] }` |
| POST | `/transfers/resolve` | `{ accountNumber, bankCode }` | `{ accountName }` |
| 💸 POST | `/transfers` | `{ bankCode, bankName, accountNumber, accountName, amount, narration, pin }` | `{ transfer, entryId }` where `transfer.status` is `pending`, `successful` or `failed` |
| GET | `/transfers/:ref` | | `{ transfer }` |

### Bills (VTpass)
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/bills/verify` | `{ serviceID, billersCode, type? }` | `{ customerName, address }` |
| GET | `/bills` | | `{ bills[] }` |
| 💸 POST | `/bills` | `{ category, biller, serviceID, billersCode, variationCode?, plan?, amount, phone, customerName?, pin }` | `{ bill }` with `status` `pending`, `delivered`, `failed` or `reversed`, and `token`/`units` for prepaid electricity |
| GET | `/bills/:id` | | `{ bill }` |
| POST | `/bills/:id/requery` | | `{ bill }` |

### Goals, budgets, subscriptions, notifications, activity
| Method | Path | Body | Returns |
|---|---|---|---|
| GET / POST | `/goals` | `{ name, target, color?, monthly?, day?, due?, lockedUntil? }` | `{ goals[] }` / `{ goal }` |
| PATCH | `/goals/:id` | any of the above + `pausedCycles` | `{ goal }` |
| POST | `/goals/:id/deposit` | `{ amount }` | `{ goal }` |
| 💸 POST | `/goals/:id/withdraw` | `{ amount, pin }` | `{ goal }` (`423 locked` for vaults) |
| GET / PUT | `/budgets` | `{ [category]: amount }` | `{ budgets }` |
| GET | `/subscriptions` | | `{ subscriptions[] }` |
| POST | `/subscriptions/:id/cancel` | | `{ ok }` |
| GET | `/notifications` | | `{ notifications[] }` |
| POST | `/notifications/read` | | `{ ok }` |
| GET | `/activity` | | `{ activity[] }` wallet ledger + bank transactions merged |

### Nahl
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/nahl/ask` | `{ question, history?: [{ role: 'user'\|'nahl', text }] }` | `{ id, answer: { text, maths?, actions? }, source: 'claude'\|'rules', fallbackReason?, tools[], model?, ms }` |
| GET | `/nahl/chips` | | `{ chips[] }` suggested questions |
| GET | `/nahl/history` | | `{ history[] }` the user's last 50 questions and answers |

### Invest (broker not signed: fills instantly at the quoted price)
| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/invest/holdings` | | `{ holdings[] }` |
| 💸 POST | `/invest/orders` | `{ side, ticker, name, kind, price, amount (buy) or units (sell), pin }` | `{ filled }` |

### Webhooks (no user auth)
| Path | Verified by | Handles |
|---|---|---|
| `/webhooks/payrep` | signature header (name and scheme TBC with PayRep), then re-fetch | wallet inflows, transfer results. Event shape is ASSUMED: only `parsePayrep()` in `routes/webhooks.ts` should change when the real format arrives. |
| `/webhooks/flutterwave` | `verif-hash` header = `FLW_SECRET_HASH`, then re-fetch | Fallback partner only: `charge.completed`, `transfer.completed` |
| `/webhooks/mono` | `mono-webhook-secret` header | `account_updated`, `reauthorisation_required`, `account_reauthorized`, DirectPay success |
| `/webhooks/vtpass` | unsigned: requery before applying | transaction updates |

## 7. Connecting the app to the API

Every money flow in the app lives in `src/services.ts`. Each function maps to one or two endpoints:

| `services.ts` | API |
|---|---|
| Phone + OTP screens (`onboarding.tsx`) | `POST /auth/otp/start`, `/auth/otp/verify` |
| `bvnStart`, `bvnConfirm` | `POST /kyc/bvn/start`, `/kyc/bvn/confirm` |
| `verifyNin` | `POST /kyc/nin` |
| `submitAddress` | upload, then `POST /kyc/address` |
| `ensureWallet` | server-side only (happens inside KYC) |
| `handleInflowWebhook`, `simulateInflow` | server-side only (`/webhooks/payrep`) |
| `fundFromBank` | `POST /wallet/fund` |
| `linkBank` | `POST /banks/link/start` → Mono widget → `/banks/link/complete` |
| `syncBank`, `unlinkBank` | `POST /banks/:id/sync`, `DELETE /banks/:id` |
| `resolveAccount`, `sendMoney` | `POST /transfers/resolve`, `POST /transfers` |
| `payBill`, `requeryBill` | `POST /bills`, `POST /bills/:id/requery` |
| `moveToGoal`, `withdrawFromGoal`, `pauseGoal` | `POST /goals/:id/deposit`, `/withdraw`, `PATCH /goals/:id` |
| `buyAsset`, `sellAsset` | `POST /invest/orders` |
| `note` | server writes notifications; app reads `GET /notifications` |

How to swap: add `src/api.ts` (a `fetch` wrapper that sets the bearer token and an `Idempotency-Key` per attempt, and throws `RailError(code, message)` from the error shape, which the screens already handle). Rewrite each `services.ts` function to call the API and then write the response into the store. Keep the current mock path behind `VITE_API_URL` being unset, so the demo still works without a server. Screens do not change.

Two things move from the app to the server when you do this: the transaction PIN check (the app currently checks a local PIN) and tier limits (the server is now the source of truth; `engine.ts` keeps computing display numbers from what `/me` and `/wallet` return).

### Status (24 Nov): built

The app runs on the API when it is built with `VITE_API_URL` set, and on the in-browser mocks when it isn't (the demo).

- `src/api.ts`: the fetch wrapper (bearer token, a fresh `Idempotency-Key` per money POST, errors as `RailError`), sign-in (`otpStart`, `otpVerify`), and `refresh()`.
- **The server is the source of truth.** After every action the app reloads everything from `GET /v1/state`, which returns the app's own `State` shape (built by `server/src/nahl/state.ts`, masked IDs only). That saved hand-mapping about 20 response shapes.
- `services.ts`: every money flow has an `if (api.on)` branch that calls the endpoint and then refreshes. The mock path underneath is unchanged.
- Edits that screens write straight into the store (name, email, Safety Floor, payday, budgets, wallet freeze, new goals, goal pauses) are pushed to the server in the background by `startSync()`. Money never moves this way.
- Kept local on refresh: UI state, Hive circles (not in the backend), and market prices for holdings (the server has none).
- Tests: `test/api-mode.test.ts` runs the app's own `services.ts` against the real server: sign-up, wrong OTP, BVN to wallet, link a bank, top up, send, pay a bill, refused overspend, profile sync.

**Known gaps:** the transaction PIN is still the app's local demo PIN (default `1234`), registered with the server on first sign-in, so the app needs a real set-PIN screen before testers. Bank linking calls the mock widget code; live needs the Mono Connect widget opened from `/banks/link/start`'s URL. Address proof has no upload bucket yet, so a placeholder URL is sent. Simulated inflows are not available in API mode, because inflows arrive by webhook.

## 8. Data model

Full schema in `server/db/schema.sql`. Tables:

`users`, `otp_challenges`, `kyc_checks`, `wallets` (one NUBAN per user), `ledger_entries` (append-only, unique on `user_id, ref`), `linked_accounts`, `bank_transactions`, `transfers`, `bill_payments`, `goals`, `budgets`, `subscriptions`, `holdings`, `notifications`, `webhook_events` (raw, deduped), `idempotency_keys`.

## 9. Not built yet, and open decisions

Be clear with the team on these; none of them should block milestones 1 to 6.

- **Live provider clients are unverified.** `providers/live.ts` is written from the providers' public docs. Run every call against sandbox keys and fix paths and fields before `PROVIDERS=live`.
- **PayRep integration is not wired.** `payrepBank` in `providers/live.ts` throws until PayRep's API is known. Mock mode and the Flutterwave fallback both work today. Questions to put to PayRep on the first call:
  1. API docs, sandbox keys and a named technical contact.
  2. Account opening: can we open a customer account by API with BVN or NIN (CBN Tier 1)? Is the account in the customer's name? How long does it take?
  3. Inflows: what webhook do you send when money lands, how is it signed, and can we re-fetch a transaction by id?
  4. Transfers out (NIP): can we pass our own reference for idempotency? What statuses come back, and is there a transfer webhook? Fees per band?
  5. Tier limits: do you enforce CBN daily and balance limits yourselves, or do we? What happens to an inflow over the cap?
  6. Sub-accounts or virtual accounts under one customer (for locked goals) and escrow accounts for circles (see `MONEY_MODEL.md`).
  7. Statements or a settlement report we can reconcile against daily.
- **Fees and display name.** The transfer fee table and `PayRep MFB` as the bank name senders see are assumptions until PayRep confirms.
- **Returning capped inflows** to sender is manual for now.
- **Subscription detection** (recurring debits from linked banks) is not written; the table and endpoints exist.
- **Invest:** no broker or fund manager signed. Orders fill instantly at the quoted price. Prices and the stock/fund catalogue come from `src/data/demo.ts` in the app today; a market data source is needed.
- **Hive / savings circles / co-own:** not in the backend. Pooled money needs a custody arrangement (trustee or partner account) before any of it can be real. App screens stay on mock data.
- **Nahl:** `POST /v1/nahl/ask` is built (see section 10). The app still calls the local rules in `src/nahl.ts` until it is wired to the API (milestone 6).
- **Ops tooling:** a minimal admin view for stuck holds, capped inflows and KYC reviews.
- **Reconciliation:** a daily job comparing the ledger with PayRep's statement: each user's PayRep balance must equal their wallet plus their goal pots (`MONEY_MODEL.md` rule 1).
- **Device binding / session revocation:** tokens are 30-day JWTs with no revocation list yet.

## 10. Nahl on Claude

Code: `server/src/nahl/` (`state.ts`, `tools.ts`, `answer.ts`) and `server/src/routes/nahl.ts`. Tests: `server/test/nahl.test.ts`.

**The maths comes first; words wrap it.** Claude never computes money. For each question it calls tools that run the app's own `src/engine.ts` over the user's data loaded from Postgres:

| Tool | What it answers |
|---|---|
| `overview` | Totals, safe-to-spend, Safety Floor, bills before payday, tier and send limit left today |
| `check_affordability` | Can I spend ₦X by a date and stay above the floor (paydays, bills, everyday pace). Offers the goal-pause lever when short |
| `check_send` | What sending ₦X now does: fee, wallet after, floor, bills at risk, CBN daily limit |
| `spending_breakdown` | This month by budget category, overspends, unused subscriptions |
| `recent_transactions` | Search the feed by category or narration ("uber", "dstv") |
| `goal_status` | Saved, target, monthly, landing date, on track for due date |
| `subscriptions` | Live subscriptions, unused ones, yearly saving |

**Guardrails.** Every ₦ figure in Claude's answer must appear in a tool output (or the question); one rewrite is allowed, then Nahl falls back to the deterministic answer from `src/nahl.ts`. It also falls back with no `ANTHROPIC_API_KEY`, on an API error or after 5 tool steps. Actions (pause a goal transfer, cancel subscriptions) only come from tool results and the app asks the user to approve each one: Nahl never moves money. Every question, answer, tool call and fallback reason is stored in `nahl_logs` for evaluation.

**Config.** `ANTHROPIC_API_KEY` (secret store), `NAHL_MODEL` (default `claude-sonnet-5-5`).

**Testing Nahl.** `npm run nahl:eval -- cases.json` runs test cases against the demo persona on an in-memory database (format at the top of `server/scripts/nahl-eval.ts`) and writes `nahl-eval-results.json`. Without a key it runs the rules, which is the baseline to beat. For a running server, `SEED_DEMO=1 npm run dev` (or `npm run seed:demo` against a database) loads the demo persona: sign in with phone `08030000000`, OTP `123456` (mock OTP only).

**Not done yet.** Hive circles and live investment prices are not in the backend, so Nahl says it can't see them. Server holdings are valued at cost. Wallet commitments (bills, goal transfers) live in the new `commitments` table but have no API to edit them yet. The app is not calling `/nahl/ask` yet. Not yet run against the live Claude API (no key in CI).

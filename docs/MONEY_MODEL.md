# Money model: where every naira lives

**One sentence:** each user has ONE real account at our banking partner (PayRep, to confirm). Our ledger splits that account into an *available* balance and one *pot* per savings goal. Money only leaves the account by bank transfer (or, later, to a circle's escrow).

## The accounts

```
                      ┌──────────────────────────────────────────────┐
  Other banks  ──NIP──▶  User's Savvy Bee account at PayRep (NUBAN)   │ ← the only REAL account
  (Add money)         │                                              │   PayRep sees one balance
                      │   available ──────┐  our ledger splits it:   │
                      │   pot:rent        │  available + held + pots │
                      │   pot:emergency   │  = PayRep balance        │
                      │   pot:laptop  ────┘                          │
                      └──────┬──────────────────────┬────────────────┘
                             │ NIP transfer + fee   │ internal transfer (later)
                             ▼                      ▼
                   external (other banks)    escrow:<circle> (company-held
                                             escrow account at PayRep)

  Linked banks (GTBank, Kuda, OPay via Mono): READ-ONLY. Shown for insight and the
  forecast. The only money that leaves them is a user-approved Mono DirectPay top up into the wallet.
```

| What the user sees | What it is | Real account? |
| --- | --- | --- |
| **Wallet** | The spendable part of their PayRep account | Part of one |
| **Goals (Save)** | Labelled pots inside the same PayRep account | No: ledger only |
| **Hive escrow** | Money in a circle's escrow account | Yes, company-held (not built) |
| **Linked banks** | Balances read through Mono | Not ours |
| **Spend tab** | A spending report across wallet and linked banks | Not an account at all |

## Every money move, and what the server writes

| Move | Partner call | What `server/` writes | Fee |
| --- | --- | --- | --- |
| Add money (someone pays the NUBAN) | PayRep webhook in, then re-fetch | `ledger_entries` +A `inflow`, posted | None |
| Top up from a linked bank | Mono DirectPay | `ledger_entries` +A `inflow`, internal | Mono's |
| Move into a goal | **None** | `ledger_entries` −A `pot` (internal), `goals.saved` +A, one DB transaction | None, instant |
| Move back from a goal | **None** | `ledger_entries` +A `pot`, `goals.saved` −A | None, instant |
| Send to a bank | PayRep NIP transfer | −A `transfer` and −F `fee`, held, then posted or released | NIP band |
| Pay a bill | VTpass | −A `bill`, held, then posted or released | None |
| Pay a circle | Internal transfer to escrow | Not built: needs the escrow decision below | None |

Code: `server/src/ledger.ts` (balance, hold, settle), `server/src/routes/goals.ts`, `transfers.ts`, `bills.ts`, `webhooks.ts`.

**Note on the ledger design.** The 17 Nov build used a double-entry journal (every entry's lines sum to zero). The current server uses a simpler signed ledger for the wallet plus `goals.saved` for pots, and checks the same totals. That is enough for the MVP. If the team wants full double-entry before real money, it is a contained change inside `ledger.ts` and `goals.ts`.

## Rules that must always hold

1. `PayRep balance = wallet available + held + sum(goal pots)`. The daily reconciliation job checks this per user; a mismatch means money is missing.
2. A goal's `saved` only changes in the same database transaction as its matching `pot` ledger entry.
3. The ledger is append-only. Statuses change (`held` to `posted` or `released`); amounts never do. Corrections are new `reversal` entries.
4. Nothing leaves the wallet without the user's PIN (Face ID unlocks it on device) and an `Idempotency-Key`.

## Why pots and not one PayRep account per goal

- Goal moves are instant and free, with no partner call that can fail or charge.
- One NUBAN per user keeps KYC, limits and statements simple.
- Locked goals (vaults) are enforced by our ledger. If a locked goal must earn interest or be ring-fenced legally, it becomes a real PayRep sub-account, and only the goal deposit and withdraw code changes.

## Open questions for PayRep (decide before real money)

1. Do you support sub-accounts or virtual accounts under one customer? If yes, do we want locked goals as real sub-accounts?
2. Escrow for circles: one company escrow account per circle, or one pooled account with our ledger per circle? This needs legal sign-off; Savvy Bee is not a member, guarantor or insurer.
3. Interest: if goals earn interest, who pays it and how is it split across pots?
4. The integration questions (account opening, webhooks, transfers, limits, statements) are in `docs/BACKEND.md` section 9.

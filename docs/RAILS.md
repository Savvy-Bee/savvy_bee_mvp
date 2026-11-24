# Rails handoff: what's mocked, what to plug in

Every provider call goes through `src/rails/mock.ts`. Each mock function returns the provider's own payload shape (typed in `src/rails/types.ts`). To go live, write `src/rails/live.ts` with the same function names, move the calls to the server, and swap the import in `src/services.ts`. Nothing in the screens touches a provider.

Amounts: the app and ledger use **kobo**. Mono sends kobo. VTpass (and the Flutterwave fallback) take and return **naira**; PayRep TBC. The conversions happen in `services.ts`.

## The money model (one rule)

- **Savvy Bee Wallet = the only place money moves.** It's a real NUBAN in the user's name at PayRep.
- **Linked banks = view only.** Mono reads balances and transactions. The only way money leaves a linked bank is a user-approved Mono DirectPay debit into the wallet.
- **Capsules are ledger pots inside the wallet balance.** Moving to a capsule is an internal ledger entry; no money leaves the partner account.
- **Holds before provider calls.** Transfers and bills write a `held` debit first, then `posted` on success or `released` on failure or reversal. Never refund on a timeout: requery first.

## 1. Bank linking: Mono Connect v2

| Step | Mock | Live |
|---|---|---|
| Start | `mono.initiate` | `POST /v2/accounts/initiate` with `scope: "auth"`, returns `mono_url` |
| Widget | `MonoWidget` sheet + `mono.widgetLogin` | Open `mono_url` or the Connect SDK; it returns `code` |
| Exchange | `mono.auth(code)` | `POST /v2/accounts/auth`, store `data.id` (permanent) |
| Data | `mono.account`, `mono.transactions` | `GET /v2/accounts/{id}`, `/transactions` (add `x-realtime` on app open) |
| Reauth | Chaos mode sets `status: 'reauth'` | `mono.events.reauthorisation_required` webhook; `initiate` with `scope: "reauth"` |
| Unlink | `mono.unlink` | `POST /v2/accounts/{id}/unlink` |

Categorisation is on our side (`category` on each Txn). Mono also sells it at ₦100 per call.

## 2. Account numbers: PayRep (Flutterwave as fallback)

**PayRep is the banking partner** (`docs/MONEY_MODEL.md`). Its API is not public yet, so the browser mock below and the server's fallback client are Flutterwave-shaped. When PayRep's docs arrive, the server's `payrepBank` client gets wired; the payload shapes in `src/rails/types.ts` are placeholders for it.


- Created in `ensureWallet()` the first time BVN **or** NIN is verified (CBN Tier 1 needs one of them).
- Live: `POST /v3/virtual-account-numbers` with `bvn` or `nin`, `is_permanent: true`, `tx_ref: sbw_<userId>`.
- Inflows: `handleInflowWebhook()` mirrors the server handler: match `tx_ref`, dedupe on `flw_ref`, enforce the tier balance cap, credit the ledger. Live, verify the `verif-hash` header and re-fetch the transaction before crediting.
- Transfers out: name enquiry (`POST /v3/accounts/resolve`), then `POST /v3/transfers`. Fee table in `config.ts` is assumed.
- Partner bank name (`PayRep MFB`) and its bank code are assumptions in `config.ts` until PayRep confirms them.

## 3. KYC: Mono Lookup + tiers

| Tier | Needs | Send per day | Max balance |
|---|---|---|---|
| 0 | Phone only | none (no wallet) | n/a |
| 1 | BVN **or** NIN | ₦50,000 | ₦300,000 |
| 2 | BVN **and** NIN | ₦200,000 | ₦500,000 |
| 3 | Both + proof of address | ₦5,000,000 | no cap |

Figures from the CBN tiered KYC framework. Secondary sources disagree, so the binding numbers come from the issuing partner. They live only in `TIERS` in `config.ts`.

- BVN uses the NIBSS iGree consent flow: `POST /v2/lookup/bvn/initiate` → `/verify` (sends OTP to the BVN phone) → `/details` with the OTP. The session lasts 10 minutes and **every initiate is billed**, so the client validates 11 digits first.
- NIN: `POST /v3/lookup/nin`. Tier 2 can use `/v3/lookup/mashup` (BVN + NIN + DOB in one call).
- Address: vendor TBC. Mock goes `in_review`, then `verified` after 6 seconds.
- Face ID in the app is a device unlock and payment approval, not liveness. Selfie liveness for Tier 2 needs a vendor (Smile ID, Prembly, Dojah, YouVerify).
- Store BVN and NIN encrypted; the app only ever holds a masked copy.

## 4. Bills: VTpass (Flutterwave Bills as fallback)

- Catalogue in `BILLERS` and `VARIATIONS` (live: Service ID and Variation Codes APIs).
- Validate first: `POST /api/merchant-verify` returns the customer name and `Minimum_Amount`. The UI blocks payment until the name shows.
- Pay: `POST /api/pay`. `request_id` must start with Lagos time `YYYYMMDDHHII` (`vtRequestId()`).
- `delivered` → post the hold and show the token. `pending` → keep the hold and requery. `failed` or `reversed` (code `040`) → release the hold.
- VTpass webhooks are unsigned: treat them as a nudge to requery, never as proof.
- Sandbox meters work in the mock: `1111111111111` delivers, `201000000000` stays pending then settles, `300000000000` times out, `500000000000` fails.
- Betting top-ups are not in VTpass's catalogue, so they're left out.

## Demo controls

- **"I already have an account"** on the welcome screen loads the demo persona.
- **Request money** screen: simulate a payment into the NUBAN through the same webhook handler logic the server uses.

## Backend status

- The server lives in `server/` and is described in `docs/BACKEND.md`: ledger, webhooks, idempotency, transfers, bills, goals and bank linking are implemented there against mocked providers, with end-to-end tests. `server/src/providers/live.ts` holds the live clients for the calls above, not yet run against sandbox.
- The app still runs on the browser mocks until `services.ts` is switched to the API (BACKEND.md section 7).
- Not built anywhere yet: circles escrow, a real invest broker, savings rules execution, (Nahl on Claude is built server-side, `POST /v1/nahl/ask`; the app still uses the local rules in `src/nahl.ts` until it is wired to the API).

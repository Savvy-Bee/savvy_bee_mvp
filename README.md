# Savvy Bee MVP

The Savvy Bee app: all 46 demo screens plus the routes they imply (69 routes in total). See `docs/ROUTES.md` for the map.

- **Web app and mobile in one build.** Under 1024px it is the mobile app (bottom tabs). At 1024px and wider it is a desktop web app: sidebar navigation, a wide main column and Nahl in a panel on the right.
- **Frontend runs on mocks today.** The backend lives in `server/`. **Backend developer: start with `docs/BACKEND.md`.**

```
npm install
npm run dev      # local
npm test         # 18 tests: engine maths, Nahl, money flows on the mock rails
npm run build    # single-file dist/index.html
```

## Where things live

| Path | What |
|---|---|
| `src/config.ts` | KYC tier limits, wallet partner, fees. Compliance changes go here only. |
| `src/rails/` | Provider payload types, mocks (PayRep wallet, Mono, VTpass), synthetic data |
| `src/services.ts` | Money flows: link, KYC, wallet creation, inflow webhook, transfer, bills, pots |
| `src/engine.ts` | Pure maths: positions, safe-to-spend, budgets, heatmap, consequence of a spend |
| `src/nahl.ts` | Nahl's answers, computed from the engine |
| `src/seed.ts` | New-user state and the demo persona (₦1,575,900 combined) |
| `src/screens/` | UI |
| `docs/BACKEND.md` | Backend brief: scope, API contract, money rules, how to connect the app |
| `server/` | Backend skeleton: Express + Postgres, mocked providers, end-to-end tests |
| `docs/RAILS.md` | Provider notes (PayRep, Mono, VTpass) |
| `docs/ROUTES.md` | Every demo screen and extrapolated route |
| `docs/SCREENS-SPEC.md` | Copy and layout notes taken from the demo screenshots |

Design tokens come from the handoff's Alabaster design system (`src/theme.css`).

## Working on this repo (team)

- **Branches:** `main` is what's live. Work on a branch (`feature/spend-filters`, `fix/transfer-limit`), open a pull request, get one review, merge. Don't push straight to `main`.
- **Checks:** every pull request runs `.github/workflows/ci.yml` (typecheck, tests, build for the app and the API). Don't merge a red one.
- **Who owns what:** the app is `src/`; the backend is `server/` (see `docs/BACKEND.md`). Money rules live in `docs/MONEY_MODEL.md`: anything touching `server/src/ledger.ts`, `transfers.ts` or `webhooks.ts` needs a second reviewer.
- **Hosting the web app:** any static host connected to this repo. Build command `npm run build`, output folder `dist`. Every merge to `main` redeploys; pull requests get preview links.
- **Secrets:** never commit `.env` files or provider keys. Use the host's environment settings.

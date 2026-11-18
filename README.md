# Savvy Bee MVP

A clickable, working rebuild of the mysavvybee.com demo: onboarding, Home, Spend (wallet, linked banks, transfers, bills, budgets, heatmap, subscriptions), Save, Nahl and Hive. Invest is read-only.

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
| `src/rails/` | Provider payload types, mocks (Mono, Flutterwave, VTpass), synthetic data |
| `src/services.ts` | Money flows: link, KYC, wallet creation, inflow webhook, transfer, bills, pots |
| `src/engine.ts` | Pure maths: positions, safe-to-spend, budgets, heatmap, consequence of a spend |
| `src/nahl.ts` | Nahl's answers, computed from the engine |
| `src/seed.ts` | New-user state and the demo persona (₦1,575,900 combined) |
| `src/screens/` | UI |
| `docs/RAILS.md` | Handoff for the rails engineer |

Design tokens come from the handoff's Alabaster design system (`src/theme.css`).

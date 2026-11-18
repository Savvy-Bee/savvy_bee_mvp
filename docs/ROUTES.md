# Screen and route map

Every one of the demo's 46 screens, where it lives in the code, and the extra routes the demo implies but never shows. Open any of them from the **Screens** menu in the preview.

Tabs: `home`, `spend`, `save`, `invest`, `nahl`, `hive` (App.tsx). Every other route is in `src/routes.tsx`.

## Demo screens

| # | Demo screen | Route | File |
|---|---|---|---|
| 01 | Onboarding (welcome, intro, phone, code, checklist, steps 01–08, Safety Floor, armed) | stages | screens/onboarding.tsx |
| 02 | Open Wallet | `openWallet` | screens/homex.tsx |
| 03–07 | First runs: Home, Spend, Save, Invest, Nahl | tabs, new user | home, spend2, save2, invest2, nahl2 |
| 08 | Home (all 8 sections) | `home` tab | screens/home.tsx |
| 09 | Transactions (Activity) | `activity` | homex |
| 10 | Money Graph | `moneyGraph` | homex |
| 11 | Financial Twin (list + 3 archetypes) | `twin`, `twin {id}` | homex |
| 12 | Milestone Memory | `milestones` | homex |
| 13 | Scenarios (list + 6 scenarios) | `scenarios`, `scenario {id}` | homex |
| 14 | Shortfall Predictor (Goal forecast) | `forecast` | homex |
| 15 | Settings | `settings` | homex |
| 16 | Spend, Recurring, Heatmap, Edit budgets, Send / Pay | `spend` tab, `subs`, `heatmap`, `editBudgets`, `transfer` | spend2, transfer |
| 17 | Save | `save` tab | save2 |
| 18 | Save Together | `saveTogether` | save2 |
| 19 | Group Goal | `groupGoal {id}` | save2 |
| 20 | Group Detail (preview) | `groupPreview {id}` | circles |
| 21 | Group Decision | `decision` | circles |
| 22 | Savings Rules | `rules` | save2 |
| 23 | Savings Trust (Yield & safety) | `yield` | save2 |
| 24 | Circle Join | `join {id}` | circles |
| 25 | Savvy Circle | `circle` | circles |
| 26 | Cycle States (all 8) | `cycle` | circles |
| 27 | Compound Loop | `loop` | circles |
| 28 | Invite | `invite {name}` | circles |
| 29 | Nahl Group Register (group + private) | `register` | circles |
| 30 | Invest (Managed / Stocks) | `invest` tab | invest2 |
| 31 | My Portfolio | `portfolio` | invest2 |
| 32 | Stock Screener | `screener` | invest2 |
| 33 | Stock Detail | `stock {t}` | invest2 |
| 34 | Buy Order Ticket (market, limit, by naira, by shares) | `ticket {t, side: buy}` | invest2 |
| 35 | Sell Order Ticket | `ticket {t, side: sell}` | invest2 |
| 36 | Confirm Investment | `confirmInvest {amount}` | invest2 |
| 37 | Rebalance | `rebalance` | invest2 |
| 38 | Risk Profile (3 steps, adjust manually) | `riskProfile` | invest2 |
| 39 | Portfolio Simulation | `simulation` | invest2 |
| 40 | Quarterly Audit | `audit` | invest2 |
| 41 | Co-Own Asset | `coown {id}` | invest2 |
| 42 | Investment Circle (club) | `club {id}` | invest2 |
| 43 | Nahl Experience + Daily briefing | `nahl` tab, `briefing` | nahl2 |
| 44 | Hive (Circles, Group Goals, Invest Together, Co-Own, Marketplace) | `hive` tab | nahl2 |
| 45 | Trust & Escrow (how it works + audit log) | `trust` | circles |
| 46 | Design system | `src/theme.css`, `src/ui/kit*.tsx` | |

## Extrapolated (implied by the demo, not shown)

| Route | What it is |
|---|---|
| `search` | Global search across screens and transactions |
| `txn {id}` | Transaction detail: re-categorise, split, report |
| `setting {page}` | Personal details, Payments & limits, Security, Privacy & data, Nahl, Notifications, Appearance, Help, Legal, Close account |
| `momentum`, `paydayPlan`, `cscs` | Momentum explainer, the payday split, CSCS import |
| `accounts`, `budget {cat}`, `safe` | All accounts, budget category detail, safe-to-spend breakdown |
| `wallet`, `fund`, `bills`, `receipt`, `linkBank`, `bank`, `kyc`, `floor` | Wallet, add money, VTpass bills, Mono linking, KYC tiers (from the first build) |
| `goal {id}`, `goalNew`, `lock`, `hedge {id}` | Capsule detail, new capsule, lock spectrum, SavvyDollar / GoldNest |
| `newGroup {kind}`, `stress` | Create a group goal or circle, circle stress preview |
| `fundDetail {id}`, `funds`, `invPage {page}` | Fund pages, and Discover, Watchlist, Portfolio story, Income yield, Tax, Risk drift, Earnings & events, Custody & proof, Statements, News |
| `nahlHistory` | Past Nahl conversations |

Static content for markets, circles, co-ownership, archetypes and scenarios is in `src/data/demo.ts`. Money that the engine models (wallet, banks, budgets, goals, holdings) is live: buying a stock, paying a bill or moving to a capsule changes every screen that shows it.

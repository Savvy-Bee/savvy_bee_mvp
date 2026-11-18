# Savvy Bee API

Backend skeleton for the Savvy Bee app. Read `../docs/BACKEND.md` first: it is the brief, the API contract and the plan.

```bash
npm install
npm test        # end-to-end tests, in-memory Postgres, mock providers
npm run dev     # :8080
```

Set `DATABASE_URL` for a real Postgres (`npm run migrate` applies `db/schema.sql`). Set `PROVIDERS=live` plus the keys in `.env.example` once each provider's sandbox is verified.

# Deploying Savvy Bee (staging)

The repo stays **private**. Render deploys private GitHub organisation repos on its free plan (Vercel's free plan does not), so one Render account hosts both the app and the API from `render.yaml`.

## One-time setup (about 15 minutes)

1. **Render:** sign up at render.com with GitHub. When asked, install the Render GitHub app on the **Savvy-Bee** organisation and give it access to `savvy_bee_mvp` only.
2. **New → Blueprint →** pick `savvy_bee_mvp`. Render reads `render.yaml` and creates two services: `savvy-bee-web` (the app) and `savvy-bee-api` (the backend).
3. It asks for the `sync: false` values. For the first deploy, leave them **all empty**:
   - App runs on demo data, same as the website demo.
   - API runs on in-memory Postgres with the demo persona; Nahl runs on its rules (no Anthropic spend).
4. Deploy. You get two links, like `https://savvy-bee-web.onrender.com` and `https://savvy-bee-api.onrender.com/health`.

## Later, as accounts come in

| When you have | Set on | Key |
|---|---|---|
| Supabase project | `savvy-bee-api` | `DATABASE_URL` = Supabase → Project settings → Database → connection string (URI), ending `?sslmode=require`. Data then survives restarts. |
| The app wired to the API | `savvy-bee-web` | `VITE_API_URL` = the API link. Then set `CORS_ORIGIN` on the API to the app link. |
| An Anthropic key with budget | `savvy-bee-api` | `ANTHROPIC_API_KEY`. Set a monthly spend limit in the Anthropic console first. |
| Mono / PayRep / VTpass sandbox keys | `savvy-bee-api` | See `server/.env.example`. Keep `PROVIDERS=mock` until each one is tested. |

## Things to know

- **Free API instances sleep** after 15 minutes idle; the first request then takes ~30 to 60 seconds. Open `/health` a minute before a demo.
- **Without `DATABASE_URL`, every restart wipes data** and reloads the demo persona. That is fine for a demo, not for testers.
- **Before real users:** remove `SEED_DEMO`, set `PROVIDERS=live` only per tested provider, move to a paid instance (no sleeping), and confirm the region with the team (Nigeria Data Protection Act: personal data must be in a known region).

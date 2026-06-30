# Deploy — Minhas Finanças

Stack (ADR-002): **Supabase** (Postgres + Auth) · **Render** (Node API) · **Vercel** (React SPA). All free tier.

Prerequisites: the Supabase project from `supabase/migrations/0001_init.sql` is provisioned and you have its `SUPABASE_JWT_SECRET`, `DATABASE_URL`, `Project URL`, and `anon key`.

---

## 1. Push the code to GitHub

```bash
git init                       # already done in this repo
git add -A && git commit -m "..."   # already committed
gh repo create yuri-financas --private --source=. --push
# or: create an empty repo on github.com, then:
#   git remote add origin git@github.com:<you>/yuri-financas.git
#   git push -u origin main
```

## 2. Deploy the API on Render

1. [render.com](https://render.com) → sign in with GitHub.
2. **New +** → **Blueprint** → pick the `yuri-financas` repo. Render reads `render.yaml`
   and proposes the `pft-api` web service. Click **Apply**.
3. In the service → **Environment**, set the three secret variables:
   - `SUPABASE_JWT_SECRET` — Supabase → Settings → API → JWT Secret
   - `DATABASE_URL` — Supabase → Settings → Database → Connection string (URI), with your password
   - `ALLOWED_ORIGINS` — your Vercel URL once known (e.g. `https://yuri-financas.vercel.app`).
     You can set a placeholder now and update after step 3.
4. Wait for the deploy to go green. Note the service URL, e.g. `https://pft-api.onrender.com`.
   Verify: open `https://pft-api.onrender.com/health` → `{"status":"ok"}`.

> Render free services sleep after ~15 min idle; the first request after that is slow (cold start).

## 3. Deploy the SPA

### Option A — Render Static Site (recommended; GitHub already linked)

1. Render → **New +** → **Static Site** → pick `yuri-financas`.
2. Settings:
   - **Root Directory**: _(leave blank — repo root)_
   - **Build Command**: `npm install && npm run build -w @pft/web`
   - **Publish Directory**: `apps/web/dist`
3. **Environment** → add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
   `VITE_API_BASE_URL` (the Render API URL).
4. After it deploys → **Settings → Redirects/Rewrites** → Add rule:
   Source `/*`, Destination `/index.html`, Action **Rewrite** (SPA routing).
5. Note the URL, e.g. `https://pft-web.onrender.com`.

(The `render.yaml` blueprint also defines `pft-web`, so a Blueprint sync creates
it automatically — just fill the three `VITE_` vars.)

### Option B — Vercel

(Other free hosts that link to GitHub work the same way: Netlify, Cloudflare Pages.)

1. [vercel.com](https://vercel.com) → sign in with GitHub → **Add New… → Project** → import `yuri-financas`.
2. Vercel reads `vercel.json` (build from the workspace, output `apps/web/dist`, SPA rewrites). Leave defaults.
3. **Environment Variables** → add:
   - `VITE_SUPABASE_URL` — Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` — Supabase anon key
   - `VITE_API_BASE_URL` — your Render API URL from step 2 (e.g. `https://pft-api.onrender.com`)
4. **Deploy**. Note the URL, e.g. `https://yuri-financas.vercel.app`.

## 4. Close the loop (CORS)

Set Render's `ALLOWED_ORIGINS` to the exact Vercel URL from step 3 and let the API redeploy.

## 5. Verify end to end (also from your phone)

1. Open the Vercel URL on your phone → log in with your Supabase email/password.
2. **Metas** → set starting balance, minimum reserve, monthly investment goal → save.
3. **Lançar** → add an expense; **Painel** → the projection and traffic light update.
4. Reopen later / on another device → your data is still there (Supabase persistence).

## Redeploy

Push to `main` → Vercel and Render redeploy automatically. No secrets are committed
(`.env` is gitignored); all secrets live in the provider dashboards.

## Local development

```bash
cp .env.example .env   # fill values
npm install
npm start -w @pft/api  # API on :3000
npm run dev -w @pft/web # SPA on :5173 (set VITE_API_BASE_URL=http://localhost:3000)
```

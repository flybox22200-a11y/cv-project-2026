# QuoteLens: AI car-damage quotes

Monorepo:
- `web/`: Next.js dashboard, public business sites (`/b/<slug>`), Gemini chatbot, quote form
- `api/`: FastAPI service: YOLO (CarDD `best.pt`), severity from box area, Gemini description, pricing, Resend email
- `supabase/migrations/0001_init.sql`: schema, RLS, storage buckets, default pricing seed

## 1. Supabase
1. Create a project. In the **SQL Editor**, paste and run `supabase/migrations/0001_init.sql`.
2. Go to **Authentication → URL Configuration**. Set the Site URL to your web URL (`http://localhost:3000` for local) and add `<web-url>/auth/callback` to the redirect URLs.
3. Optional for local testing: **Authentication → Providers → Email**, turn off "Confirm email".

## 2. API (FastAPI)
```bash
cd api
cp .env.example .env        # fill in the values
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn main:app --port 8000
```

## 3. Web (Next.js)
```bash
cd web
cp .env.example .env.local  # fill in the values
npm install
npm run dev
```
Sign up, create your business, set your prices, tick **Published**, then open `/b/<slug>`.

## 4. Deploy on Railway
1. Push this folder to a GitHub repo.
2. In Railway, create a new project from the GitHub repo and add **two services**:
   - `api`: Root Directory `api` (builds from the Dockerfile). Add the env vars from `api/.env.example`. Generate a domain, or use private networking.
   - `web`: Root Directory `web`. Add the env vars from `web/.env.example`. Set `ASSESS_API_URL` to the api URL (for example `http://api.railway.internal:8000` with `PORT=8000` set on api) and `NEXT_PUBLIC_SITE_URL` to the web's public URL.
3. Update the Supabase Auth Site URL and redirect URLs to the Railway web URL.

`ASSESS_API_SECRET` must be the same on both services. Generate one with `openssl rand -hex 32`.

## Resend note
Without a verified domain, Resend only sends to your own account email, using `onboarding@resend.dev` as the sender.
To email real customers, verify a domain in Resend and set `RESEND_FROM_EMAIL="Shop <quotes@yourdomain.com>"`.

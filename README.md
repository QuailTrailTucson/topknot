# Topknot

CRM for trades and home-service shops, by Quail Trail. Next.js web app (phone-first, installable to the home screen) on Supabase.

- Database, logins, security rules and server logic: Supabase project **Topknot** (`ubchwomtburslefaxnqu`). See the project doc `claude/topknot-supabase-build.md`.
- Screens: this repo. Hosted on Vercel.

## Run it locally

```bash
npm install
cp .env.example .env.local   # Supabase URL + publishable key (safe to share; the database rules do the protecting)
npm run dev
```

## Put it on Vercel

1. Import this GitHub repo in Vercel (framework: Next.js, no other settings).
2. Add the two environment variables from `.env.example`.
3. Deploy. Vercel gives you a `*.vercel.app` address to test on.
4. When you're ready to leave Bubble: in Vercel → Domains, add `app.topknottrades.com`, then at Porkbun change the `app` CNAME from `app.bubble.io` to the value Vercel shows.

## Supabase settings to set by hand (Authentication → URL Configuration)

- **Site URL:** your Vercel address now, `https://app.topknottrades.com` after the move.
- **Redirect URLs:** add `https://<your-vercel-address>/auth/callback` and `https://app.topknottrades.com/auth/callback`.
- **Email confirmation:** on or off, your call. The app handles both (if on, the shop is made when they click the email link).

## Make yourself the admin

Sign up once, then in Supabase → SQL editor:

```sql
update profiles set is_admin = true
where id = (select id from auth.users where email = 'YOUR LOGIN EMAIL');
```

## What's built

Welcome, sign up, log in, password reset, pick your plan, paused page, dashboard, jobs (status steps + invoice on complete), customers, estimates (Good/Better/Best, sold/lost, book the job), invoices (lines, tax, record payment, reminder text), settings (shop defaults, contact and pay lines, feature switches, logo, techs, job types, feedback), account (plan, team, CSV export, change trade, cancel/undo), admin (shops, status, plan, prices), public pay page and estimate review page.

## Not built yet

Dispatch board, routes, service records, memberships, pricebook page, seasons, reports, tech app, public booking page, demo, teammate invites, Spanish, sending queued emails and texts, Bubble data import.

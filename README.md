# Topknot

CRM for trades and home-service shops, by Quail Trail. Next.js web app (phone-first, installable to the home screen) on Supabase.

- Database, logins, security rules and server logic: Supabase project **Topknot** (`ubchwomtburslefaxnqu`). See the project doc `claude/topknot-supabase-build.md`.
- **Every database change is in `supabase/migrations/`**, in order. Running them on an empty Supabase project rebuilds the whole database (tables, security rules, functions, timers). New changes: apply them as a named migration in Supabase, then add the same file here.
- Screens: this repo. Hosted on Vercel (auto-deploys from `main`).
- No secret or service-role key is used anywhere. The app only needs the two public values in `.env.example`; every query runs as the signed-in user, and the database rules do the protecting.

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
4. Domain: `app.topknottrades.com` is set in Vercel → Domains, with the `app` CNAME at Porkbun pointing to Vercel.

## Supabase settings to set by hand (Authentication → URL Configuration)

- **Site URL:** `https://app.topknottrades.com`.
- **Redirect URLs:** add `https://<your-vercel-address>/auth/callback` and `https://app.topknottrades.com/auth/callback`.
- **Email confirmation:** on or off, your call. The app handles both (if on, the shop is made when they click the email link).

## Admin

Only the login whose email matches `app_settings.admin_email` can be admin (the database refuses the flag on anyone else). On a fresh database, sign up with that email, then in Supabase → SQL editor:

```sql
update profiles set is_admin = true
where id = (select id from auth.users where email = (select admin_email from app_settings));
```

## What's built

Welcome, sign up, log in, password reset, pick your plan, paused page, dashboard, dispatch, jobs, customers (with CSV import), estimates (Good/Better/Best), invoices, pricebook, routes, service records, memberships, seasons, reports, subs (roofing), tech view, public booking / pay / estimate pages, demo shops, teammates, settings, account (plan, team, export, cancel), messages with Topknot, admin (shops, users, messages). English and Spanish throughout.

## Not built yet

Sending queued emails (waiting on a Resend key), texts sent by Topknot (Twilio), Stripe card payments, QuickBooks sync. Build history and open items: project doc `claude/topknot-supabase-build.md`.

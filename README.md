# الصفا والمروة — نظام إدارة محل الذهب

A static, Arabic (RTL) gold-shop management app for daily sales, purchases, cash-safe
movements, and per-day history. Built with React, Vite, TypeScript, Tailwind CSS, React
Router and Supabase.

## Features

- **الرئيسية (Dashboard)** — today's date, current safe balance, sales/purchases totals and
  counts, latest movements.
- **تسجيل العمليات (Operations)** — record one or many sale/purchase rows with product name,
  weight, karat, amount and gold price, then save them all in a single atomic batch. Sales
  add to the safe, purchases subtract from it.
- **الخزنة اليوم (Safe)** — view today's movements and add/deduct cash manually with a
  description. Withdrawals cannot exceed the balance.
- **سجل الأيام (History)** — every day's opening balance, sales, purchases, additions,
  deductions and closing balance; open any day for its full transactions and movements.

Business rules are enforced by atomic PostgreSQL functions (`open_business_day`,
`record_gold_transaction`, `record_manual_adjustment`), not in the browser:

- Each day's opening balance is entered manually; it is never assumed from yesterday.
- Every transaction updates the safe exactly once and is idempotent via a unique
  `request_id`.
- Historical days are never rewritten.
- Closing = opening + sales − purchases + additions − deductions.
- All amounts are stored as `numeric(14,2)` in EGP.

## Stack

React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router (HashRouter) ·
TanStack Query · Supabase (Postgres, Auth, RLS) · Lucide icons.

## Local development

```sh
npm install
cp .env.example .env   # then fill in your Supabase values
npm run dev
```

Environment variables (see `.env.example`):

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL, e.g. `https://<ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key — safe in the browser |
| `VITE_BASE_PATH` | `/` locally; `/<repo-name>/` for a GitHub Pages project site |

Never put the `service_role`/secret key in any `VITE_*` variable or in this repo.

## Database

The schema is applied to the Supabase project **golden** (`tmswzcxfrybkcndawzsh`). The
source of truth is [`drizzle/migrations/0000_safe_management.sql`](drizzle/migrations/0000_safe_management.sql).

It creates:

- `business_days` — opening/closing balances and daily totals.
- `transactions` — sales and purchases (product, weight, karat, amount, the gold price
  per gram at the time of the transaction, and optional notes).
- `safe_transactions` — every balance movement (opening, sale, purchase, manual add/deduct).
- Atomic functions and RLS read policies for signed-in users.

To recreate it on another project, run that SQL file in the Supabase SQL editor.

### Accounts

There is a single shared password, `gold2026`. The login page asks only for that password.
On first login the app creates the internal Supabase user automatically, then signs in.

- The password is hard-coded in the frontend bundle, so it only keeps casual users out — it
  is not real security. Anyone who reads the JavaScript can find it.
- For proper per-user security, replace this with Supabase email/password accounts.
- Supabase enforces a minimum password length of 6 characters (platform limit).

## Scripts

```sh
npm run dev        # start Vite dev server
npm run build      # production build to dist/
npm run preview    # preview the production build
npm run lint       # ESLint + Prettier
npm run format     # format with Prettier
npm test           # Vitest
```

## Testing

```sh
npm test
```

The suite covers money formatting, movement direction handling, movement labels, and the
Cairo "today" helper. For end-to-end checks, open a business day, record a sale and a
purchase, add and deduct cash, then confirm the balance and history match the formula.

## Deploy to GitHub Pages

Routing uses `HashRouter`, so no server rewrites are needed on GitHub Pages.

1. Push to `main`.
2. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Repo → **Settings → Secrets and variables → Actions** → add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds
   with `VITE_BASE_PATH=/<repo-name>/` and deploys `dist/` on every push to `main`.
5. In Supabase **Authentication → URL Configuration**, set the Site URL and add the Pages
   URL (`https://<user>.github.io/<repo>/`) to the redirect allow-list.

For a user/organization page (`https://<user>.github.io/`), set `VITE_BASE_PATH` to `/`.

## Security

- RLS is enabled; the browser only uses the publishable key.
- The `service_role` key must never reach frontend code.
- If a Supabase personal access token was ever shared in plain text, rotate it at
  <https://supabase.com/dashboard/account/tokens>.

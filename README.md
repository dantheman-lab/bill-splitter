# Bill Splitter

A Next.js app for splitting a bill, tax and tip between people. Sign in with email and password, save splits, and look back at them on the History page. Data is stored in Supabase. Includes light and dark themes (follows your system setting; the toggle remembers your choice).

## Supabase setup (one time)

1. Create a free project at https://supabase.com.
2. **Database:** open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates the `splits` table with row-level security so each user only sees their own splits.
3. **No email confirmation:** go to **Authentication → Sign In / Providers → Email** and turn **Confirm email** off, then save.
4. **Keys:** copy `.env.example` to `.env.local` and fill in the project URL and the **anon** (or **publishable**) key from **Project Settings → API**. Never use the `service_role` / secret key here. `.env.local` is git-ignored.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000 and create an account.

## Features

- **Login:** email and password sign-in and sign-up; every page requires sign-in.
- **Split evenly** or **split by item** (tick who shared each item; tax and tip are shared in proportion to what each person ordered).
- Tip presets (0/15/18/20/25%) or a custom percent, before or after tax.
- **Save to history:** name a split and save it; the **History** page lists your splits, newest first, with each person's share. Splits can be deleted.
- Amounts are computed in cents, so shares always add up to the exact total.

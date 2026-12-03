# MEMEKH 🇰🇭 · Your Mood. Your Meme. Your Community.

Khmer & English meme studio + community for Cambodian Gen Z. Built to run on free tiers ($0–$30/month).

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · HTML5 Canvas · Zod · Lucide · Vercel.
No paid APIs, no AI key, no payments, **no service-role key anywhere in the codebase**.

---

## What works today (and what was verified)

| Area | Status |
|---|---|
| Meme Studio (Canvas): templates, upload, multi-layer text, Khmer fonts, drag, undo/redo, zoom, PNG export, Web Share | ✅ Verified in headless Chromium: Khmer renders correctly in the exported PNG |
| Khmer / English UI (English default, Khmer one click away, cookie-persisted, type-checked key parity) | ✅ Verified on all 19 routes at 390 px and 1360 px |
| Light / dark theme, responsive layouts, skeletons, empty/error/404 states | ✅ |
| SQL schema, RLS on every table, triggers, rate limits, trending/leaderboard functions | ✅ **38 automated tests** run the real migrations in an in-process Postgres (PGlite) |
| Auth, publish, reactions, comments, saves, reports, battles, admin | ⚠️ Code complete and type-checked, but **not exercised end-to-end here**, because it needs a live Supabase project. Follow the checklist in [`docs/PRODUCTION_CHECKLIST.md`](docs/PRODUCTION_CHECKLIST.md) |
| Vercel deployment | ⚠️ Not deployed from this environment (no credentials). Steps below |

Without Supabase credentials the app still runs: the Studio works fully; discovery pages show **clearly badged DEMO content** and a banner. Demo numbers are never presented as real.

---

## 1. Run locally

```bash
npm install
cp .env.example .env.local        # fill in the 2 Supabase values (see §2); optional for a UI-only preview
npm run dev                       # http://localhost:3000
```

Useful scripts

| Command | Purpose |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests + **database/RLS tests** (no Docker or Supabase needed) |
| `npm run build` | Production build |
| `npm run check` | All of the above |
| `npm run templates` | Regenerate the original starter templates in `public/templates` |

## 2. Supabase setup (free tier)

1. Create a project at <https://supabase.com> (free plan). Region: **Singapore** is closest to Cambodia.
2. **SQL**: open *SQL Editor* and run, in order, the files in `supabase/migrations/`:
   `0001_schema.sql` → `0002_functions.sql` → `0003_rls.sql` → `0004_storage.sql` → `0005_delete_account.sql` → `0006_follows.sql` → `0007_notifications.sql` → `0008_onboarding.sql`, then `supabase/seed.sql`.
   **Shortcut:** paste the single file `supabase/setup.sql` (all of the above in the right order) into a *fresh* project. If you see `relation ... does not exist`, a migration was skipped: run them in order, not `seed.sql` alone.
   (Or with the CLI: `supabase link --project-ref <ref> && supabase db push`, then run `seed.sql`.)
3. **API keys**: *Project Settings → API*. Copy **Project URL** and the **publishable** (or legacy `anon`) key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   Both are public by design; security comes from RLS. **Never** put a `service_role` key in this project.
4. **Auth → URL Configuration**: Site URL = your production URL; add Redirect URLs
   `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` (needed for e-mail confirmation and password reset).
5. **Auth → Providers → Email**: keep *Confirm email* ON for production (the register flow handles both modes).
   Supabase's built-in mailer is rate-limited, so add a custom SMTP provider before launch.
6. **First admin**: register normally, then promote yourself once in the SQL editor
   (clients can never do this; a trigger blocks role changes unless the caller is already an admin):
   ```sql
   update public.profiles set role = 'admin' where username = 'your_username';
   ```
   After that, manage roles from `/admin/users`.
7. **Storage**: buckets `memes`, `avatars`, `templates` are created by `0004_storage.sql` (public read; users can only write inside their own `<uid>/` folder; size and MIME limits enforced by Storage; PNG/JPEG/WebP only, **no SVG/executables**).

## 3. Deploy on Vercel (free Hobby plan)

1. Push this repo to GitHub → <https://vercel.com/new> → import. Framework preset: Next.js (auto-detected).
2. Add Environment Variables (Production + Preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` (`https://your-domain`).
3. Deploy. Then update the Supabase Auth Site URL / redirect URLs to the final domain.
4. Optional: add your domain under *Settings → Domains*.
5. Run through [`docs/PRODUCTION_CHECKLIST.md`](docs/PRODUCTION_CHECKLIST.md).

Estimated cost: Vercel Hobby $0 + Supabase Free $0 (+ domain ≈ $10–15/yr, SMTP free tiers exist). Supabase Free pauses after a week of inactivity, so Pro ($25) is the first upgrade once you have real users.

---

## Architecture

```
src/
  app/            routes (App Router) + server components; admin/*, battle/*, meme/[id] …
  actions/        server actions (all writes): auth, community, memes, battles, settings, admin
  components/     ui/ (shadcn-style primitives), layout/, memes/, studio/, admin/, auth/, providers/
  lib/
    editor/       Canvas engine: render, text wrapping (Khmer-aware), fonts, image validation, undo/redo
    services/     server-side data access (memes, catalog, battles, profiles)
    supabase/     browser/server clients + env (public values only)
    i18n/         en.ts + km.ts (km is typed against en → missing keys fail the build)
    auth/         session + role guards (role always read from the DB)
    validation.ts Zod schemas for every write
  types/          database row types
supabase/
  migrations/     0001 schema · 0002 functions/triggers/RPC · 0003 RLS · 0004 storage
  seed.sql        categories, starter templates, settings (no fake users/memes)
tests/            editor unit tests + DB/RLS tests (PGlite)
public/templates  original starter template art (generated by scripts/generate-templates.mjs)
```

### Security model
- **RLS on all 12 tables** (+ battle_entries); a test fails the build if any public table lacks it.
- **Roles never come from the client.** `handle_new_user` always creates `role='user'`; a trigger blocks role/ban edits by non-admins; every admin action re-checks the role server-side *and* RLS enforces it independently.
- **One reaction per type / save / report / vote** are `UNIQUE` constraints, so races can't duplicate them.
- **Battle integrity** (DB triggers): battle must be `active` and inside its dates, the meme must be an entry, no voting for your own entry, one vote per user per battle, votes can't be changed/deleted by users, and individual votes are private (leaderboard exposes counts only).
- **Rate limits are enforced in the database** (memes 10/h, comments 15/5 min, reports 10/h, reactions & saves 60/min), so they work on serverless and can't be bypassed from the browser.
- **XSS:** user text is stored as plain text and rendered as React text nodes; there is no `dangerouslySetInnerHTML` on user data (the only one is the static theme-flash script).
- **Uploads:** client checks real file signatures (not just extension/MIME), 10 MB cap, 1600 px working size; Storage enforces MIME + size server-side; paths are scoped to the user's folder; SVG is not accepted from users.
- Security headers (HSTS, nosniff, frame deny, referrer policy, permissions policy) in `next.config.ts`.
- Open redirects are blocked (`safeRedirectPath`). Password reset never reveals whether an e-mail exists.

**Known limitations (honest list)**
- View counts are only deduplicated per browser (6 h cookie) and the RPC is public, so they're inflatable; they carry a small weight (0.2) in trending for that reason.
- No CAPTCHA yet. Add Supabase Auth CAPTCHA (hCaptcha/Turnstile) or Vercel BotID if sign-up spam appears.
- There is no automated image moderation; moderation is report-driven (admin queue). Consider a classifier before large-scale growth.
- Legal pages are starter templates and need review plus your contact details.
- Account deletion is self-service (Settings → Danger zone) via the `delete_my_account()` SQL function (`0005`); it removes the user's uploads and cascades all their content. The last admin cannot delete themselves.

### Trending formula (transparent, computed in SQL: `list_memes`)
`score = (3 × reactions + 5 × comments + 0.2 × views) ÷ (hours since posted + 2) ^ 1.5` ("Today" = memes from the last 24 h, "Week" = 7 days).

### Monetization-ready (nothing is implemented or billed)
Schema has dormant columns `meme_templates.is_premium`, `meme_templates.sponsor_name`, `meme_battles.is_sponsored`; `site_settings` is a place for feature flags; actions/services are isolated so an AI-caption service, subscription tier or ad slot can be added without touching the Studio or RLS model.

## License
Starter template art in `public/templates` is original to this project. Add your own license.

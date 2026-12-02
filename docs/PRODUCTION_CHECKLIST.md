# Production testing checklist

Run after the first deploy with a real Supabase project. Use two normal accounts (A, B) and one admin.
Mark each item; anything failing is a launch blocker.

## Setup
- [ ] Migrations `0001–0004` + `seed.sql` ran without errors; `select count(*) from categories` = 8, `meme_templates` ≥ 10
- [ ] Supabase *Security Advisor* shows no "RLS disabled" findings
- [ ] Env vars set on Vercel (Production + Preview); no `service_role` key anywhere (`git grep -i service_role` → only README text)
- [ ] Auth Site URL + redirect URLs point at the production domain; custom SMTP configured

## Auth
- [ ] Register A → confirmation e-mail arrives → link lands signed in → profile row exists with `role='user'`
- [ ] Register with username taken / invalid / weak password → friendly Khmer + English errors
- [ ] Wrong password shows a generic error; logout works; `/saved`, `/settings` ask to log in when signed out
- [ ] Forgot password → e-mail → `/reset-password` → new password works
- [ ] In the browser console, try `supabase.from('profiles').update({role:'admin'})` as A → **fails** (403/42501)

## Studio
- [ ] Desktop + phone: pick template, edit top/bottom Khmer text, change fonts/size/colours/outline, drag, undo/redo, zoom
- [ ] Type long unspaced Khmer: wraps without broken clusters; mixed Khmer + English + emoji OK
- [ ] Download PNG opens correctly; text matches the preview exactly (fonts loaded)
- [ ] Upload: 12 MB file rejected; renamed `.exe`/`.svg`/`.html` as `.png` rejected; 6000×4000 JPEG loads (downscaled) and exports
- [ ] Share on a phone opens the native share sheet; desktop falls back to download

## Community
- [ ] A publishes a meme (title/category/language) → appears on Home, Explore, category and profile
- [ ] Anonymous visitor sees it, cannot react/comment (redirected to login)
- [ ] B likes + laughs (toggle on/off), comments, saves, shares link; counts update; duplicates impossible (double-click fast)
- [ ] Comment containing `<script>alert(1)</script>` renders as text
- [ ] B reports A's meme; second report on same meme says "already reported"
- [ ] 11th publish within an hour → "too fast" message
- [ ] View count increments once per 6 h per browser
- [ ] Trending Today/Week/Latest/Popular show real data; empty windows show an empty state
- [ ] Search finds by title; `%` and `_` are treated literally

## Battles
- [ ] Admin creates battle (status `active`, dates around now) → visible on `/battle`
- [ ] A and B each submit one meme (second submission rejected)
- [ ] A cannot vote for own entry; B votes once; second vote and vote-change rejected; counts update live (~15 s) on both sessions
- [ ] After `end_at`, voting and submitting are rejected; battle moves to "Past"
- [ ] Draft battles are invisible to non-admins

## Admin / moderation
- [ ] Promote first admin via SQL; `/admin` for a normal user → "403"
- [ ] Overview counts match reality; Memes: hide / restore / remove with confirmation; removed meme disappears for the public but still shows for its author
- [ ] Reports queue: resolve (removes meme) and dismiss; moderator role can see only Memes/Reports
- [ ] Categories, Templates (URL + upload), Users (role change, suspend → suspended user can't post/comment/react), Battles, Site settings (announcement banner shows in the right language; publishing closed blocks new memes)

## i18n, SEO, performance
- [ ] KH ⇄ EN switch persists after reload on every page; no untranslated labels
- [ ] View-source of `/meme/<id>`: `og:title`, `og:image`, canonical present; `/sitemap.xml`, `/robots.txt` load
- [ ] Lighthouse mobile ≥ 90 for Performance/Accessibility on `/` and `/explore` (throttled 4G)
- [ ] 404 page, error boundary (`/meme/not-a-uuid`) look right

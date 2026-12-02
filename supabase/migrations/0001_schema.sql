-- MEMEKH schema. Run in order: 0001 → 0004, then seed.sql.

-- ───────── enums ─────────
create type public.user_role as enum ('user', 'moderator', 'admin');
create type public.meme_status as enum ('published', 'hidden', 'removed');
create type public.reaction_kind as enum ('like', 'laugh');
create type public.battle_status as enum ('draft', 'active', 'ended');
create type public.report_status as enum ('pending', 'resolved', 'dismissed');
create type public.content_lang as enum ('km', 'en');

-- ───────── profiles ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  role public.user_role not null default 'user',
  is_banned boolean not null default false,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_display_name_len check (char_length(display_name) <= 50),
  constraint profiles_bio_len check (char_length(bio) <= 300)
);
create unique index profiles_username_key on public.profiles (lower(username));

-- ───────── categories ─────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_km text,
  slug text not null unique,
  description text not null default '',
  created_at timestamptz not null default now(),
  constraint categories_slug_format check (slug ~ '^[a-z0-9-]{2,40}$')
);

-- ───────── meme templates ─────────
create table public.meme_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null,
  category_id uuid references public.categories(id) on delete set null,
  language public.content_lang not null default 'km',
  is_active boolean not null default true,
  is_premium boolean not null default false,       -- monetization-ready, unused in MVP
  sponsor_name text,                               -- monetization-ready, unused in MVP
  created_at timestamptz not null default now(),
  constraint meme_templates_title_len check (char_length(title) between 1 and 80)
);
create index meme_templates_category_idx on public.meme_templates (category_id);
create index meme_templates_active_idx on public.meme_templates (is_active, created_at desc);

-- ───────── memes ─────────
create table public.memes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  image_url text not null,
  thumbnail_url text,
  category_id uuid references public.categories(id) on delete set null,
  language public.content_lang not null default 'km',
  status public.meme_status not null default 'published',
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memes_title_len check (char_length(title) between 1 and 120),
  constraint memes_views_nonneg check (views >= 0)
);
create index memes_user_idx on public.memes (user_id, created_at desc);
create index memes_status_created_idx on public.memes (status, created_at desc);
create index memes_category_idx on public.memes (category_id, created_at desc);

-- ───────── reactions ─────────
create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meme_id uuid not null references public.memes(id) on delete cascade,
  reaction_type public.reaction_kind not null,
  created_at timestamptz not null default now(),
  constraint reactions_unique unique (user_id, meme_id, reaction_type)
);
create index reactions_meme_idx on public.reactions (meme_id, reaction_type);

-- ───────── comments ─────────
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meme_id uuid not null references public.memes(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  constraint comments_len check (char_length(btrim(content)) between 1 and 500)
);
create index comments_meme_idx on public.comments (meme_id, created_at desc);
create index comments_user_idx on public.comments (user_id, created_at desc);

-- ───────── saved memes ─────────
create table public.saved_memes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meme_id uuid not null references public.memes(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint saved_unique unique (user_id, meme_id)
);
create index saved_user_idx on public.saved_memes (user_id, created_at desc);

-- ───────── battles ─────────
create table public.meme_battles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  start_at timestamptz not null,
  end_at timestamptz not null,
  status public.battle_status not null default 'draft',
  is_sponsored boolean not null default false,     -- monetization-ready, unused in MVP
  created_at timestamptz not null default now(),
  constraint battles_dates check (end_at > start_at),
  constraint battles_title_len check (char_length(title) between 1 and 100)
);
create index battles_status_idx on public.meme_battles (status, end_at);

create table public.battle_entries (
  id uuid primary key default gen_random_uuid(),
  battle_id uuid not null references public.meme_battles(id) on delete cascade,
  meme_id uuid not null references public.memes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint entries_unique_meme unique (battle_id, meme_id),
  constraint entries_one_per_user unique (battle_id, user_id)
);
create index entries_battle_idx on public.battle_entries (battle_id);

create table public.meme_votes (
  id uuid primary key default gen_random_uuid(),
  battle_id uuid not null references public.meme_battles(id) on delete cascade,
  meme_id uuid not null references public.memes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint votes_one_per_user_per_battle unique (battle_id, user_id)
);
create index votes_battle_meme_idx on public.meme_votes (battle_id, meme_id);

-- ───────── reports ─────────
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  meme_id uuid not null references public.memes(id) on delete cascade,
  reason text not null,
  status public.report_status not null default 'pending',
  created_at timestamptz not null default now(),
  constraint reports_reason_len check (char_length(btrim(reason)) between 3 and 500),
  constraint reports_unique unique (reporter_id, meme_id)
);
create index reports_status_idx on public.reports (status, created_at desc);

-- ───────── site settings ─────────
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

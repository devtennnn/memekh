-- ===== migrations/0001_schema.sql =====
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

-- ===== migrations/0002_functions.sql =====
-- Helpers, triggers (integrity + rate limits) and RPC functions.

-- ───────── role helpers (SECURITY DEFINER so RLS policies can call them safely) ─────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'admin' and not p.is_banned);
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role in ('admin','moderator') and not p.is_banned);
$$;

create or replace function public.can_write() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and not p.is_banned);
$$;

-- ───────── new user → profile (role is ALWAYS 'user'; never trust client metadata) ─────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  wanted text;
  final_name text;
begin
  wanted := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  wanted := regexp_replace(wanted, '[^a-z0-9_]', '', 'g');
  if char_length(wanted) < 3 or char_length(wanted) > 24
     or exists (select 1 from public.profiles where lower(username) = wanted) then
    final_name := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
  else
    final_name := wanted;
  end if;
  insert into public.profiles (id, username, display_name, role)
  values (new.id, final_name, left(coalesce(new.raw_user_meta_data ->> 'display_name', final_name), 50), 'user');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── profile column protection (no self-promotion / self-unban) ─────────
create or replace function public.protect_profile_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.id <> old.id then raise exception 'profile id is immutable'; end if;
  -- auth.uid() is null for service role / SQL editor / migrations → allowed
  if auth.uid() is not null and not public.is_admin() then
    if new.role <> old.role or new.is_banned <> old.is_banned then
      raise exception 'forbidden: role/ban can only be changed by an admin' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ───────── meme column protection ─────────
create or replace function public.protect_meme_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is not null and not public.is_staff() then
    if new.user_id <> old.user_id or new.views <> old.views
       or new.image_url <> old.image_url or new.thumbnail_url is distinct from old.thumbnail_url then
      raise exception 'forbidden: immutable meme columns' using errcode = '42501';
    end if;
    if new.status <> old.status and (old.status = 'removed' or new.status = 'removed') then
      raise exception 'forbidden: only moderators can change removal state' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger memes_protect before update on public.memes
  for each row execute function public.protect_meme_columns();

-- ───────── rate limiting (DB-enforced; works on serverless, cannot be bypassed from the client) ─────────
create or replace function public.enforce_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  max_count integer := tg_argv[0]::integer;
  window_secs integer := tg_argv[1]::integer;
  recent integer;
  uid uuid;
  col text := case tg_table_name when 'reports' then 'reporter_id' else 'user_id' end;
begin
  uid := (to_jsonb(new) ->> col)::uuid;
  if auth.uid() is null or public.is_staff() then return new; end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - make_interval(secs => $2)',
                 tg_table_name, col)
    into recent using uid, window_secs;
  if recent >= max_count then
    raise exception 'rate_limit_exceeded' using errcode = 'P0001',
      hint = format('max %s per %s seconds on %s', max_count, window_secs, tg_table_name);
  end if;
  return new;
end $$;

create trigger memes_rate_limit     before insert on public.memes       for each row execute function public.enforce_rate_limit(10, 3600);
create trigger comments_rate_limit  before insert on public.comments    for each row execute function public.enforce_rate_limit(15, 300);
create trigger reports_rate_limit   before insert on public.reports     for each row execute function public.enforce_rate_limit(10, 3600);
create trigger reactions_rate_limit before insert on public.reactions   for each row execute function public.enforce_rate_limit(60, 60);
create trigger saved_rate_limit     before insert on public.saved_memes  for each row execute function public.enforce_rate_limit(60, 60);

-- ───────── battle integrity ─────────
create or replace function public.validate_battle_entry() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.meme_battles; m public.memes;
begin
  select * into b from public.meme_battles where id = new.battle_id;
  select * into m from public.memes where id = new.meme_id;
  if b.id is null or m.id is null then raise exception 'battle or meme not found'; end if;
  if b.status <> 'active' or now() < b.start_at or now() >= b.end_at then
    raise exception 'battle_not_open' using errcode = 'P0001';
  end if;
  if m.status <> 'published' then raise exception 'meme_not_published' using errcode = 'P0001'; end if;
  if auth.uid() is not null and not public.is_admin() and (m.user_id <> new.user_id or new.user_id <> auth.uid()) then
    raise exception 'you can only submit your own memes' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger battle_entries_validate before insert on public.battle_entries
  for each row execute function public.validate_battle_entry();

create or replace function public.validate_vote() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.meme_battles; entry public.battle_entries;
begin
  select * into b from public.meme_battles where id = new.battle_id;
  if b.id is null then raise exception 'battle not found'; end if;
  if b.status <> 'active' or now() < b.start_at or now() >= b.end_at then
    raise exception 'battle_not_open' using errcode = 'P0001';
  end if;
  select * into entry from public.battle_entries where battle_id = new.battle_id and meme_id = new.meme_id;
  if entry.id is null then raise exception 'meme_not_in_battle' using errcode = 'P0001'; end if;
  if entry.user_id = new.user_id then raise exception 'cannot_vote_own_entry' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger meme_votes_validate before insert on public.meme_votes
  for each row execute function public.validate_vote();

-- ───────── view counter ─────────
create or replace function public.increment_meme_views(p_meme uuid) returns void
language sql security definer set search_path = public as $$
  update public.memes set views = views + 1 where id = p_meme and status = 'published';
$$;

-- ───────── discovery: transparent trending formula ─────────
--   score = (3 * reactions + 5 * comments + 0.2 * views) / (age_in_hours + 2) ^ 1.5
-- Only PUBLISHED memes are ever returned (definer function with an explicit filter).
create or replace function public.list_memes(
  p_sort text default 'latest',          -- latest | popular | trending
  p_window_hours integer default null,   -- restrict to memes created within the last N hours
  p_category_slug text default null,
  p_query text default null,
  p_user uuid default null,
  p_ids uuid[] default null,
  p_limit integer default 24,
  p_offset integer default 0,
  p_language public.content_lang default null
) returns table (
  id uuid, user_id uuid, title text, image_url text, thumbnail_url text,
  category_id uuid, language public.content_lang, views integer, created_at timestamptz,
  username text, display_name text, avatar_url text,
  category_slug text, category_name text, category_name_km text,
  like_count bigint, laugh_count bigint, comment_count bigint, score double precision
)
language sql stable security definer set search_path = public as $$
  with base as (
    select m.*, p.username, p.display_name, p.avatar_url,
           c.slug as category_slug, c.name as category_name, c.name_km as category_name_km,
           (select count(*) from public.reactions r where r.meme_id = m.id and r.reaction_type = 'like')  as like_count,
           (select count(*) from public.reactions r where r.meme_id = m.id and r.reaction_type = 'laugh') as laugh_count,
           (select count(*) from public.comments  k where k.meme_id = m.id)                              as comment_count
    from public.memes m
    join public.profiles p on p.id = m.user_id and not p.is_banned
    left join public.categories c on c.id = m.category_id
    where m.status = 'published'
      and (p_window_hours is null or m.created_at > now() - make_interval(hours => p_window_hours))
      and (p_category_slug is null or c.slug = p_category_slug)
      and (p_user is null or m.user_id = p_user)
      and (p_language is null or m.language = p_language)
      and (p_ids is null or m.id = any (p_ids))
      and (p_query is null or p_query = '' or m.title ilike '%' || replace(replace(replace(p_query, '\', '\\'), '%', '\%'), '_', '\_') || '%')
  )
  select b.id, b.user_id, b.title, b.image_url, b.thumbnail_url, b.category_id, b.language, b.views, b.created_at,
         b.username, b.display_name, b.avatar_url, b.category_slug, b.category_name, b.category_name_km,
         b.like_count, b.laugh_count, b.comment_count,
         ((3 * (b.like_count + b.laugh_count) + 5 * b.comment_count + 0.2 * b.views)
           / power(extract(epoch from (now() - b.created_at)) / 3600.0 + 2, 1.5))::double precision as score
  from base b
  order by
    case when p_sort = 'trending' then
      ((3 * (b.like_count + b.laugh_count) + 5 * b.comment_count + 0.2 * b.views)
        / power(extract(epoch from (now() - b.created_at)) / 3600.0 + 2, 1.5)) end desc nulls last,
    case when p_sort = 'popular' then (b.like_count + b.laugh_count + b.comment_count) * 5 + b.views end desc nulls last,
    b.created_at desc
  limit least(greatest(p_limit, 1), 60) offset greatest(p_offset, 0);
$$;

-- ───────── battle leaderboard (counts only; individual votes stay private) ─────────
create or replace function public.battle_leaderboard(p_battle uuid)
returns table (
  meme_id uuid, title text, image_url text, thumbnail_url text,
  user_id uuid, username text, display_name text, votes bigint
)
language sql stable security definer set search_path = public as $$
  select e.meme_id, m.title, m.image_url, m.thumbnail_url, e.user_id, p.username, p.display_name,
         (select count(*) from public.meme_votes v where v.battle_id = e.battle_id and v.meme_id = e.meme_id) as votes
  from public.battle_entries e
  join public.memes m on m.id = e.meme_id and m.status = 'published'
  join public.profiles p on p.id = e.user_id
  join public.meme_battles b on b.id = e.battle_id and b.status <> 'draft'
  where e.battle_id = p_battle
  order by votes desc, e.created_at asc;
$$;

-- ───────── public site stats (honest, computed counts) ─────────
create or replace function public.site_stats()
returns table (members bigint, memes bigint, comments bigint, reactions bigint)
language sql stable security definer set search_path = public as $$
  select (select count(*) from public.profiles),
         (select count(*) from public.memes where status = 'published'),
         (select count(*) from public.comments),
         (select count(*) from public.reactions);
$$;

-- ───────── featured creators ─────────
create or replace function public.top_creators(p_limit integer default 6)
returns table (id uuid, username text, display_name text, avatar_url text, meme_count bigint, reaction_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name, p.avatar_url,
         count(distinct m.id) as meme_count,
         count(r.id) as reaction_count
  from public.profiles p
  join public.memes m on m.user_id = p.id and m.status = 'published'
  left join public.reactions r on r.meme_id = m.id
  where not p.is_banned
  group by p.id
  order by reaction_count desc, meme_count desc
  limit least(greatest(p_limit, 1), 20);
$$;

grant execute on function public.list_memes(text, integer, text, text, uuid, uuid[], integer, integer, public.content_lang) to anon, authenticated;
grant execute on function public.battle_leaderboard(uuid) to anon, authenticated;
grant execute on function public.site_stats() to anon, authenticated;
grant execute on function public.top_creators(integer) to anon, authenticated;
grant execute on function public.increment_meme_views(uuid) to anon, authenticated;

-- Internal trigger functions must never be callable from the public API.
revoke execute on function public.handle_new_user()          from public, anon, authenticated;
revoke execute on function public.protect_profile_columns()  from public, anon, authenticated;
revoke execute on function public.protect_meme_columns()     from public, anon, authenticated;
revoke execute on function public.enforce_rate_limit()       from public, anon, authenticated;
revoke execute on function public.validate_battle_entry()    from public, anon, authenticated;
revoke execute on function public.validate_vote()            from public, anon, authenticated;

-- ===== migrations/0003_rls.sql =====
-- Row Level Security: enabled on EVERY table. No policy = no access.
alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.meme_templates enable row level security;
alter table public.memes          enable row level security;
alter table public.reactions      enable row level security;
alter table public.comments       enable row level security;
alter table public.saved_memes    enable row level security;
alter table public.meme_battles   enable row level security;
alter table public.battle_entries enable row level security;
alter table public.meme_votes     enable row level security;
alter table public.reports        enable row level security;
alter table public.site_settings  enable row level security;

-- profiles: public read; users edit only themselves (role/ban protected by trigger); admins edit any
create policy profiles_select on public.profiles for select using (true);
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid() and public.can_write()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());

-- categories
create policy categories_select on public.categories for select using (true);
create policy categories_admin_ins on public.categories for insert with check (public.is_admin());
create policy categories_admin_upd on public.categories for update using (public.is_admin()) with check (public.is_admin());
create policy categories_admin_del on public.categories for delete using (public.is_admin());

-- templates
create policy templates_select on public.meme_templates for select using (is_active or public.is_staff());
create policy templates_admin_ins on public.meme_templates for insert with check (public.is_admin());
create policy templates_admin_upd on public.meme_templates for update using (public.is_admin()) with check (public.is_admin());
create policy templates_admin_del on public.meme_templates for delete using (public.is_admin());

-- memes
create policy memes_select on public.memes for select
  using (status = 'published' or user_id = auth.uid() or public.is_staff());
create policy memes_insert on public.memes for insert
  with check (user_id = auth.uid() and status = 'published' and public.can_write());
create policy memes_update_own on public.memes for update
  using (user_id = auth.uid() and public.can_write()) with check (user_id = auth.uid());
create policy memes_update_staff on public.memes for update
  using (public.is_staff()) with check (public.is_staff());
create policy memes_delete on public.memes for delete
  using (user_id = auth.uid() or public.is_admin());

-- reactions (private rows; counts exposed through list_memes)
create policy reactions_select on public.reactions for select using (user_id = auth.uid() or public.is_staff());
create policy reactions_insert on public.reactions for insert
  with check (user_id = auth.uid() and public.can_write()
              and exists (select 1 from public.memes m where m.id = meme_id and m.status = 'published'));
create policy reactions_delete on public.reactions for delete using (user_id = auth.uid());

-- comments
create policy comments_select on public.comments for select
  using (user_id = auth.uid() or public.is_staff()
         or exists (select 1 from public.memes m where m.id = meme_id and m.status = 'published'));
create policy comments_insert on public.comments for insert
  with check (user_id = auth.uid() and public.can_write()
              and exists (select 1 from public.memes m where m.id = meme_id and m.status = 'published'));
create policy comments_delete on public.comments for delete using (user_id = auth.uid() or public.is_staff());

-- saved memes: strictly private
create policy saved_select on public.saved_memes for select using (user_id = auth.uid());
create policy saved_insert on public.saved_memes for insert
  with check (user_id = auth.uid() and public.can_write()
              and exists (select 1 from public.memes m where m.id = meme_id and m.status = 'published'));
create policy saved_delete on public.saved_memes for delete using (user_id = auth.uid());

-- battles
create policy battles_select on public.meme_battles for select using (status <> 'draft' or public.is_admin());
create policy battles_admin_ins on public.meme_battles for insert with check (public.is_admin());
create policy battles_admin_upd on public.meme_battles for update using (public.is_admin()) with check (public.is_admin());
create policy battles_admin_del on public.meme_battles for delete using (public.is_admin());

create policy entries_select on public.battle_entries for select
  using (public.is_admin() or exists (select 1 from public.meme_battles b where b.id = battle_id and b.status <> 'draft'));
create policy entries_insert on public.battle_entries for insert
  with check (user_id = auth.uid() and public.can_write());
create policy entries_admin_del on public.battle_entries for delete using (public.is_admin());

-- votes: users can only INSERT their own vote; no update/delete (prevents vote flipping/manipulation)
create policy votes_select on public.meme_votes for select using (user_id = auth.uid() or public.is_admin());
create policy votes_insert on public.meme_votes for insert with check (user_id = auth.uid() and public.can_write());
create policy votes_admin_del on public.meme_votes for delete using (public.is_admin());

-- reports
create policy reports_select on public.reports for select using (reporter_id = auth.uid() or public.is_staff());
create policy reports_insert on public.reports for insert
  with check (reporter_id = auth.uid() and status = 'pending' and public.can_write());
create policy reports_staff_upd on public.reports for update using (public.is_staff()) with check (public.is_staff());
create policy reports_staff_del on public.reports for delete using (public.is_staff());

-- site settings: public read (never store secrets here), admin write
create policy settings_select on public.site_settings for select using (true);
create policy settings_admin_ins on public.site_settings for insert with check (public.is_admin());
create policy settings_admin_upd on public.site_settings for update using (public.is_admin()) with check (public.is_admin());
create policy settings_admin_del on public.site_settings for delete using (public.is_admin());

-- table privileges: defence in depth on top of RLS.
revoke insert, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;

-- ===== migrations/0004_storage.sql =====
-- Storage buckets (public read, tightly scoped write). Limits are enforced by Supabase Storage itself.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('memes',     'memes',     true, 5242880, array['image/png','image/jpeg','image/webp']),
  ('avatars',   'avatars',   true, 1048576, array['image/png','image/jpeg','image/webp']),
  ('templates', 'templates', true, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Users write only inside their own folder: <bucket>/<auth.uid()>/<file>
create policy memes_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'memes' and (storage.foldername(name))[1] = auth.uid()::text and public.can_write());
create policy memes_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'memes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy avatars_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text and public.can_write());
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy templates_upload_admin on storage.objects for insert to authenticated
  with check (bucket_id = 'templates' and public.is_admin());
create policy templates_delete_admin on storage.objects for delete to authenticated
  using (bucket_id = 'templates' and public.is_admin());

-- ===== migrations/0005_delete_account.sql =====
-- Self-service account deletion without a service-role key.
-- SECURITY DEFINER lets this one function delete the CALLER's auth user (and, via ON DELETE CASCADE,
-- their profile, memes, comments, reactions, saves, reports, entries and votes). It can only ever target auth.uid().
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  my_role public.user_role;
begin
  if me is null then raise exception 'auth_required' using errcode = '42501'; end if;
  select role into my_role from public.profiles where id = me;
  -- never leave the site without an admin
  if my_role = 'admin' and (select count(*) from public.profiles where role = 'admin' and not is_banned) <= 1 then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;
  delete from auth.users where id = me;
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ===== migrations/0006_follows.sql =====
-- Follow creators. Public graph (like most social apps); writes only as yourself.
create table public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint follows_unique unique (follower_id, followee_id),
  constraint follows_no_self check (follower_id <> followee_id)
);
create index follows_followee_idx on public.follows (followee_id);
create index follows_follower_idx on public.follows (follower_id, created_at desc);

alter table public.follows enable row level security;
create policy follows_select on public.follows for select using (true);
create policy follows_insert on public.follows for insert
  with check (follower_id = auth.uid() and public.can_write());
create policy follows_delete on public.follows for delete using (follower_id = auth.uid());
revoke insert, update, delete on public.follows from anon;
revoke update on public.follows from authenticated;

-- rate limit helper now knows which column identifies the actor per table
create or replace function public.enforce_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  max_count integer := tg_argv[0]::integer;
  window_secs integer := tg_argv[1]::integer;
  recent integer;
  uid uuid;
  col text := case tg_table_name when 'reports' then 'reporter_id' when 'follows' then 'follower_id' else 'user_id' end;
begin
  uid := (to_jsonb(new) ->> col)::uuid;
  if auth.uid() is null or public.is_staff() then return new; end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - make_interval(secs => $2)',
                 tg_table_name, col)
    into recent using uid, window_secs;
  if recent >= max_count then
    raise exception 'rate_limit_exceeded' using errcode = 'P0001',
      hint = format('max %s per %s seconds on %s', max_count, window_secs, tg_table_name);
  end if;
  return new;
end $$;
create trigger follows_rate_limit before insert on public.follows
  for each row execute function public.enforce_rate_limit(60, 60);

-- ===== migrations/0007_notifications.sql =====
-- In-app notifications. Rows are created ONLY by SECURITY DEFINER triggers (nobody can forge one);
-- recipients can read their own, mark them read, and delete them.
create type public.notification_type as enum ('follow', 'comment', 'reaction');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  actor_id uuid not null,
  type public.notification_type not null,
  meme_id uuid,
  detail text,                       -- reaction kind ('like'|'laugh') or comment excerpt
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint notifications_user_id_fkey  foreign key (user_id)  references public.profiles(id) on delete cascade,
  constraint notifications_actor_id_fkey foreign key (actor_id) references public.profiles(id) on delete cascade,
  constraint notifications_meme_id_fkey  foreign key (meme_id)  references public.memes(id)    on delete cascade,
  constraint notifications_not_self check (user_id <> actor_id)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
-- follows and reactions notify once per (actor, target) even if toggled on/off repeatedly
create unique index notifications_dedupe on public.notifications
  (user_id, actor_id, type, coalesce(meme_id, '00000000-0000-0000-0000-000000000000'::uuid), coalesce(detail, ''))
  where type <> 'comment';

alter table public.notifications enable row level security;
create policy notifications_select on public.notifications for select using (user_id = auth.uid());
create policy notifications_update on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete using (user_id = auth.uid());
-- no INSERT policy → clients can never create notifications; only "read_at" may be changed
revoke insert, update, delete on public.notifications from anon;
revoke insert, update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.notify_follow() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, actor_id, type) values (new.followee_id, new.follower_id, 'follow')
  on conflict do nothing;
  return new;
end $$;
create trigger follows_notify after insert on public.follows for each row execute function public.notify_follow();

create or replace function public.notify_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  select user_id into owner from public.memes where id = new.meme_id;
  if owner is not null and owner <> new.user_id then
    insert into public.notifications (user_id, actor_id, type, meme_id, detail)
    values (owner, new.user_id, 'comment', new.meme_id, left(new.content, 80));
  end if;
  return new;
end $$;
create trigger comments_notify after insert on public.comments for each row execute function public.notify_comment();

create or replace function public.notify_reaction() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  select user_id into owner from public.memes where id = new.meme_id;
  if owner is not null and owner <> new.user_id then
    insert into public.notifications (user_id, actor_id, type, meme_id, detail)
    values (owner, new.user_id, 'reaction', new.meme_id, new.reaction_type::text)
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger reactions_notify after insert on public.reactions for each row execute function public.notify_reaction();

revoke execute on function public.notify_follow()   from public, anon, authenticated;
revoke execute on function public.notify_comment()  from public, anon, authenticated;
revoke execute on function public.notify_reaction() from public, anon, authenticated;

-- ===== migrations/0008_onboarding.sql =====
-- Optional onboarding: favourite topics + "has seen the welcome step". Users can edit only their own row (existing profile RLS).
alter table public.profiles
  add column interests text[] not null default '{}',
  add column onboarded_at timestamptz,
  add constraint profiles_interests_max check (cardinality(interests) <= 8);

-- Everyone who already has an account skips the welcome step.
update public.profiles set onboarded_at = now() where onboarded_at is null;

-- ===== seed.sql =====
-- Seed: categories, starter templates (original artwork in /public/templates) and site settings.
-- Safe to re-run. Contains NO fake users, memes or statistics.
insert into public.categories (name, name_km, slug, description) values
  ('Daily Life',     'ជីវិតប្រចាំថ្ងៃ', 'daily-life',    'Relatable everyday moments'),
  ('School & Study', 'សាលា និងការសិក្សា', 'school',        'Exams, homework and campus life'),
  ('Work & Money',   'ការងារ និងលុយ',    'work',          'Office life, salary day and side hustles'),
  ('Food',           'អាហារ',            'food',          'Street food, noodles and spicy things'),
  ('Gaming',         'ហ្គេម',            'gaming',        'Mobile and PC gaming moments'),
  ('Love & Friends', 'ស្នេហា និងមិត្តភក្តិ', 'love',          'Crushes, besties and drama'),
  ('Khmer Culture',  'វប្បធម៌ខ្មែរ',     'khmer-culture', 'Traditions, festivals and everything Cambodian'),
  ('Reactions',      'ប្រតិកម្ម',         'reactions',     'Faces for every mood')
on conflict (slug) do nothing;

insert into public.meme_templates (title, image_url, category_id, language)
select t.title, t.url, c.id, t.lang::public.content_lang
from (values
  ('Surprised Face',   '/templates/surprised-face.svg', 'reactions',     'en'),
  ('Yes / No',         '/templates/yes-no.svg',         'daily-life',    'en'),
  ('Sleepy Cat',       '/templates/sleepy-cat.svg',     'daily-life',    'en'),
  ('Brain Levels',     '/templates/brain-levels.svg',   'school',        'en'),
  ('Sweating',         '/templates/sweaty.svg',         'work',          'km'),
  ('Angry Chili',      '/templates/angry-chili.svg',    'food',          'km'),
  ('Tuk-tuk Ride',     '/templates/tuktuk.svg',         'khmer-culture', 'km'),
  ('Hot Take Podium',  '/templates/podium.svg',         'daily-life',    'km'),
  ('Blank Lime',       '/templates/blank-lime.svg',     'reactions',     'km'),
  ('Blank Purple',     '/templates/blank-purple.svg',   'reactions',     'en')
) as t(title, url, slug, lang)
join public.categories c on c.slug = t.slug
where not exists (select 1 from public.meme_templates x where x.image_url = t.url);

insert into public.site_settings (key, value) values
  ('announcement',    '{"km":"","en":""}'),
  ('publishing_open', 'true'),
  ('registration_open', 'true')
on conflict (key) do nothing;


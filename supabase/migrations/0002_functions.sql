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

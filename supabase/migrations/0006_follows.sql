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

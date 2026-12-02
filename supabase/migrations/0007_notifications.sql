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

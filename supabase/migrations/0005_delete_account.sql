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

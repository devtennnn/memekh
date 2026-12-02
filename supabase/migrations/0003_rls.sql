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

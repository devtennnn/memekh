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

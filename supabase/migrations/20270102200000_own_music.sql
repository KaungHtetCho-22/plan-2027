-- One background song per person, in a private bucket. Only its owner can add, read or delete it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('music', 'music', false, 20971520, array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/flac', 'video/mp4'])
on conflict (id) do nothing;

create function public.music_files() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from storage.objects
  where bucket_id = 'music' and (storage.foldername(name))[1] = auth.uid()::text
$$;
revoke execute on function public.music_files() from public, anon;
grant execute on function public.music_files() to authenticated;

create policy "music read own" on storage.objects for select to authenticated
  using (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- two, so a new song can arrive before the old one is removed
create policy "music add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.music_files()) < 2);
create policy "music delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'music' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Moments use the same private image folder as paper boards, so allow more: 500 each, 2,000 for an admin.
drop policy "papers add own" on storage.objects;
create policy "papers add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'papers' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.paper_images()) < (select case when public.is_admin() then 2000 else 500 end));

-- 009_logo_storage (exported from the Supabase migration history)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop-logos', 'shop-logos', true, 2097152, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do nothing;

-- Files go in a folder named for the shop id: <shop_id>/logo.png. Owner or office can upload/replace/remove.
create policy "logo upload by shop editors" on storage.objects for insert to authenticated
  with check (bucket_id = 'shop-logos' and (select private.can_edit_shop(((storage.foldername(name))[1])::uuid)));
create policy "logo replace by shop editors" on storage.objects for update to authenticated
  using (bucket_id = 'shop-logos' and (select private.can_edit_shop(((storage.foldername(name))[1])::uuid)));
create policy "logo remove by shop editors" on storage.objects for delete to authenticated
  using (bucket_id = 'shop-logos' and (select private.can_edit_shop(((storage.foldername(name))[1])::uuid)));

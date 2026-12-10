-- 011_fk_indexes (exported from the Supabase migration history)
create index on public.access_logs(changed_by);
create index on public.customers(created_by);
create index on public.jobs(created_by);
create index on public.service_records(created_by);
create index on public.shops(access_changed_by);
create index on public.shops(owner_id);

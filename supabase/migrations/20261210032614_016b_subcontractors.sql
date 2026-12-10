-- 016b_subcontractors (exported from the Supabase migration history)
-- Subcontractor oversight for the roofing pack: who your subs are (license,
-- insurance), which job each one is on, what you owe them, and what's been paid.

create table public.subcontractors (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  trade text,
  license text,
  insurance_expires date,
  rate_note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.subcontractors is 'Subs a shop hires (roofing pack). Insurance expiry feeds an on-page warning.';

create index subcontractors_shop_id_idx on public.subcontractors(shop_id);
create trigger touch_subcontractors before update on public.subcontractors
  for each row execute function public.touch_updated_at();

alter table public.subcontractors enable row level security;
create policy member_read on public.subcontractors for select
  using ((select private.is_member(shop_id)) or (select private.is_admin()));
create policy member_insert on public.subcontractors for insert
  with check ((select private.is_member(shop_id)));
create policy member_update on public.subcontractors for update
  using ((select private.is_member(shop_id))) with check ((select private.is_member(shop_id)));
create policy member_delete on public.subcontractors for delete
  using ((select private.is_member(shop_id)));

grant select, insert, update, delete on public.subcontractors to authenticated;
revoke all on public.subcontractors from anon;

-- A job can be worked by a sub: what you pay them, and whether they've been paid.
alter table public.jobs
  add column subcontractor_id uuid references public.subcontractors(id) on delete set null,
  add column sub_cost numeric,
  add column sub_paid boolean not null default false,
  add column sub_paid_at timestamptz;
create index jobs_subcontractor_id_idx on public.jobs(subcontractor_id);
comment on column public.jobs.sub_cost is 'What the shop pays the sub for this job. Job margin = total - sub_cost.';

-- Roofing-specific skip reason for rescheduled route stops (annual inspections).
insert into public.skip_reasons(key, pack, sort) values ('roof_unsafe', 'roofing', 90)
on conflict do nothing;

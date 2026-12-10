-- 002_shop_walls_rls (exported from the Supabase migration history)
-- Port of claude/covey-privacy-rules.md
-- Helpers live in a private schema (not exposed through the API).
create schema if not exists private;
grant usage on schema private to authenticated, anon;

create or replace function private.my_shop_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select shop_id from public.profiles where id = auth.uid() and not removed
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- The "Member" rule: your shop, you're not removed, shop isn't ended or suspended
create or replace function private.is_member(target_shop uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.shops s on s.id = p.shop_id
    where p.id = auth.uid() and not p.removed and p.shop_id = target_shop
      and s.access_status not in ('ended','suspended'))
$$;

-- Owner of the shop, or office role (CAN_EDIT in the workflow specs)
create or replace function private.can_edit_shop(target_shop uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member(target_shop) and exists (
    select 1 from public.profiles p join public.shops s on s.id = p.shop_id
    where p.id = auth.uid() and p.shop_id = target_shop
      and (s.owner_id = p.id or p.role = 'office'))
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- Turn RLS on everywhere
do $$ declare t text; begin
  foreach t in array array['app_settings','shops','profiles','access_logs','customers','technicians','job_types',
    'recurring_plans','jobs','estimates','invoices','line_items','pricebook_items','membership_plans',
    'memberships','skip_reasons','service_records','seasons','messages','email_outbox','device_tokens']
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- Standard member tables: members get full use of their shop's rows; Covey admin can read all (edits via functions only)
do $$ declare t text; begin
  foreach t in array array['customers','technicians','job_types','recurring_plans','jobs','estimates','invoices',
    'line_items','pricebook_items','membership_plans','memberships','service_records','seasons','messages']
  loop
    execute format($f$create policy member_read on public.%I for select to authenticated
      using ((select private.is_member(shop_id)) or (select private.is_admin()))$f$, t);
    execute format($f$create policy member_insert on public.%I for insert to authenticated
      with check ((select private.is_member(shop_id)))$f$, t);
    execute format($f$create policy member_update on public.%I for update to authenticated
      using ((select private.is_member(shop_id))) with check ((select private.is_member(shop_id)))$f$, t);
    execute format($f$create policy member_delete on public.%I for delete to authenticated
      using ((select private.is_member(shop_id)))$f$, t);
  end loop;
end $$;

-- App settings: anyone can read (no secrets). Writes only through admin functions.
create policy settings_read on public.app_settings for select to anon, authenticated using (true);

-- Skip reasons: reference list, readable by signed-in users
create policy skip_reasons_read on public.skip_reasons for select to authenticated using (true);

-- Shops: staff and owner see their shop (even when ended/suspended, so the app can show the paused page); admin sees all.
create policy shop_read on public.shops for select to authenticated
  using (id = (select private.my_shop_id()) or owner_id = (select auth.uid()) or (select private.is_admin()));
-- Owner/office can edit settings columns only (column grants below). Tier, status, billing, pack and cancel go through functions.
create policy shop_update on public.shops for update to authenticated
  using ((select private.can_edit_shop(id))) with check ((select private.can_edit_shop(id)));
revoke insert, update, delete on public.shops from anon, authenticated;
grant update (name, short_name, default_job_hours, default_start_hour, default_tax_rate, default_payment,
  invoice_due_days, contact_method, logo_path, disabled_features, customer_phone, customer_email,
  zelle, cash_app, venmo, other_pay_link) on public.shops to authenticated;

-- Profiles: your own row, same-shop teammates, admin sees all. You can edit your own name and language.
create policy profile_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or shop_id = (select private.my_shop_id()) or (select private.is_admin()));
create policy profile_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, language) on public.profiles to authenticated;

-- Access log: admin only
create policy access_log_admin on public.access_logs for select to authenticated using ((select private.is_admin()));

-- Email outbox: admin can read; server only writes
create policy outbox_admin on public.email_outbox for select to authenticated using ((select private.is_admin()));

-- Device tokens: your own
create policy device_tokens_own on public.device_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Anonymous visitors get nothing from tables directly. Pay/review/booking pages use functions.
revoke all on all tables in schema public from anon;
grant select on public.app_settings to anon;

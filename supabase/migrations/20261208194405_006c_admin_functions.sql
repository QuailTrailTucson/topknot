-- 006c_admin_functions (exported from the Supabase migration history)
create or replace function public.admin_set_access_status(p_shop uuid, p_status public.access_status, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.shops;
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  select * into s from public.shops where id = p_shop for update;
  if s.id is null then raise exception 'Shop not found'; end if;
  update public.shops set access_status = p_status, access_changed_by = auth.uid(),
    lock_at = case when p_status = 'past_due' then lock_at end,
    suspended_reason = case when p_status = 'suspended' then coalesce(p_note, suspended_reason) end,
    cancelled = case when p_status = 'active' then false else cancelled end,
    ends_at = case when p_status = 'active' then null else ends_at end,
    next_charge_at = case when p_status = 'active' and (next_charge_at is null or next_charge_at < now())
                          then now() + interval '1 month' else next_charge_at end
  where id = p_shop;
  perform private.log_access(p_shop, s.access_status, p_status, coalesce(p_note, 'Changed on admin page'));
end $$;

create or replace function public.admin_set_tier(p_shop uuid, p_tier public.tier) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.shops;
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  select * into s from public.shops where id = p_shop;
  update public.shops set tier = p_tier,
    plan_price = (select case when p_tier = 'pro' then pro_price else lite_price end from public.app_settings where id)
  where id = p_shop;
  perform private.log_access(p_shop, s.access_status, s.access_status, format('Plan changed %s to %s', s.tier, p_tier));
end $$;

create or replace function public.admin_update_settings(p_stripe_on boolean, p_quickbooks_on boolean,
  p_lite_price numeric, p_pro_price numeric, p_lite_pay_link text, p_pro_pay_link text, p_billing_portal_link text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  update public.app_settings set stripe_on = p_stripe_on, quickbooks_on = p_quickbooks_on,
    lite_price = p_lite_price, pro_price = p_pro_price, lite_pay_link = p_lite_pay_link,
    pro_pay_link = p_pro_pay_link, billing_portal_link = p_billing_portal_link, updated_at = now()
  where id;
end $$;

create or replace function public.admin_shops() returns table (
  id uuid, name text, pack public.pack, tier public.tier, access_status public.access_status,
  is_demo boolean, billing_email text, plan_price numeric, trial_ends_at timestamptz, ends_at timestamptz,
  active_users int, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  return query select s.id, s.name, s.pack, s.tier, s.access_status, s.is_demo, s.billing_email, s.plan_price,
    s.trial_ends_at, s.ends_at,
    (select count(*)::int from public.profiles p where p.shop_id = s.id and not p.removed), s.created_at
  from public.shops s order by s.is_demo, s.created_at desc;
end $$;

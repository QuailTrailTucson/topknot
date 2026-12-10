-- 006b_public_links (exported from the Supabase migration history)
create or replace function public.get_invoice_for_payment(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'code', i.code, 'name', i.name, 'total', i.total, 'paid', i.paid,
    'shop_name', s.name, 'shop_logo', s.logo_path,
    'card_pay', (st.stripe_on and s.online_payments_on and not i.paid),
    'customer_phone', s.customer_phone, 'customer_email', s.customer_email,
    'zelle', s.zelle, 'cash_app', s.cash_app, 'venmo', s.venmo, 'other_pay_link', s.other_pay_link)
  from public.invoices i join public.shops s on s.id = i.shop_id cross join public.app_settings st
  where i.pay_token = p_token and length(p_token) = 24 and s.access_status not in ('ended','suspended')
$$;

create or replace function public.get_estimate_for_review(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', e.name, 'status', e.status, 'sold_option', e.sold_option, 'sold_value', e.sold_value,
    'good_description', e.good_description, 'good_price', e.good_price,
    'better_description', e.better_description, 'better_price', e.better_price,
    'best_description', e.best_description, 'best_price', e.best_price,
    'shop_name', s.name, 'shop_logo', s.logo_path,
    'customer_phone', s.customer_phone, 'customer_email', s.customer_email)
  from public.estimates e join public.shops s on s.id = e.shop_id
  where e.review_token = p_token and length(p_token) = 24 and s.access_status not in ('ended','suspended')
$$;

create or replace function public.choose_estimate_option(p_token text, p_option public.estimate_option) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.estimates;
begin
  select * into e from public.estimates where review_token = p_token and length(p_token) = 24 for update;
  if e.id is null then raise exception 'Estimate not found'; end if;
  if e.status = 'lost' then raise exception 'This estimate is closed. Reach out to the shop.'; end if;
  if (case p_option when 'good' then e.good_price when 'better' then e.better_price else e.best_price end) is null then
    raise exception 'That option isn''t offered'; end if;
  update public.estimates set status = 'sold', sold_option = p_option,
    sold_value = case p_option when 'good' then good_price when 'better' then better_price else best_price end
  where id = e.id;
  return public.get_estimate_for_review(p_token);
end $$;

create or replace function public.get_booking_shop(p_shop uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', s.name, 'pack', s.pack, 'logo', s.logo_path,
    'available', s.pack in ('house_cleaning','pressure_washing') and not ('booking' = any(s.disabled_features))
                 and s.access_status not in ('ended','suspended','canceled') and not s.is_demo)
  from public.shops s where s.id = p_shop
$$;

create or replace function public.submit_booking(p_shop uuid, p_name text, p_phone text, p_email text,
  p_address text, p_details text, p_start timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.shops; v_cust uuid; v_job public.jobs;
begin
  select * into s from public.shops where id = p_shop;
  if s.id is null or not (s.pack in ('house_cleaning','pressure_washing')) or 'booking' = any(s.disabled_features)
     or s.access_status in ('ended','suspended','canceled') or s.is_demo then
    raise exception 'Online booking isn''t available for this shop'; end if;
  if nullif(trim(p_name),'') is null or nullif(trim(p_phone),'') is null then raise exception 'Name and phone are required'; end if;
  if p_start is null or p_start < now() then raise exception 'Pick a time in the future'; end if;
  insert into public.customers(shop_id, name, phone, email, address, lead_source, created_by)
  values (s.id, trim(p_name), trim(p_phone), nullif(trim(p_email),''), p_address, 'online_booking', null)
  returning id into v_cust;
  insert into public.jobs(shop_id, name, customer_id, start_at, duration_hours, created_by)
  values (s.id, coalesce(nullif(left(trim(p_details), 80),''), 'Online booking'), v_cust, p_start, coalesce(s.default_job_hours,1), null)
  returning * into v_job;
  return jsonb_build_object('booked', true, 'code', v_job.code, 'start_at', v_job.start_at);
end $$;

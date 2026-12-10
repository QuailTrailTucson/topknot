-- 019_booking_rate_limit (exported from the Supabase migration history)
-- Audit 2026-12-10: public booking had no limit. Cap at 20 online bookings per shop per hour and trim field lengths.
create or replace function public.submit_booking(p_shop uuid, p_name text, p_phone text, p_email text, p_address text, p_details text, p_start timestamp with time zone)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare s public.shops; v_cust uuid; v_job public.jobs;
begin
  select * into s from public.shops where id = p_shop;
  if s.id is null or not (s.pack in ('house_cleaning','pressure_washing')) or 'booking' = any(s.disabled_features)
     or s.access_status in ('ended','suspended','canceled') or s.is_demo then
    raise exception 'Online booking isn''t available for this shop'; end if;
  if nullif(trim(p_name),'') is null or nullif(trim(p_phone),'') is null then raise exception 'Name and phone are required'; end if;
  if p_start is null or p_start < now() then raise exception 'Pick a time in the future'; end if;
  if (select count(*) from public.customers c where c.shop_id = s.id and c.lead_source = 'online_booking'
        and c.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'This shop is getting a lot of bookings right now. Call or text them instead.'; end if;
  insert into public.customers(shop_id, name, phone, email, address, lead_source, created_by)
  values (s.id, left(trim(p_name), 120), left(trim(p_phone), 40), nullif(left(trim(p_email), 200),''), left(p_address, 300), 'online_booking', null)
  returning id into v_cust;
  insert into public.jobs(shop_id, name, customer_id, start_at, duration_hours, created_by)
  values (s.id, coalesce(nullif(left(trim(p_details), 80),''), 'Online booking'), v_cust, p_start, coalesce(s.default_job_hours,1), null)
  returning * into v_job;
  return jsonb_build_object('booked', true, 'code', v_job.code, 'start_at', v_job.start_at);
end $function$;

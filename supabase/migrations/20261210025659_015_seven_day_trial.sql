-- 015_seven_day_trial (exported from the Supabase migration history)
-- Trial shortened from 14 days to 7. The access steps, QuickBooks-invoice emails
-- and 3-day grace all key off trial_ends_at, so they follow automatically.
create or replace function public.create_my_shop(p_shop_name text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_shop uuid; v_email text;
begin
  if v_uid is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from public.profiles where id = v_uid and shop_id is not null) then
    raise exception 'You already have a shop';
  end if;
  if nullif(trim(p_shop_name),'') is null then raise exception 'Shop name is required'; end if;
  select email into v_email from auth.users where id = v_uid;
  insert into public.shops(name, short_name, owner_id, access_status, trial_ends_at, next_charge_at,
                           billing_email, cancel_notice_email)
  values (trim(p_shop_name), trim(p_shop_name), v_uid, 'trial', now() + interval '7 days', now() + interval '7 days',
          v_email, private.admin_email())
  returning id into v_shop;
  update public.profiles set shop_id = v_shop, role = 'owner' where id = v_uid;
  perform private.log_access(v_shop, null, 'trial', 'Shop created');
  return v_shop;
end $function$;

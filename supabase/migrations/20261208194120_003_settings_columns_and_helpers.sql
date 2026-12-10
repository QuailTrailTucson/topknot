-- 003_settings_columns_and_helpers (exported from the Supabase migration history)
alter table public.app_settings
  add column admin_email text not null default 'quailtrailtucson@gmail.com',
  add column site_url text not null default 'https://app.topknottrades.com/';

alter table public.shops
  add column time_zone text not null default 'America/Phoenix',
  add column lock_at timestamptz;  -- set on day 14; day-17 pause fires when this passes. Cleared when you mark the shop active.

-- Fill pack from the shop on insert (every shop record carries the trade it was made under)
create or replace function private.fill_pack() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.pack is null then
    select pack into new.pack from public.shops where id = new.shop_id;
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['customers','recurring_plans','jobs','estimates','invoices','pricebook_items',
    'membership_plans','memberships','service_records','seasons']
  loop execute format('create trigger fill_pack before insert on public.%I for each row execute function private.fill_pack()', t); end loop;
end $$;

-- Contact and pay lines added to the bottom of customer texts/emails (2026-12-01 rule). Empty fields are skipped.
create or replace function private.shop_footer(s public.shops, include_pay boolean) returns text
language sql stable set search_path = '' as $$
  select concat_ws(E'\n',
    case when include_pay and nullif(trim(s.zelle),'') is not null then 'Zelle: ' || s.zelle end,
    case when include_pay and nullif(trim(s.cash_app),'') is not null then 'Cash App: ' || s.cash_app end,
    case when include_pay and nullif(trim(s.venmo),'') is not null then 'Venmo: ' || s.venmo end,
    case when include_pay and nullif(trim(s.other_pay_link),'') is not null then 'Pay online: ' || s.other_pay_link end,
    case when nullif(trim(s.customer_phone),'') is not null then 'Call or text: ' || s.customer_phone end,
    case when nullif(trim(s.customer_email),'') is not null then 'Email: ' || s.customer_email end)
$$;

create or replace function private.log_access(p_shop uuid, p_from public.access_status, p_to public.access_status, p_note text)
returns void language sql security definer set search_path = '' as $$
  insert into public.access_logs(shop_id, from_status, to_status, changed_by, note)
  values (p_shop, p_from, p_to, auth.uid(), p_note)
$$;

create or replace function private.queue_email(p_shop uuid, p_to text, p_subject text, p_body text, p_reply_to text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.email_outbox(shop_id, to_email, subject, body, reply_to)
  select p_shop, p_to, p_subject, p_body, p_reply_to where nullif(trim(p_to),'') is not null
$$;

create or replace function private.admin_email() returns text
language sql stable security definer set search_path = '' as $$ select admin_email from public.app_settings $$;

revoke all on all functions in schema private from public;
grant execute on function private.my_shop_id(), private.is_admin(), private.is_member(uuid), private.can_edit_shop(uuid) to authenticated;

-- 004_signup_billing_account (exported from the Supabase migration history)
-- New login → profile row
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, name, language)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
          case when new.raw_user_meta_data->>'language' = 'es' then 'es'::public.app_language else 'en'::public.app_language end)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

-- Sign up: create the shop in trial (index page sign-up, 2026-11-27 rules)
create or replace function public.create_my_shop(p_shop_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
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
  values (trim(p_shop_name), trim(p_shop_name), v_uid, 'trial', now() + interval '14 days', now() + interval '14 days',
          v_email, private.admin_email())
  returning id into v_shop;
  update public.profiles set shop_id = v_shop, role = 'owner' where id = v_uid;
  perform private.log_access(v_shop, null, 'trial', 'Shop created');
  return v_shop;
end $$;

-- "Pick your plan" page
create or replace function public.finish_billing_setup(p_plan public.tier, p_invoice_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.shops; v_price numeric; v_login text;
begin
  select sh.* into s from public.shops sh where sh.id = private.my_shop_id();
  if s.id is null or s.owner_id <> auth.uid() then raise exception 'Only the shop owner can pick the plan'; end if;
  if s.is_demo then raise exception 'Demo shops are not billed'; end if;
  if s.billing_set_up then raise exception 'Plan already picked'; end if;
  if p_invoice_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  select case when p_plan = 'pro' then pro_price else lite_price end into v_price from public.app_settings;
  update public.shops set tier = p_plan, pending_plan = p_plan, plan_price = v_price,
    billing_email = trim(p_invoice_email), billing_set_up = true where id = s.id;
  select email into v_login from auth.users where id = auth.uid();
  perform private.queue_email(s.id, private.admin_email(), 'New Topknot shop: ' || s.name,
    format(E'Shop: %s\nShop ID: %s\nOwner login: %s\nInvoices go to: %s\nPlan: %s ($%s/mo)\nTrial ends: %s\n\nMark the shop Active on the admin page once QuickBooks shows it paid.',
      s.name, s.id, v_login, trim(p_invoice_email), initcap(p_plan::text), v_price,
      to_char(s.trial_ends_at at time zone s.time_zone, 'Mon DD, YYYY')));
end $$;

-- Owner-only shop changes
create or replace function public.change_my_pack(p_pack public.pack) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.shops set pack = p_pack
  where id = private.my_shop_id() and owner_id = auth.uid() and private.is_member(id);
  if not found then raise exception 'Only the shop owner can change the trade'; end if;
end $$;

create or replace function public.set_online_payments(p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.shops set online_payments_on = p_on
  where id = private.my_shop_id() and owner_id = auth.uid() and private.is_member(id);
  if not found then raise exception 'Only the shop owner can change card payments'; end if;
end $$;

-- Demo shops can flip Lite/Pro so visitors can compare
create or replace function public.demo_set_tier(p_tier public.tier) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.shops set tier = p_tier
  where id = private.my_shop_id() and owner_id = auth.uid() and is_demo;
  if not found then raise exception 'Only demo shops can switch plans themselves'; end if;
end $$;

-- "Flying the coop"
create or replace function public.cancel_my_shop(p_reason public.cancel_reason, p_switching_to text,
  p_retention text, p_comments text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare s public.shops; v_ends timestamptz;
begin
  select sh.* into s from public.shops sh where sh.id = private.my_shop_id();
  if s.id is null or s.owner_id <> auth.uid() or not private.is_member(s.id) then
    raise exception 'Only the shop owner can cancel'; end if;
  if s.is_demo then return null; end if;  -- demo: walk-through only, nothing changes
  v_ends := case when s.next_charge_at > now() then s.next_charge_at else now() + interval '30 days' end;
  update public.shops set cancelled = true, ends_at = v_ends, access_status = 'canceled',
    cancel_reason = p_reason, switching_to = p_switching_to, retention_answer = p_retention, cancel_comments = p_comments
  where id = s.id;
  perform private.log_access(s.id, s.access_status, 'canceled', 'Owner cancelled in app');
  perform private.queue_email(s.id, s.billing_email, 'Your Topknot shop is cancelled',
    format(E'Sorry to see you go. Your shop stays open until %s. Download your data any time before then from the Account page.\n\nAfter that we keep your data 90 days, then delete it. Changed your mind? Hit Undo on the Account page before %s.',
      to_char(v_ends at time zone s.time_zone, 'Mon DD, YYYY'), to_char(v_ends at time zone s.time_zone, 'Mon DD, YYYY')),
    private.admin_email());
  perform private.queue_email(s.id, coalesce(s.cancel_notice_email, private.admin_email()),
    'Topknot cancellation: ' || s.name,
    format(E'Shop: %s\nShop ID: %s\nEnds: %s\nReason: %s\nSwitching to: %s\nWhat would keep them: %s\nComments: %s\n\nStop their QuickBooks billing today.',
      s.name, s.id, v_ends, p_reason, coalesce(p_switching_to,''), coalesce(p_retention,''), coalesce(p_comments,'')));
  return v_ends;
end $$;

create or replace function public.undo_cancel() returns void
language plpgsql security definer set search_path = '' as $$
declare s public.shops;
begin
  select sh.* into s from public.shops sh where sh.id = private.my_shop_id();
  if s.id is null or s.owner_id <> auth.uid() or not s.cancelled or s.access_status <> 'canceled' or s.ends_at <= now() then
    raise exception 'Nothing to undo'; end if;
  update public.shops set cancelled = false, ends_at = null, access_status = 'active' where id = s.id;
  perform private.log_access(s.id, 'canceled', 'active', 'Owner undid cancel');
  perform private.queue_email(s.id, coalesce(s.cancel_notice_email, private.admin_email()),
    'Topknot cancel undone: ' || s.name, 'The shop undid its cancellation. Restart their billing.');
end $$;

-- Export flag (owner only)
create or replace function public.mark_exported() returns void
language sql security definer set search_path = '' as $$
  update public.shops set exported = true where id = private.my_shop_id() and owner_id = auth.uid()
$$;

-- Feedback card on settings: email only, nothing stored
create or replace function public.send_feedback(p_type text, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.shops; v_email text; v_name text;
begin
  if nullif(trim(p_message),'') is null then raise exception 'Write a message first'; end if;
  select sh.* into s from public.shops sh where sh.id = private.my_shop_id();
  if s.id is null then raise exception 'Sign in first'; end if;
  if s.is_demo then return; end if;
  select u.email, p.name into v_email, v_name from auth.users u join public.profiles p on p.id = u.id where u.id = auth.uid();
  perform private.queue_email(s.id, private.admin_email(), format('Topknot feedback: %s from %s', p_type, s.name),
    format(E'Type: %s\nFrom: %s (%s)\nShop: %s\nTrade: %s\nPlan: %s\n\n%s\n\nReply to this email to answer them directly.',
      p_type, v_name, v_email, s.name, s.pack, s.tier, p_message), v_email);
end $$;

-- Teammates count (for the users line and extra-user billing)
create or replace function public.active_user_count(p_shop uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.profiles
  where shop_id = p_shop and not removed and (p_shop = private.my_shop_id() or private.is_admin())
$$;

-- Remove a teammate (owner/office, or admin)
create or replace function public.remove_teammate(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_shop uuid;
begin
  select shop_id into v_shop from public.profiles where id = p_user;
  if not (private.is_admin() or (private.can_edit_shop(v_shop) and v_shop = private.my_shop_id())) then
    raise exception 'Not allowed'; end if;
  if exists (select 1 from public.shops where id = v_shop and owner_id = p_user) then
    raise exception 'The shop owner can''t be removed'; end if;
  update public.profiles set removed = true where id = p_user;
  update public.technicians set user_id = null, active = false where user_id = p_user;
  -- end their sessions
  delete from auth.sessions where user_id = p_user;
end $$;

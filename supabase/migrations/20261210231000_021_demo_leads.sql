-- 021: Demo leads. The demo page asks for an email; each one is kept here so
-- Richard can follow up for feedback. Rows outlive the 24-hour demo shop
-- (shop_id goes null when the demo is cleaned up).

create table public.demo_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  pack public.pack not null,
  language public.app_language not null default 'en',
  shop_id uuid unique references public.shops(id) on delete set null,
  feedback_asked_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.demo_leads is 'Emails left on the demo page, for feedback follow-up. Admin only.';
create index on public.demo_leads(created_at desc);

alter table public.demo_leads enable row level security;
create policy demo_leads_admin_read on public.demo_leads
  for select to authenticated using (private.is_admin());
grant select on public.demo_leads to authenticated;

-- Called right after the visitor is signed in to their new demo shop.
create or replace function public.record_demo_lead(p_email text, p_lang public.app_language default 'en')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_shop public.shops;
  v_email text := lower(trim(p_email));
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'Enter a real email address.';
  end if;
  select s.* into v_shop from public.shops s
    where s.owner_id = auth.uid() and s.is_demo;
  if v_shop.id is null then
    raise exception 'Only a demo shop can do that.';
  end if;
  insert into public.demo_leads(email, pack, language, shop_id)
  values (v_email, v_shop.pack, coalesce(p_lang, 'en'), v_shop.id)
  on conflict (shop_id) do nothing;
  if found then
    perform private.queue_email(null, private.admin_email(),
      'New Topknot demo: ' || v_email,
      v_email || ' just opened a ' || v_shop.pack::text || ' demo shop'
        || case when p_lang = 'es' then ' (Spanish)' else '' end
        || '. It deletes itself in 24 hours. See all demo emails on the admin page: '
        || (select site_url from public.app_settings) || 'admin',
      v_email);
  end if;
end $$;
revoke all on function public.record_demo_lead(text, public.app_language) from public, anon;
grant execute on function public.record_demo_lead(text, public.app_language) to authenticated;

-- Admin: mark that feedback was asked for (or clear it).
create or replace function public.admin_mark_feedback_asked(p_lead uuid, p_asked boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only.'; end if;
  update public.demo_leads set feedback_asked_at = case when p_asked then now() end where id = p_lead;
end $$;
revoke all on function public.admin_mark_feedback_asked(uuid, boolean) from public, anon;
grant execute on function public.admin_mark_feedback_asked(uuid, boolean) to authenticated;

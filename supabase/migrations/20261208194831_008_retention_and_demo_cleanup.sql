-- 008_retention_and_demo_cleanup (exported from the Supabase migration history)
create or replace function private.run_retention_cleanup() returns void
language plpgsql security definer set search_path = '' as $$
declare v_shop uuid;
begin
  for v_shop in select id from public.shops where cancelled and access_status = 'ended'
                  and ends_at + interval '90 days' < now() and not is_demo loop
    delete from public.messages where shop_id = v_shop;
    delete from public.service_records where shop_id = v_shop;
    delete from public.line_items where shop_id = v_shop;
    delete from public.invoices where shop_id = v_shop;
    delete from public.estimates where shop_id = v_shop;
    delete from public.jobs where shop_id = v_shop;
    delete from public.memberships where shop_id = v_shop;
    delete from public.membership_plans where shop_id = v_shop;
    delete from public.recurring_plans where shop_id = v_shop;
    delete from public.seasons where shop_id = v_shop;
    delete from public.pricebook_items where shop_id = v_shop;
    delete from public.customers where shop_id = v_shop;
    delete from public.technicians where shop_id = v_shop;
    update public.shops set logo_path = null where id = v_shop;
    insert into public.access_logs(shop_id, from_status, to_status, note)
    values (v_shop, 'ended', 'ended', 'Data deleted 90 days after end date');
  end loop;
end $$;

create or replace function private.run_demo_cleanup() returns void
language plpgsql security definer set search_path = '' as $$
declare v_shop uuid;
begin
  for v_shop in select id from public.shops where is_demo and demo_expires_at < now() loop
    delete from auth.users where id in (select id from public.profiles where shop_id = v_shop);
    delete from public.shops where id = v_shop;
  end loop;
end $$;

revoke all on function private.run_retention_cleanup(), private.run_demo_cleanup() from public, authenticated, anon;
select cron.schedule('topknot-retention-cleanup', '20 * * * *', 'select private.run_retention_cleanup()');
select cron.schedule('topknot-demo-cleanup', '25 * * * *', 'select private.run_demo_cleanup()');

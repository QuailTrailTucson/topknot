-- 007_daily_jobs (exported from the Supabase migration history)
create extension if not exists pg_cron;

-- Day 14 / day 17 trial steps and canceled → ended. Runs every hour; each step only touches shops whose time has come.
create or replace function private.run_access_steps() returns void
language plpgsql security definer set search_path = '' as $$
declare s public.shops; v_admin text := private.admin_email(); v_lock timestamptz;
begin
  -- Day 14: trial → past_due
  for s in select * from public.shops where access_status = 'trial' and not is_demo and trial_ends_at <= now() for update skip locked loop
    v_lock := now() + interval '3 days';
    update public.shops set access_status = 'past_due', lock_at = v_lock where id = s.id;
    insert into public.access_logs(shop_id, from_status, to_status, note)
    values (s.id, 'trial', 'past_due', 'Free trial ended. First invoice due; shop pauses in 3 days unless marked paid.');
    perform private.queue_email(s.id, v_admin, 'Trial ended, send the QuickBooks invoice: ' || s.name,
      format(E'Shop: %s\nShop ID: %s\nPlan: %s ($%s/mo)\nInvoice email: %s\nPauses on: %s unless you mark it Active.',
        s.name, s.id, initcap(s.tier::text), coalesce(s.plan_price::text,'?'), coalesce(s.billing_email,'(none)'),
        to_char(v_lock at time zone s.time_zone, 'Mon DD, YYYY')));
    perform private.queue_email(s.id, s.billing_email, 'Your Topknot free trial is over',
      format(E'Thanks for trying Topknot. Your first invoice is coming from QuickBooks. You can pay by card or bank, and turn on autopay right on the invoice.\n\nPay by %s to keep your shop open. Month to month, cancel anytime.',
        to_char(v_lock at time zone s.time_zone, 'Mon DD')), v_admin);
  end loop;

  -- Day 17: past_due → suspended (only shops that came through the trial step)
  for s in select * from public.shops where access_status = 'past_due' and lock_at is not null and lock_at <= now() and not is_demo for update skip locked loop
    update public.shops set access_status = 'suspended', suspended_reason = 'Unpaid Topknot invoice', lock_at = null where id = s.id;
    insert into public.access_logs(shop_id, from_status, to_status, note)
    values (s.id, 'past_due', 'suspended', 'Paused automatically: first Topknot invoice not marked paid 3 days after the free trial ended.');
    perform private.queue_email(s.id, v_admin, 'Topknot shop paused for nonpayment: ' || s.name,
      format(E'Shop: %s\nShop ID: %s\nBilling email: %s\n\nSet the shop to Active on the admin page when they pay.', s.name, s.id, coalesce(s.billing_email,'(none)')));
    perform private.queue_email(s.id, s.billing_email, 'Your Topknot shop is paused',
      E'Your shop is paused because your first Topknot invoice hasn''t been paid yet. Nothing has been deleted.\n\nPay the QuickBooks invoice or reply to this email and we''ll turn it back on the same day. Want a copy of your data? Just reply.', v_admin);
  end loop;

  -- Cancel date reached: canceled → ended
  for s in select * from public.shops where access_status = 'canceled' and cancelled and ends_at <= now() for update skip locked loop
    update public.shops set access_status = 'ended' where id = s.id;
    insert into public.access_logs(shop_id, from_status, to_status, note) values (s.id, 'canceled', 'ended', 'Cancel date reached');
  end loop;
end $$;

-- Recurring plans: make the job for each plan due today or earlier (one per plan per day)
create or replace function private.run_recurring_jobs() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.jobs(shop_id, pack, name, customer_id, technician_id, plan_id, status, start_at, duration_hours, total)
  select p.shop_id, s.pack, p.name, p.customer_id, p.technician_id, p.id,
         case when p.technician_id is null then 'scheduled'::public.job_status else 'dispatched'::public.job_status end,
         (p.next_due + make_time(p.start_hour,0,0)) at time zone s.time_zone, 1, p.price
  from public.recurring_plans p join public.shops s on s.id = p.shop_id
  where not p.paused and s.access_status not in ('ended','suspended')
    and p.next_due <= (now() at time zone s.time_zone)::date
    and not exists (select 1 from public.jobs j where j.plan_id = p.id
                    and (j.start_at at time zone s.time_zone)::date = p.next_due);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function private.run_access_steps(), private.run_recurring_jobs() from public, authenticated, anon;

select cron.schedule('topknot-access-steps', '5 * * * *', 'select private.run_access_steps()');
select cron.schedule('topknot-recurring-jobs', '15 * * * *', 'select private.run_recurring_jobs()');

-- 016c_demo_seeds_roofing_subs (exported from the Supabase migration history)
-- Roofing demos come with two subs: one assigned to today's install (unpaid),
-- one on the completed morning job (paid), so the payouts screen has life in it.
create or replace function public.open_demo(p_pack pack)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_pass text := private.random_password();
  v_email text := 'demo-' || lower(public.random_code(14)) || '@example.com';
  v_uid uuid; v_shop uuid; v_day date := (now() at time zone 'America/Phoenix')::date;
  c uuid[] := '{}'; t1 uuid; t2 uuid; v_cust uuid; v_job uuid; v_mplan uuid; v_plan uuid; i int;
  s1 uuid; s2 uuid;
  names text[] := array['Maria Becker','John Alvarez','The Hendersons','Pat Okafor','Sunrise HOA','Dee Winters'];
begin
  if (select count(*) from public.shops where is_demo and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'The demo is busy right now. Try again in a little while.';
  end if;
  v_uid := private.create_login(v_email, v_pass, 'Demo owner');
  insert into public.shops(name, short_name, owner_id, pack, tier, access_status, next_charge_at, billing_email,
                           is_demo, demo_expires_at, default_tax_rate, invoice_due_days, default_job_hours, default_start_hour)
  values ('Desert Sun Demo Co.', 'Desert Sun Demo', v_uid, p_pack, 'pro', 'active', now() + interval '30 days', v_email,
          true, now() + interval '24 hours', 0, 7, 1, 8)
  returning id into v_shop;
  update public.profiles set shop_id = v_shop, role = 'owner' where id = v_uid;

  for i in 1..6 loop
    insert into public.customers(shop_id, name, phone, email, address, lead_source, created_by)
    values (v_shop, names[i], '5205550' || (100 + i), null, (1200 + i * 340) || ' E Speedway Blvd, Tucson', 'referral', null)
    returning id into v_cust;
    c := c || v_cust;
  end loop;
  insert into public.technicians(shop_id, name) values (v_shop, 'Marco Ruiz') returning id into t1;
  insert into public.technicians(shop_id, name) values (v_shop, 'Dana Whitfield') returning id into t2;
  insert into public.job_types(shop_id, name) values (v_shop, 'Service call'), (v_shop, 'Estimate visit'), (v_shop, 'Follow-up');

  insert into public.jobs(shop_id, name, customer_id, technician_id, status, start_at, total, created_by) values
    (v_shop, 'Morning service', c[1], t1, 'completed', private.demo_ts(v_day, '08:00'), 189, null),
    (v_shop, 'Repair visit',    c[2], t2, 'working',   private.demo_ts(v_day, '10:00'), 240, null),
    (v_shop, 'Big install',     c[3], t1, 'dispatched',private.demo_ts(v_day, '13:00'), 1250, null),
    (v_shop, 'Quick check',     c[4], t2, 'scheduled', private.demo_ts(v_day, '15:00'), 89, null),
    (v_shop, 'Tomorrow first',  c[5], t1, 'scheduled', private.demo_ts(v_day + 1, '09:00'), 310, null);
  insert into public.jobs(shop_id, name, customer_id, status, start_at, total, created_by)
  values (v_shop, 'Needs a tech', c[6], 'scheduled', private.demo_ts(v_day + 1, '13:00'), 99, null);

  insert into public.estimates(shop_id, name, customer_id, good_description, good_price, better_description, better_price, best_description, best_price)
  values (v_shop, 'Spring tune-up options', c[1], 'The basics', 189, 'Basics plus a deep clean', 289, 'The works, parts included', 449),
         (v_shop, 'Problem fix options', c[4], 'Patch it', 150, 'Fix it right', 425, 'Replace the whole thing', 950);
  select id into v_job from public.jobs where shop_id = v_shop and name = 'Big install';
  insert into public.estimates(shop_id, name, customer_id, job_id, status, better_description, better_price, sold_option, sold_value)
  values (v_shop, 'Install project', c[3], v_job, 'sold', 'Full install, haul-away included', 1250, 'better', 1250);

  select id into v_job from public.jobs where shop_id = v_shop and name = 'Morning service';
  insert into public.invoices(shop_id, name, customer_id, job_id, subtotal, total, due_date, paid, paid_at, paid_by)
  values (v_shop, 'Morning service', c[1], v_job, 189, 189, v_day, true, now(), 'card_reader');
  insert into public.invoices(shop_id, name, customer_id, subtotal, total, due_date, paid)
  values (v_shop, 'Monthly service', c[2], 320, 320, v_day - 3, false);
  insert into public.invoices(shop_id, name, customer_id, subtotal, total, due_date, paid, paid_at, paid_by)
  values (v_shop, 'Repair', c[5], 145, 145, v_day - 5, true, now() - interval '5 days', 'check'),
         (v_shop, 'Service visit', c[6], 95, 95, v_day - 29, true, now() - interval '29 days', 'app');

  insert into public.pricebook_items(shop_id, name, item_type, price, cost) values
    (v_shop, 'Service call', 'fee', 89, 0), (v_shop, 'Hourly labor', 'task', 120, 45),
    (v_shop, 'Materials (common)', 'material', 45, 22), (v_shop, 'Priority upgrade', 'fee', 25, 0);
  insert into public.membership_plans(shop_id, name, price, perks) values (v_shop, 'Priority Club', 15, 'Front of the line, 10% off repairs')
  returning id into v_mplan;
  insert into public.memberships(shop_id, customer_id, plan_id, renews_on) values (v_shop, c[1], v_mplan, v_day + 150);
  insert into public.recurring_plans(shop_id, name, customer_id, technician_id, price, interval_days, next_due, start_hour)
  values (v_shop, 'Monthly service', c[1], t1, 65, 30, v_day + 30, 9) returning id into v_plan;
  insert into public.service_records(shop_id, customer_id, technician_id, plan_id, work, notes, details, created_by)
  values (v_shop, c[1], t1, v_plan, 'Full service visit', 'Everything looks good', '{}'::jsonb, null);
  if p_pack = 'holiday_lighting' then
    insert into public.seasons(shop_id, customer_id, install_on, takedown_on, roofline) values (v_shop, c[3], v_day + 2, v_day + 50, 'Front roofline and two palms');
  end if;
  if p_pack = 'roofing' then
    insert into public.subcontractors(shop_id, name, phone, trade, license, insurance_expires, rate_note)
    values (v_shop, 'Ruiz Roofing Crew', '5205550201', 'Shingle & tile', 'ROC 123456', v_day + 200, 'Per square, materials ours')
    returning id into s1;
    insert into public.subcontractors(shop_id, name, phone, trade, license, insurance_expires, rate_note)
    values (v_shop, 'Delgado Coatings', '5205550202', 'Foam & coatings', 'ROC 654321', v_day + 20, 'Day rate $850')
    returning id into s2;
    update public.jobs set subcontractor_id = s1, sub_cost = 700 where shop_id = v_shop and name = 'Big install';
    update public.jobs set subcontractor_id = s2, sub_cost = 95, sub_paid = true, sub_paid_at = now() where shop_id = v_shop and name = 'Morning service';
  end if;

  return jsonb_build_object('email', v_email, 'password', v_pass);
end $function$;

-- 005_jobs_invoices_estimates (exported from the Supabase migration history)
create or replace function private.invoice_job(j public.jobs) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.shops; v_inv public.invoices; v_msg uuid; v_body text; v_phone text; v_site text;
begin
  select * into s from public.shops where id = j.shop_id;
  select * into v_inv from public.invoices where job_id = j.id order by created_at limit 1;
  if v_inv.id is not null then
    return jsonb_build_object('invoice_id', v_inv.id, 'created', false);
  end if;
  insert into public.invoices(shop_id, pack, name, customer_id, job_id, subtotal, total, due_date)
  values (j.shop_id, s.pack, j.name, j.customer_id, j.id, coalesce(j.total,0), coalesce(j.total,0),
          (now() at time zone s.time_zone)::date + coalesce(s.invoice_due_days,0))
  returning * into v_inv;
  select site_url into v_site from public.app_settings;
  v_body := concat_ws(E'\n',
    format('Your service is complete. Invoice %s for $%s: %spay_invoice?token=%s', v_inv.code, to_char(v_inv.total,'FM999999990.00'), v_site, v_inv.pay_token),
    nullif(private.shop_footer(s, true), ''));
  insert into public.messages(shop_id, customer_id, body, sent_by_device)
  values (j.shop_id, j.customer_id, v_body, coalesce(s.contact_method,'device_app') = 'device_app')
  returning id into v_msg;
  select phone into v_phone from public.customers where id = j.customer_id;
  return jsonb_build_object('invoice_id', v_inv.id, 'created', true, 'message_id', v_msg, 'body', v_body,
    'send_from_phone', coalesce(s.contact_method,'device_app') = 'device_app', 'customer_phone', v_phone);
end $$;

create or replace function public.advance_job(p_job uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j public.jobs; v_next public.job_status;
begin
  select * into j from public.jobs where id = p_job for update;
  if j.id is null or not private.is_member(j.shop_id) then raise exception 'Job not found'; end if;
  if j.technician_id is null then raise exception 'Assign a tech first'; end if;
  v_next := case j.status when 'scheduled' then 'dispatched' when 'dispatched' then 'en_route'
            when 'en_route' then 'working' when 'working' then 'completed' end;
  if v_next is null then raise exception 'Job is already completed'; end if;
  update public.jobs set status = v_next where id = j.id returning * into j;
  if v_next = 'completed' then
    return jsonb_build_object('status', v_next) || private.invoice_job(j);
  end if;
  return jsonb_build_object('status', v_next);
end $$;

create or replace function public.record_payment(p_invoice uuid, p_method public.payment_method, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.invoices set paid = true, paid_at = coalesce(paid_at, now()), paid_by = p_method, payment_note = p_note
  where id = p_invoice and private.is_member(shop_id);
  if not found then raise exception 'Invoice not found'; end if;
end $$;

create or replace function public.invoice_text(p_invoice uuid, p_reminder boolean default false) returns text
language plpgsql stable security definer set search_path = '' as $$
declare i public.invoices; s public.shops; c public.customers; v_site text;
begin
  select * into i from public.invoices where id = p_invoice;
  if i.id is null or not private.is_member(i.shop_id) then raise exception 'Invoice not found'; end if;
  select * into s from public.shops where id = i.shop_id;
  select * into c from public.customers where id = i.customer_id;
  select site_url into v_site from public.app_settings;
  return concat_ws(E'\n',
    case when p_reminder then
      format('Hi %s, a friendly reminder from %s: invoice %s for $%s is still open. Pay securely here: %spay_invoice?token=%s',
        coalesce(split_part(c.name,' ',1),'there'), coalesce(s.short_name, s.name), i.code, to_char(i.total,'FM999999990.00'), v_site, i.pay_token)
    else
      format('Your invoice %s for $%s: %spay_invoice?token=%s', i.code, to_char(i.total,'FM999999990.00'), v_site, i.pay_token)
    end,
    nullif(private.shop_footer(s, true), ''));
end $$;

create or replace function public.estimate_text(p_estimate uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare e public.estimates; s public.shops; v_site text;
begin
  select * into e from public.estimates where id = p_estimate;
  if e.id is null or not private.is_member(e.shop_id) then raise exception 'Estimate not found'; end if;
  select * into s from public.shops where id = e.shop_id;
  select site_url into v_site from public.app_settings;
  return concat_ws(E'\n', format('Your options are ready: %sreview_estimate?token=%s', v_site, e.review_token),
                   nullif(private.shop_footer(s, false), ''));
end $$;

create or replace function public.mark_estimate(p_estimate uuid, p_status public.estimate_status, p_option public.estimate_option default null)
returns void language plpgsql security definer set search_path = '' as $$
declare e public.estimates;
begin
  select * into e from public.estimates where id = p_estimate;
  if e.id is null or not private.is_member(e.shop_id) then raise exception 'Estimate not found'; end if;
  if p_status = 'sold' and p_option is null then raise exception 'Pick Good, Better or Best'; end if;
  update public.estimates set status = p_status,
    sold_option = case when p_status = 'sold' then p_option end,
    sold_value = case when p_status = 'sold' then
      case p_option when 'good' then good_price when 'better' then better_price else best_price end end
  where id = p_estimate;
end $$;

create or replace function public.book_job_from_estimate(p_estimate uuid, p_start timestamptz, p_technician uuid default null,
  p_duration numeric default null, p_job_type uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e public.estimates; s public.shops; v_job uuid;
begin
  select * into e from public.estimates where id = p_estimate for update;
  if e.id is null or not private.is_member(e.shop_id) then raise exception 'Estimate not found'; end if;
  if e.status <> 'sold' then raise exception 'Mark the estimate sold first'; end if;
  if e.job_id is not null then return e.job_id; end if;
  select * into s from public.shops where id = e.shop_id;
  insert into public.jobs(shop_id, name, customer_id, technician_id, job_type_id, start_at, duration_hours, total)
  values (e.shop_id, e.name, e.customer_id, coalesce(p_technician, e.technician_id), p_job_type, p_start,
          coalesce(p_duration, s.default_job_hours, 1), coalesce(e.sold_value, 0))
  returning id into v_job;
  update public.estimates set job_id = v_job where id = e.id;
  return v_job;
end $$;

create or replace function public.complete_recurring_visit(p_record uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.service_records; p public.recurring_plans; s public.shops; v_inv public.invoices; v_body text; v_msg uuid; v_site text;
begin
  select * into r from public.service_records where id = p_record;
  if r.id is null or not private.is_member(r.shop_id) or r.plan_id is null then raise exception 'Visit not found'; end if;
  select * into p from public.recurring_plans where id = r.plan_id for update;
  select * into s from public.shops where id = r.shop_id;
  insert into public.invoices(shop_id, name, customer_id, job_id, subtotal, total, due_date)
  values (r.shop_id, p.name, p.customer_id, r.job_id, p.price, p.price, (now() at time zone s.time_zone)::date + coalesce(s.invoice_due_days,0))
  returning * into v_inv;
  update public.recurring_plans set next_due = next_due + interval_days where id = p.id;
  update public.jobs set status = 'completed' where plan_id = p.id and status <> 'completed'
    and (id = r.job_id or (start_at at time zone s.time_zone)::date <= (now() at time zone s.time_zone)::date);
  select site_url into v_site from public.app_settings;
  v_body := concat_ws(E'\n', format('Thanks! Your %s visit is done. Invoice %s for $%s: %spay_invoice?token=%s',
      p.name, v_inv.code, to_char(v_inv.total,'FM999999990.00'), v_site, v_inv.pay_token),
    nullif(private.shop_footer(s, true), ''));
  insert into public.messages(shop_id, customer_id, body, sent_by_device)
  values (r.shop_id, p.customer_id, v_body, coalesce(s.contact_method,'device_app') = 'device_app') returning id into v_msg;
  return jsonb_build_object('invoice_id', v_inv.id, 'message_id', v_msg, 'body', v_body);
end $$;

-- Skip a route stop: moves today's route job to the new day instead of removing it
create or replace function public.skip_stop(p_plan uuid, p_reason text, p_note text, p_reschedule_to date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.recurring_plans; s public.shops; v_body text; v_msg uuid;
begin
  if nullif(trim(p_note),'') is null or p_reason is null then raise exception 'Pick a reason and add a note'; end if;
  select * into p from public.recurring_plans where id = p_plan for update;
  if p.id is null or not private.is_member(p.shop_id) then raise exception 'Plan not found'; end if;
  select * into s from public.shops where id = p.shop_id;
  insert into public.service_records(shop_id, customer_id, plan_id, technician_id, skipped, skip_reason, skip_note, rescheduled_to)
  values (p.shop_id, p.customer_id, p.id, p.technician_id, true, p_reason, p_note, p_reschedule_to);
  update public.jobs set start_at = ((p_reschedule_to + make_time(p.start_hour,0,0)) at time zone s.time_zone)
    where plan_id = p.id and status in ('scheduled','dispatched')
      and (start_at at time zone s.time_zone)::date = p.next_due;
  update public.recurring_plans set next_due = p_reschedule_to where id = p.id;
  v_body := concat_ws(E'\n', format('Hi from %s. We had to skip today''s visit: %s. You''re rescheduled for %s.',
      coalesce(s.short_name, s.name), p_note, to_char(p_reschedule_to, 'Dy Mon DD')),
    nullif(private.shop_footer(s, false), ''));
  insert into public.messages(shop_id, customer_id, body, sent_by_device)
  values (p.shop_id, p.customer_id, v_body, coalesce(s.contact_method,'device_app') = 'device_app') returning id into v_msg;
  return jsonb_build_object('message_id', v_msg, 'body', v_body);
end $$;

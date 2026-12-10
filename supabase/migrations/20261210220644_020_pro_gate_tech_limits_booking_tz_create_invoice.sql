-- 020_pro_gate_tech_limits_booking_tz_create_invoice (exported from the Supabase migration history)
-- Audit follow-ups 2026-12-10 (items 1-4)

-- helpers
create or replace function private.is_pro_shop(target_shop uuid)
returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce((select tier = 'pro' from public.shops where id = target_shop), false)
$$;
revoke all on function private.is_pro_shop(uuid) from public, anon;
grant execute on function private.is_pro_shop(uuid) to authenticated;

-- 1) Pro features: only Pro shops can add or change membership plans and members
do $$ declare t text; begin
  foreach t in array array['membership_plans','memberships'] loop
    execute format('create policy pro_only_insert on public.%I as restrictive for insert to authenticated with check ((select private.is_pro_shop(shop_id)))', t);
    execute format('create policy pro_only_update on public.%I as restrictive for update to authenticated using ((select private.is_pro_shop(shop_id))) with check ((select private.is_pro_shop(shop_id)))', t);
  end loop;
end $$;

-- 2) Tech limits (owner/office = private.can_edit_shop)
-- a) shop setup: techs can look, not change
do $$ declare t text; begin
  foreach t in array array['pricebook_items','membership_plans','job_types','technicians','subcontractors','recurring_plans'] loop
    execute format('create policy office_only_insert on public.%I as restrictive for insert to authenticated with check ((select private.can_edit_shop(shop_id)))', t);
    execute format('create policy office_only_update on public.%I as restrictive for update to authenticated using ((select private.can_edit_shop(shop_id))) with check ((select private.can_edit_shop(shop_id)))', t);
    execute format('create policy office_only_delete on public.%I as restrictive for delete to authenticated using ((select private.can_edit_shop(shop_id)))', t);
  end loop;
end $$;
-- b) money after the fact: techs can make invoices, not edit or delete them
do $$ declare t text; begin
  foreach t in array array['invoices','line_items'] loop
    execute format('create policy office_only_update on public.%I as restrictive for update to authenticated using ((select private.can_edit_shop(shop_id))) with check ((select private.can_edit_shop(shop_id)))', t);
    execute format('create policy office_only_delete on public.%I as restrictive for delete to authenticated using ((select private.can_edit_shop(shop_id)))', t);
  end loop;
end $$;
-- c) field work: techs add and edit, but don't delete
do $$ declare t text; begin
  foreach t in array array['customers','jobs','estimates','service_records','messages','memberships','seasons'] loop
    execute format('create policy office_only_delete on public.%I as restrictive for delete to authenticated using ((select private.can_edit_shop(shop_id)))', t);
  end loop;
end $$;
-- d) techs can't change a job's price or the sub's pay after it's booked
create or replace function private.guard_job_money()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if auth.uid() is not null and not private.can_edit_shop(new.shop_id) and not private.is_admin()
     and (new.total is distinct from old.total or new.sub_cost is distinct from old.sub_cost
          or new.sub_paid is distinct from old.sub_paid or new.subcontractor_id is distinct from old.subcontractor_id) then
    raise exception 'Only the owner or office can change a job''s price or sub pay';
  end if;
  return new;
end $$;
revoke all on function private.guard_job_money() from public, anon, authenticated;
create trigger jobs_money_guard before update on public.jobs for each row execute function private.guard_job_money();

-- 3) Booking page gets the shop's time zone
create or replace function public.get_booking_shop(p_shop uuid)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('name', s.name, 'pack', s.pack, 'logo', s.logo_path, 'time_zone', s.time_zone,
    'available', s.pack in ('house_cleaning','pressure_washing') and not ('booking' = any(s.disabled_features))
                 and s.access_status not in ('ended','suspended','canceled') and not s.is_demo)
  from public.shops s where s.id = p_shop
$$;

-- 4) One-step invoice: invoice and lines saved together, totals worked out here
create or replace function public.create_invoice(p_customer uuid, p_name text, p_lines jsonb)
returns uuid language plpgsql security definer set search_path to '' as $$
declare s public.shops; v_inv uuid; v_sub numeric := 0; v_tax numeric; l jsonb; n int := 0;
begin
  select sh.* into s from public.shops sh where sh.id = private.my_shop_id();
  if s.id is null or not private.is_member(s.id) then raise exception 'Sign in first'; end if;
  if nullif(trim(p_name),'') is null then raise exception 'Name the invoice.'; end if;
  if not exists (select 1 from public.customers c where c.id = p_customer and c.shop_id = s.id) then
    raise exception 'Pick a customer.'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then raise exception 'Add at least one line with a price.'; end if;
  if jsonb_array_length(p_lines) > 50 then raise exception 'Keep it to 50 lines.'; end if;
  for l in select * from jsonb_array_elements(p_lines) loop
    n := n + 1;
    if nullif(trim(l->>'description'),'') is null then raise exception 'Line %: add a description.', n; end if;
    if (l->>'quantity')::numeric <= 0 or (l->>'price')::numeric < 0 then
      raise exception 'Line %: quantity must be more than 0 and price can''t be negative.', n; end if;
    v_sub := v_sub + round((l->>'quantity')::numeric * (l->>'price')::numeric, 2);
  end loop;
  v_tax := round(v_sub * coalesce(s.default_tax_rate, 0) / 100, 2);
  insert into public.invoices(shop_id, customer_id, name, subtotal, tax, total, due_date)
  values (s.id, p_customer, left(trim(p_name), 200), v_sub, v_tax, v_sub + v_tax,
          (now() at time zone coalesce(s.time_zone, 'America/Phoenix'))::date + coalesce(s.invoice_due_days, 0)::int)
  returning id into v_inv;
  insert into public.line_items(shop_id, invoice_id, description, quantity, price)
  select s.id, v_inv, left(trim(x->>'description'), 300), (x->>'quantity')::numeric, (x->>'price')::numeric
  from jsonb_array_elements(p_lines) x;
  return v_inv;
end $$;
revoke all on function public.create_invoice(uuid, text, jsonb) from public, anon;
grant execute on function public.create_invoice(uuid, text, jsonb) to authenticated;

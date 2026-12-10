-- 001_core_types_and_tables (exported from the Supabase migration history)
-- Topknot core schema, rebuilt from claude/covey-data-model.md
-- Option sets become enums with language-neutral keys. Labels (English/Spanish) live in the app's i18n file.

create type public.user_role as enum ('owner','office','tech');
create type public.tier as enum ('lite','pro');
create type public.pack as enum (
  'pest_control','pool_service','house_cleaning','lawn_care','pressure_washing',
  'hvac_plumbing_electrical','holiday_lighting','handyman','garage_doors',
  'pet_waste_removal','junk_removal','chimney_dryer_vent');
create type public.access_status as enum ('trial','active','past_due','canceled','ended','suspended');
create type public.job_status as enum ('scheduled','dispatched','en_route','working','completed');
create type public.estimate_status as enum ('open','sold','lost');
create type public.estimate_option as enum ('good','better','best');
create type public.followup_method as enum ('call','text','email');
create type public.item_type as enum ('fee','task','material');
create type public.lead_source as enum ('repeat','facebook','referral','yard_sign','google_ads','google_lsa','online_booking');
create type public.payment_method as enum ('cash','check','card_reader','app','bank_transfer','online','other');
create type public.cancel_reason as enum ('too_expensive','too_hard','missing_feature','switching_crm','slow_season','closing','other');
create type public.contact_method as enum ('device_app','internal_provider');
create type public.default_payment as enum ('paid_now','text_pay_link');
create type public.shop_feature as enum ('dispatch','estimates','pricebook','memberships','reports','tech_app','routes','records','booking','seasons');
create type public.app_language as enum ('en','es');

-- Small helper: updated_at stamp
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Random codes and tokens
create or replace function public.random_code(len int) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random()*32)::int, 1), '')
  from generate_series(1, len)
$$;
create or replace function public.random_token() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 1 + (get_byte(b, i) % 62), 1), '')
  from (select extensions.gen_random_bytes(24) b) x, generate_series(0, 23) i
$$;

-- App-wide settings (was "Covey setting"): one row only
create table public.app_settings (
  id boolean primary key default true check (id),
  stripe_on boolean not null default false,
  quickbooks_on boolean not null default false,
  lite_price numeric(10,2) not null default 45,
  pro_price numeric(10,2) not null default 150,
  lite_pay_link text,
  pro_pay_link text,
  billing_portal_link text,
  updated_at timestamptz not null default now()
);
insert into public.app_settings default values;

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text,
  owner_id uuid references auth.users(id) on delete set null,
  pack public.pack not null default 'hvac_plumbing_electrical',
  tier public.tier not null default 'lite',
  access_status public.access_status not null default 'trial',
  access_changed_by uuid references auth.users(id) on delete set null,
  -- billing
  trial_ends_at timestamptz,
  next_charge_at timestamptz,
  billing_set_up boolean not null default false,
  billing_email text,
  pending_plan public.tier,
  plan_price numeric(10,2),
  stripe_session text unique,
  suspended_reason text,
  -- cancel ("flying the coop")
  cancelled boolean not null default false,
  ends_at timestamptz,
  cancel_reason public.cancel_reason,
  switching_to text,
  retention_answer text,
  cancel_comments text,
  cancel_notice_email text,
  exported boolean not null default false,
  -- defaults
  default_job_hours numeric(5,2) default 1,
  default_start_hour int default 8 check (default_start_hour between 0 and 23),
  default_tax_rate numeric(6,3) default 0,
  default_payment public.default_payment,
  invoice_due_days int default 7,
  contact_method public.contact_method default 'device_app',
  online_payments_on boolean not null default false,
  -- look and per-shop features
  logo_path text,
  disabled_features public.shop_feature[] not null default '{}',
  -- what customers see on estimates/invoices
  customer_phone text,
  customer_email text,
  zelle text,
  cash_app text,
  venmo text,
  other_pay_link text,
  -- demo sandbox
  is_demo boolean not null default false,
  demo_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger shops_touch before update on public.shops for each row execute function public.touch_updated_at();

-- One profile per login (auth.users holds email and password)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  shop_id uuid references public.shops(id) on delete set null,
  role public.user_role not null default 'owner',
  is_admin boolean not null default false,
  removed boolean not null default false,
  language public.app_language not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create index on public.profiles(shop_id);

create table public.access_logs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  from_status public.access_status,
  to_status public.access_status,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index on public.access_logs(shop_id);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  name text not null,
  phone text,
  email text,
  address text,
  property text,
  gate text,
  pets text,
  equipment text,
  lead_source public.lead_source,
  quickbooks_customer_id text,
  stripe_customer_id text,
  stripe_payment_method_id text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger customers_touch before update on public.customers for each row execute function public.touch_updated_at();
create index on public.customers(shop_id);

create table public.technicians (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  user_id uuid references auth.users(id) on delete set null,
  trade text,
  license text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger technicians_touch before update on public.technicians for each row execute function public.touch_updated_at();
create index on public.technicians(shop_id);
create index on public.technicians(user_id);

create table public.job_types (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create index on public.job_types(shop_id);

create table public.recurring_plans (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  name text not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  technician_id uuid references public.technicians(id) on delete set null,
  price numeric(10,2) not null default 0 check (price >= 0),
  interval_days int not null check (interval_days > 0),
  next_due date not null,
  start_hour int not null default 8 check (start_hour between 0 and 23),
  autopay boolean not null default false,
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger recurring_plans_touch before update on public.recurring_plans for each row execute function public.touch_updated_at();
create index on public.recurring_plans(shop_id);
create index on public.recurring_plans(customer_id);
create index on public.recurring_plans(technician_id);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  code text not null unique default ('JOB-' || public.random_code(6)),
  name text not null,
  customer_id uuid references public.customers(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  job_type_id uuid references public.job_types(id) on delete set null,
  plan_id uuid references public.recurring_plans(id) on delete set null,
  status public.job_status not null default 'scheduled',
  start_at timestamptz,
  duration_hours numeric(5,2) default 1 check (duration_hours > 0),
  total numeric(10,2) default 0 check (total >= 0),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger jobs_touch before update on public.jobs for each row execute function public.touch_updated_at();
create index on public.jobs(shop_id, start_at);
create index on public.jobs(customer_id);
create index on public.jobs(technician_id);
create index on public.jobs(job_type_id);
create index on public.jobs(plan_id);

-- Estimates and invoices point at their job (Bubble linked both ways; one direction here)
create table public.estimates (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  name text not null,
  customer_id uuid references public.customers(id) on delete set null,
  job_id uuid references public.jobs(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  status public.estimate_status not null default 'open',
  good_description text, good_price numeric(10,2) check (good_price >= 0),
  better_description text, better_price numeric(10,2) check (better_price >= 0),
  best_description text, best_price numeric(10,2) check (best_price >= 0),
  sold_option public.estimate_option,
  sold_value numeric(10,2),
  followup_count int not null default 0,
  followup_method public.followup_method,
  followup_note text,
  review_token text not null unique default public.random_token(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger estimates_touch before update on public.estimates for each row execute function public.touch_updated_at();
create index on public.estimates(shop_id);
create index on public.estimates(customer_id);
create index on public.estimates(job_id);
create index on public.estimates(technician_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  code text not null unique default ('INV-' || public.random_code(6)),
  name text not null,
  customer_id uuid references public.customers(id) on delete set null,
  job_id uuid references public.jobs(id) on delete set null,
  subtotal numeric(10,2) not null default 0,
  tax numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0 check (total >= 0),
  due_date date,
  paid boolean not null default false,
  paid_at timestamptz,
  paid_by public.payment_method,
  payment_note text,
  pay_token text not null unique default public.random_token(),
  stripe_session_id text,
  stripe_payment_intent text,
  quickbooks_invoice_id text,
  payment_synced_to_qb boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger invoices_touch before update on public.invoices for each row execute function public.touch_updated_at();
create index on public.invoices(shop_id);
create index on public.invoices(customer_id);
create index on public.invoices(job_id);

create table public.line_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete cascade,
  draft_owner uuid references auth.users(id) on delete cascade,
  description text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  price numeric(10,2) not null default 0 check (price >= 0),
  total numeric(12,2) generated always as (quantity * price) stored,
  created_at timestamptz not null default now()
);
create index on public.line_items(shop_id);
create index on public.line_items(invoice_id);
create index on public.line_items(draft_owner);

create table public.pricebook_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  name text not null,
  code text,
  category text,
  item_type public.item_type,
  cost numeric(10,2) check (cost >= 0),
  price numeric(10,2) check (price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger pricebook_touch before update on public.pricebook_items for each row execute function public.touch_updated_at();
create index on public.pricebook_items(shop_id);

create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  name text not null,
  price numeric(10,2) check (price >= 0),
  perks text,
  visits text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger membership_plans_touch before update on public.membership_plans for each row execute function public.touch_updated_at();
create index on public.membership_plans(shop_id);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  customer_id uuid not null references public.customers(id) on delete cascade,
  plan_id uuid references public.membership_plans(id) on delete set null,
  renews_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger memberships_touch before update on public.memberships for each row execute function public.touch_updated_at();
create index on public.memberships(shop_id);
create index on public.memberships(customer_id);
create index on public.memberships(plan_id);

-- Skip reasons: reference list (labels in i18n). pack null = every trade sees it.
create table public.skip_reasons (
  key text primary key,
  pack public.pack,
  sort int not null default 0
);
insert into public.skip_reasons(key, pack, sort) values
 ('no_water_access', null, 1), ('dog_loose', null, 2), ('unpaid_hold', null, 3),
 ('customer_asked', null, 4), ('gate_locked', null, 5), ('ran_out_of_time', null, 6),
 ('vacation_hold', null, 7), ('grass_dormant', null, 8), ('pool_drained', null, 9),
 ('vehicle_problem', null, 10), ('weather', null, 11), ('recently_treated', null, 12),
 ('late_cancellation', null, 13), ('yard_flooded', 'pet_waste_removal', 14), ('other', null, 99);

-- One row per visit. Trade-specific fields live in "details" (JSON), per the rebuild note.
create table public.service_records (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  customer_id uuid references public.customers(id) on delete set null,
  job_id uuid references public.jobs(id) on delete set null,
  plan_id uuid references public.recurring_plans(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  notes text,
  work text,
  checklist text,
  addons text,
  supplies text,
  details jsonb not null default '{}'::jsonb,
  skipped boolean not null default false,
  skip_reason text references public.skip_reasons(key),
  skip_note text,
  rescheduled_to date,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger service_records_touch before update on public.service_records for each row execute function public.touch_updated_at();
create index on public.service_records(shop_id, created_at);
create index on public.service_records(customer_id);
create index on public.service_records(job_id);
create index on public.service_records(plan_id);
create index on public.service_records(technician_id);
create index on public.service_records(skip_reason);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  pack public.pack,
  customer_id uuid references public.customers(id) on delete set null,
  install_on date,
  takedown_on date,
  roofline text,
  storage text,
  offer_sent boolean not null default false,
  rebooked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger seasons_touch before update on public.seasons for each row execute function public.touch_updated_at();
create index on public.seasons(shop_id);
create index on public.seasons(customer_id);

-- Outbound customer texts
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  body text not null,
  sent boolean not null default false,
  sent_by_device boolean not null default false,
  error text,
  created_at timestamptz not null default now()
);
create index on public.messages(shop_id);
create index on public.messages(customer_id);

-- Emails to send (to you or shops). A server job reads this and sends through the email provider.
create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id) on delete set null,
  to_email text not null,
  reply_to text,
  subject text not null,
  body text not null,
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);
create index on public.email_outbox(shop_id);
create index on public.email_outbox(sent_at) where sent_at is null;

-- Push tokens for the phone app (replaces Bubble's Device type)
create table public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text,
  token text not null unique,
  created_at timestamptz not null default now()
);
create index on public.device_tokens(user_id);

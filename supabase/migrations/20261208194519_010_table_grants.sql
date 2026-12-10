-- 010_table_grants (exported from the Supabase migration history)
-- This project doesn't auto-grant table access, so grant exactly what the API needs. RLS still decides which rows.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on public.customers, public.technicians, public.job_types, public.recurring_plans,
  public.jobs, public.estimates, public.invoices, public.line_items, public.pricebook_items, public.membership_plans,
  public.memberships, public.service_records, public.seasons, public.messages, public.device_tokens to authenticated;
grant select on public.shops, public.profiles, public.app_settings, public.skip_reasons, public.access_logs, public.email_outbox to authenticated;
grant select on public.app_settings to anon;

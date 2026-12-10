-- 018_audit_grant_fixes (exported from the Supabase migration history)
-- Audit 2026-12-10
-- 1) add_teammate: anon could still call it because functions also get EXECUTE through PUBLIC.
revoke execute on function public.add_teammate(text, text, public.user_role) from public, anon;
grant execute on function public.add_teammate(text, text, public.user_role) to authenticated;

-- 2) New tables picked up Supabase's default TRUNCATE/REFERENCES/TRIGGER grants (TRUNCATE skips RLS).
revoke truncate, references, trigger on public.subcontractors from anon, authenticated;
revoke all on public.support_messages from anon;
revoke truncate, references, trigger on public.support_messages from authenticated;
-- and stop future tables from getting them
alter default privileges for role postgres in schema public revoke truncate, references, trigger, maintain on tables from anon, authenticated;

-- 3) support_messages policy: evaluate auth checks once per query, not per row
drop policy support_messages_read on public.support_messages;
create policy support_messages_read on public.support_messages for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- 4) Keep the timer history from growing forever (about 350 rows a day): keep 14 days
select cron.schedule('topknot-cron-history-cleanup', '40 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '14 days'$$);

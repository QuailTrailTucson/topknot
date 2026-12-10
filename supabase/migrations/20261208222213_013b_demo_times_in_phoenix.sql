-- 013b_demo_times_in_phoenix (exported from the Supabase migration history)
-- Demo job times should land in Arizona time, not UTC
create or replace function private.demo_ts(p_day date, p_time time) returns timestamptz
language sql immutable set search_path = '' as $$ select (p_day + p_time) at time zone 'America/Phoenix' $$;
revoke all on function private.demo_ts(date, time) from public, authenticated, anon;

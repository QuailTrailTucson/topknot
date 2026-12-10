-- 014_advisor_fixes (exported from the Supabase migration history)
revoke execute on function public.add_teammate(text, text, public.user_role) from anon;

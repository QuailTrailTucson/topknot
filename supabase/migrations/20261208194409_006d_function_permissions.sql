-- 006d_function_permissions (exported from the Supabase migration history)
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.get_invoice_for_payment(text), public.get_estimate_for_review(text),
  public.choose_estimate_option(text, public.estimate_option), public.get_booking_shop(uuid),
  public.submit_booking(uuid, text, text, text, text, text, timestamptz) to anon;
revoke execute on function public.touch_updated_at(), public.random_code(int), public.random_token() from authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;

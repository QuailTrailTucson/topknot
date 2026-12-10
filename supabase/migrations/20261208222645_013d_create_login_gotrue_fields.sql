-- 013d_create_login_gotrue_fields (exported from the Supabase migration history)
-- GoTrue's Go scanner chokes on NULL token columns for hand-made users: set them to ''.
create or replace function private.create_login(p_email text, p_password text, p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change, email_change_token_new,
                          email_change_token_current, phone_change, phone_change_token, reauthentication_token,
                          is_sso_user, is_anonymous)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          lower(p_email), extensions.crypt(p_password, extensions.gen_salt('bf', 10)), now(),
          '{"provider":"email","providers":["email"]}'::jsonb,
          jsonb_build_object('name', p_name), now(), now(),
          '', '', '', '', '', '', '', '', false, false);
  insert into auth.identities (id, user_id, identity_data, provider, provider_id, created_at, updated_at, last_sign_in_at)
  values (gen_random_uuid(), v_id,
          jsonb_build_object('sub', v_id::text, 'email', lower(p_email), 'email_verified', true),
          'email', v_id::text, now(), now(), now());
  return v_id;
end $$;
revoke all on function private.create_login(text, text, text) from public, authenticated, anon;

-- 017_admin_lock_users_and_support_messages (exported from the Supabase migration history)
-- 1) Admin is locked to the Quail Trail login (app_settings.admin_email).
create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce((
    select p.is_admin from public.profiles p join auth.users u on u.id = p.id
    where p.id = auth.uid() and not p.removed
      and lower(u.email) = lower((select admin_email from public.app_settings limit 1))
  ), false)
$$;

create or replace function private.guard_admin_flag()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.is_admin and coalesce(lower((select email from auth.users where id = new.id)), '')
       <> lower((select admin_email from public.app_settings limit 1)) then
    raise exception 'Only the Quail Trail login can be a Topknot admin';
  end if;
  return new;
end $$;

drop trigger if exists profiles_admin_guard on public.profiles;
create trigger profiles_admin_guard before insert or update of is_admin on public.profiles
  for each row execute function private.guard_admin_flag();

-- clear any stray flag (none expected)
update public.profiles p set is_admin = false
where p.is_admin and not exists (select 1 from auth.users u where u.id = p.id
  and lower(u.email) = lower((select admin_email from public.app_settings limit 1)));

-- 2) Messages between Richard and any user (thread per user; kept after a demo login is deleted)
create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  shop_id uuid references public.shops(id) on delete set null,
  from_admin boolean not null default false,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  user_label text,
  shop_label text,
  is_demo boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index support_messages_user_idx on public.support_messages(user_id, created_at);
create index support_messages_shop_idx on public.support_messages(shop_id);
alter table public.support_messages enable row level security;
create policy support_messages_read on public.support_messages for select to authenticated
  using (user_id = auth.uid() or private.is_admin());
grant select on public.support_messages to authenticated;
comment on table public.support_messages is 'In-app messages between Richard (admin) and a user. Writes only through functions.';

create or replace function private.add_support_message(p_user uuid, p_from_admin boolean, p_body text)
returns public.support_messages language plpgsql security definer set search_path to '' as $$
declare r public.support_messages; v_email text; v_name text; s public.shops;
begin
  select u.email, p.name into v_email, v_name from auth.users u join public.profiles p on p.id = u.id where u.id = p_user;
  if v_email is null then raise exception 'That login no longer exists'; end if;
  select sh.* into s from public.shops sh join public.profiles p on p.shop_id = sh.id where p.id = p_user;
  insert into public.support_messages(user_id, shop_id, from_admin, body, user_label, shop_label, is_demo)
  values (p_user, s.id, p_from_admin, trim(p_body),
          coalesce(nullif(v_name,''), v_email) || case when v_email like '%@example.com' then '' else ' <' || v_email || '>' end,
          s.name, coalesce(s.is_demo, false))
  returning * into r;
  return r;
end $$;

-- user -> Richard
create or replace function public.send_support_message(p_body text)
returns void language plpgsql security definer set search_path to '' as $$
declare r public.support_messages; v_email text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if nullif(trim(p_body),'') is null then raise exception 'Write a message first'; end if;
  if (select count(*) from public.support_messages where user_id = auth.uid() and not from_admin
        and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'That''s a lot of messages. Give it a few minutes.';
  end if;
  r := private.add_support_message(auth.uid(), false, p_body);
  select email into v_email from auth.users where id = auth.uid();
  perform private.queue_email(r.shop_id, private.admin_email(),
    format('Topknot message from %s%s', coalesce(r.user_label,'a user'), case when r.is_demo then ' (demo)' else '' end),
    format(E'%s\nShop: %s%s\n\n%s\n\nReply in Topknot: %sadmin/users?user=%s',
      r.user_label, coalesce(r.shop_label,'-'), case when r.is_demo then ' (demo shop)' else '' end, r.body,
      (select site_url from public.app_settings limit 1), r.user_id),
    case when v_email like '%@example.com' then null else v_email end);
end $$;

-- user marks Richard's messages read
create or replace function public.mark_support_read()
returns void language sql security definer set search_path to '' as $$
  update public.support_messages set read_at = now()
  where user_id = auth.uid() and from_admin and read_at is null
$$;

-- Richard -> one user
create or replace function public.admin_send_message(p_user uuid, p_body text)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  if nullif(trim(p_body),'') is null then raise exception 'Write a message first'; end if;
  perform private.add_support_message(p_user, true, p_body);
  update public.support_messages set read_at = now() where user_id = p_user and not from_admin and read_at is null;
end $$;

-- Richard -> every current demo login
create or replace function public.admin_message_demo_users(p_body text)
returns integer language plpgsql security definer set search_path to '' as $$
declare v uuid; n int := 0;
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  if nullif(trim(p_body),'') is null then raise exception 'Write a message first'; end if;
  for v in select p.id from public.profiles p join public.shops s on s.id = p.shop_id
           where s.is_demo and not p.removed loop
    perform private.add_support_message(v, true, p_body); n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.admin_mark_read(p_user uuid)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  update public.support_messages set read_at = now() where user_id = p_user and not from_admin and read_at is null;
end $$;

-- 3) Every login across every shop
create or replace function public.admin_users()
returns table(user_id uuid, email text, name text, role user_role, removed boolean, is_admin boolean,
  shop_id uuid, shop_name text, is_demo boolean, pack pack, tier tier, access_status access_status,
  created_at timestamptz, last_sign_in_at timestamptz, unread integer, last_message_at timestamptz)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'Admins only'; end if;
  return query
  select p.id, u.email::text, p.name, p.role, p.removed, p.is_admin, s.id, s.name, coalesce(s.is_demo,false), s.pack, s.tier,
    s.access_status, p.created_at, u.last_sign_in_at,
    (select count(*)::int from public.support_messages m where m.user_id = p.id and not m.from_admin and m.read_at is null),
    (select max(m.created_at) from public.support_messages m where m.user_id = p.id)
  from public.profiles p join auth.users u on u.id = p.id left join public.shops s on s.id = p.shop_id
  order by coalesce(s.is_demo,false), s.name nulls last, p.created_at;
end $$;

revoke all on function public.send_support_message(text), public.mark_support_read(), public.admin_send_message(uuid,text),
  public.admin_message_demo_users(text), public.admin_mark_read(uuid), public.admin_users() from public, anon;
grant execute on function public.send_support_message(text), public.mark_support_read(), public.admin_send_message(uuid,text),
  public.admin_message_demo_users(text), public.admin_mark_read(uuid), public.admin_users() to authenticated;
revoke all on function private.add_support_message(uuid,boolean,text), private.guard_admin_flag() from public, anon, authenticated;

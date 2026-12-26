-- ============================================================================
-- R.S.R General Education School - Supabase database
-- Run the WHOLE file in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Safe to run again: it never deletes school data.
--
-- How it works
--   staff      who may use the app, and their role
--   app_data   every school record, one row per record (a class, one class's
--              attendance for one day, one student's tuition for one month ...)
-- The browser can only READ app_data, filtered by the rules below. Every write
-- goes through save_items(), which checks permission and detects two people
-- editing the same record. Deleting only marks a row as deleted, so a mistake
-- can still be recovered from this dashboard.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- tables

create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  app_id     text not null unique,
  username   text not null unique,
  role       text not null default 'teacher' check (role in ('developer', 'director', 'teacher')),
  created_at timestamptz not null default now()
);

create sequence if not exists public.app_data_rev_seq;

create table if not exists public.app_data (
  collection text not null,
  item_id    text not null,
  data       jsonb not null,
  deleted    boolean not null default false,
  owner_id   text,
  class_id   text,
  is_public  boolean not null default false,
  rev        bigint not null,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (collection, item_id)
);
create index if not exists idx_app_data_rev on public.app_data (rev);
create index if not exists idx_app_data_owner on public.app_data (owner_id);
create index if not exists idx_app_data_class on public.app_data (class_id);

-- ---------------------------------------------------------------- helpers

create or replace function private.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = (select auth.uid())
$$;

create or replace function private.my_app_id() returns text
language sql stable security definer set search_path = '' as $$
  select app_id from public.staff where user_id = (select auth.uid())
$$;

create or replace function private.my_class_ids() returns setof text
language sql stable security definer set search_path = '' as $$
  select d.item_id from public.app_data d
  where d.collection in ('khmerClasses', 'foreignClasses', 'computerClasses')
    and not d.deleted
    and d.owner_id = (select s.app_id from public.staff s where s.user_id = (select auth.uid()))
$$;

-- Works out which teacher / class a record belongs to. Never trusts the browser for this.
create or replace function private.item_meta(
  p_collection text, p_item_id text, p_data jsonb,
  out owner_id text, out class_id text, out is_public boolean
) language plpgsql immutable set search_path = '' as $$
declare
  p1 text := split_part(p_item_id, '|', 1);
  p2 text := regexp_replace(split_part(p_item_id, '|', 2), '__(noon|pm)$', '');
begin
  is_public := false;
  case
    when p_collection in ('khmerClasses', 'foreignClasses', 'computerClasses') then
      class_id := p_item_id;
      owner_id := p_data ->> 'teacherId';
    when p_collection in ('attendance', 'grades', 'termResults', 'plans') then
      class_id := p2;
    when p_collection in ('timetables', 'seating') then
      class_id := p_item_id;
    when p_collection in ('homework', 'exams') then
      class_id := p_data ->> 'classId';
    when p_collection = 'agreements' then
      if p1 = 'teacherDirector' then owner_id := p2; else class_id := p2; end if;
    when p_collection in ('teacherAttendance', 'staffCheckIns') then
      owner_id := p2;
    when p_collection in ('leaveRequests', 'teachingLogs') then
      owner_id := p_data ->> 'teacherId';
    when p_collection = 'messages' then
      owner_id := p_data ->> 'senderId';
    when p_collection = 'library' then
      owner_id := p_data ->> 'ownerId';
      is_public := owner_id is null or coalesce(p_data ->> 'visibility', 'school') <> 'private';
    when p_collection in ('teachers', 'settings', 'announcements', 'calendar') then
      is_public := true;
    when p_collection = 'tuition' then
      class_id := p_data ->> 'classId'; -- the class teacher may collect; the cashier keeps the money
    else
      raise exception 'unknown collection %', p_collection;
  end case;
end $$;

-- ---------------------------------------------------------------- read rules

alter table public.staff enable row level security;
alter table public.app_data enable row level security;

revoke all on public.staff, public.app_data from anon, authenticated;
grant select on public.staff, public.app_data to authenticated;

drop policy if exists staff_read on public.staff;
create policy staff_read on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or (select private.my_role()) in ('developer', 'director'));

drop policy if exists app_data_read on public.app_data;
create policy app_data_read on public.app_data for select to authenticated
  using (
    (select private.my_role()) is not null
    and (
      is_public
      or owner_id = (select private.my_app_id())
      or (collection <> 'library' and (select private.my_role()) in ('developer', 'director'))
      or class_id in (select private.my_class_ids())
    )
  );

-- ---------------------------------------------------------------- write rules

create or replace function private.can_write(
  p_role text, p_me text, p_collection text, p_item_id text,
  p_old jsonb, p_new jsonb, p_deleted boolean
) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  o record;
  n record;
  today date := (now() at time zone 'Asia/Phnom_Penh')::date;
  d date;
begin
  if p_role is null then return false; end if;
  select * into n from private.item_meta(p_collection, p_item_id, p_new);
  select * into o from private.item_meta(p_collection, p_item_id, coalesce(p_old, p_new));

  if p_collection = 'library' then
    return (n.owner_id is not distinct from p_me and o.owner_id is not distinct from p_me)
        or (p_role in ('developer', 'director') and o.is_public);
  end if;

  if p_role = 'developer' then return true; end if;

  if p_role = 'director' then
    if p_collection = 'teachers' then
      -- a director cannot hand out or remove director / developer rights
      return coalesce(p_new ->> 'isDeveloper', 'false') = coalesce(p_old ->> 'isDeveloper', 'false')
         and coalesce(p_new ->> 'canSwitchDeveloper', 'false') = coalesce(p_old ->> 'canSwitchDeveloper', 'false')
         and coalesce(p_new ->> 'isDirector', 'false') = coalesce(p_old ->> 'isDirector', 'false')
         and (not p_deleted or coalesce(p_old ->> 'isDirector', p_old ->> 'canSwitchDeveloper', 'false') <> 'true');
    end if;
    return true;
  end if;

  -- teacher
  if p_collection in ('khmerClasses', 'foreignClasses', 'computerClasses') then
    return p_old is not null and not p_deleted and o.owner_id = p_me and n.owner_id = p_me;
  end if;

  if p_collection = 'tuition' then
    -- a teacher records payments of students in their own classes, and never deletes one
    return not p_deleted
       and n.class_id in (select private.my_class_ids())
       and o.class_id in (select private.my_class_ids())
       and exists (
         select 1 from public.app_data c
         where c.collection in ('khmerClasses', 'foreignClasses', 'computerClasses')
           and c.item_id = n.class_id and not c.deleted
           and c.data -> 'studentsList' @> jsonb_build_array(jsonb_build_object('id', split_part(p_item_id, '|', 2)))
       );
  end if;

  if n.class_id is not null
     and p_collection in ('attendance', 'grades', 'termResults', 'timetables', 'seating',
                          'homework', 'exams', 'agreements', 'plans') then
    if p_collection = 'attendance'
       and p_new #>> '{approval,status}' = 'approved'
       and p_old #>> '{approval,status}' is distinct from 'approved' then
      return false;
    end if;
    return n.class_id in (select private.my_class_ids())
       and o.class_id in (select private.my_class_ids());
  end if;

  if n.owner_id is distinct from p_me or o.owner_id is distinct from p_me then
    return false;
  end if;

  case p_collection
    when 'agreements' then
      return coalesce(p_new ->> 'status', '') <> 'approved' or p_old ->> 'status' = 'approved';
    when 'teacherAttendance', 'staffCheckIns' then
      begin
        d := split_part(p_item_id, '|', 1)::date;
      exception when others then
        return false;
      end;
      return not p_deleted and d between today - 2 and today + 1;
    when 'leaveRequests' then
      return coalesce(p_new ->> 'status', '') = 'pending'
         and coalesce(p_old ->> 'status', 'pending') = 'pending';
    when 'teachingLogs' then
      return coalesce(p_new #>> '{review,status}', 'pending')
             in ('pending', coalesce(p_old #>> '{review,status}', 'pending'));
    when 'messages' then
      return p_deleted or (p_old is null and coalesce(p_new ->> 'status', '') = 'pending');
    else
      return false;
  end case;
end $$;

-- Saves a list of records. Each item: {collection, item_id, data, deleted, base_rev}
-- Answers per item: {status: ok | conflict | denied, rev, data, deleted}
create or replace function public.save_items(p_items jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_role text := private.my_role();
  v_me text := private.my_app_id();
  it jsonb;
  cur public.app_data%rowtype;
  v_exists boolean;
  v_old jsonb;
  v_new jsonb;
  v_del boolean;
  v_rev bigint;
  m record;
  v_out jsonb := '[]'::jsonb;
  v_readable boolean;
begin
  if v_role is null then
    raise exception 'not a staff account' using errcode = '42501';
  end if;
  -- One writer at a time, so readers never skip a revision number.
  perform pg_catalog.pg_advisory_xact_lock(727001);

  for it in select value from jsonb_array_elements(p_items) loop
    v_del := coalesce((it ->> 'deleted')::boolean, false);
    select * into cur from public.app_data
      where collection = it ->> 'collection' and item_id = it ->> 'item_id';
    v_exists := found;
    v_old := case when v_exists and not cur.deleted then cur.data end;
    -- A deletion keeps the last saved content.
    v_new := case when v_del then coalesce(v_old, it -> 'data', '{}'::jsonb) else it -> 'data' end;
    if jsonb_typeof(v_new) = 'object' and it ->> 'collection' = 'teachers' then
      v_new := v_new - 'password';
    end if;

    if v_new is null or not private.can_write(v_role, v_me, it ->> 'collection', it ->> 'item_id', v_old, v_new, v_del) then
      v_out := v_out || jsonb_build_object('status', 'denied');
      continue;
    end if;

    if v_exists and cur.rev <> coalesce((it ->> 'base_rev')::bigint, 0) then
      v_readable := cur.is_public or cur.owner_id is not distinct from v_me
        or (cur.collection <> 'library' and v_role in ('developer', 'director'))
        or cur.class_id in (select private.my_class_ids());
      if v_readable then
        v_out := v_out || jsonb_build_object(
          'status', 'conflict', 'rev', cur.rev, 'data', cur.data, 'deleted', cur.deleted);
      else
        v_out := v_out || jsonb_build_object('status', 'denied');
      end if;
      continue;
    end if;

    select * into m from private.item_meta(it ->> 'collection', it ->> 'item_id', v_new);
    v_rev := nextval('public.app_data_rev_seq');
    insert into public.app_data as a
      (collection, item_id, data, deleted, owner_id, class_id, is_public, rev, updated_by, updated_at)
    values
      (it ->> 'collection', it ->> 'item_id', v_new, v_del, m.owner_id, m.class_id, m.is_public,
       v_rev, auth.uid(), now())
    on conflict (collection, item_id) do update set
      data = excluded.data, deleted = excluded.deleted, owner_id = excluded.owner_id,
      class_id = excluded.class_id, is_public = excluded.is_public, rev = excluded.rev,
      updated_by = excluded.updated_by, updated_at = excluded.updated_at;
    v_out := v_out || jsonb_build_object('status', 'ok', 'rev', v_rev);
  end loop;
  return v_out;
end $$;

-- Payments saved before class teachers could collect: note their class so its teacher can see them.
update public.app_data
set class_id = data ->> 'classId', rev = nextval('public.app_data_rev_seq')
where collection = 'tuition' and class_id is distinct from data ->> 'classId';

-- ---------------------------------------------------------------- staff accounts

create or replace function public.my_staff() returns table (app_id text, username text, role text)
language sql stable security definer set search_path = '' as $$
  select s.app_id, s.username, s.role from public.staff s where s.user_id = (select auth.uid())
$$;

-- Creates or updates the login of one staff member. p_password may be null when only renaming.
create or replace function public.save_staff_account(
  p_app_id text, p_username text, p_role text, p_password text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_role text := private.my_role();
  v_user text := lower(trim(p_username));
  v_email text;
  t public.staff%rowtype;
  v_exists boolean;
  v_id uuid;
begin
  if v_role is null or v_role not in ('developer', 'director') then
    raise exception 'DENIED' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('developer', 'director', 'teacher') then
    raise exception 'BAD_ROLE';
  end if;
  if v_user is null or v_user !~ '^[a-z0-9._-]{3,40}$' then
    raise exception 'BAD_USERNAME';
  end if;
  if p_password is not null and (length(p_password) < 8 or octet_length(p_password) > 72) then
    raise exception 'WEAK_PASSWORD';
  end if;

  select * into t from public.staff where app_id = p_app_id;
  v_exists := found;
  if v_role = 'director' and (p_role <> 'teacher' or (v_exists and t.role <> 'teacher')) then
    raise exception 'DENIED' using errcode = '42501';
  end if;
  if v_exists and t.user_id = auth.uid() and t.role <> p_role then
    raise exception 'OWN_ROLE';
  end if;
  if exists (select 1 from public.staff s where s.username = v_user and s.app_id <> p_app_id) then
    raise exception 'USERNAME_TAKEN';
  end if;
  v_email := v_user || '@staff.rsr-school.local';

  if not v_exists then
    if p_password is null then raise exception 'PASSWORD_REQUIRED'; end if;
    if exists (select 1 from auth.users u where u.email = v_email) then
      raise exception 'USERNAME_TAKEN';
    end if;
    v_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
      extensions.crypt(p_password, extensions.gen_salt('bf', 10)), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text, 'email',
            jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
            now(), now(), now());
    insert into public.staff (user_id, app_id, username, role) values (v_id, p_app_id, v_user, p_role);
    return;
  end if;

  update public.staff set username = v_user, role = p_role where user_id = t.user_id;
  if t.username <> v_user then
    update auth.users set email = v_email, updated_at = now() where id = t.user_id;
    update auth.identities
      set identity_data = identity_data || jsonb_build_object('email', v_email), updated_at = now()
      where user_id = t.user_id and provider = 'email';
  end if;
  if p_password is not null then
    update auth.users
      set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), updated_at = now()
      where id = t.user_id;
    delete from private.qr_logins where user_id = t.user_id; -- a new password also stops the old QR code
    if t.user_id <> auth.uid() then
      delete from auth.sessions where user_id = t.user_id; -- sign out devices using the old password
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------- sign-in by QR code

-- Only a fingerprint of each code is kept, so nobody can read a working code from the database.
create table if not exists private.qr_logins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code_hash bytea not null unique,
  created_at timestamptz not null default now()
);
alter table private.qr_logins enable row level security;
revoke all on private.qr_logins from public, anon, authenticated;

-- Who may manage the code of p_app_id: the developer everyone's, the director a teacher's, all their own.
create or replace function private.qr_target(p_app_id text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_role text := private.my_role();
  t public.staff%rowtype;
begin
  if v_role is null then raise exception 'DENIED' using errcode = '42501'; end if;
  select * into t from public.staff where app_id = p_app_id;
  if not found then raise exception 'NO_ACCOUNT'; end if;
  if t.user_id = auth.uid() or v_role = 'developer' or (v_role = 'director' and t.role = 'teacher') then
    return t.user_id;
  end if;
  raise exception 'DENIED' using errcode = '42501';
end $$;

-- Stops the current code, and signs out the devices of its owner in case someone else used it.
create or replace function public.cancel_staff_qr(p_app_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := private.qr_target(p_app_id);
begin
  delete from private.qr_logins where user_id = v_id;
  if found and v_id <> auth.uid() then
    delete from auth.sessions where user_id = v_id;
  end if;
end $$;

create or replace function public.issue_staff_qr(p_app_id text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := private.qr_target(p_app_id);
  v_code text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  perform public.cancel_staff_qr(p_app_id);
  insert into private.qr_logins (user_id, code_hash) values (v_id, extensions.digest(v_code, 'sha256'));
  return v_code;
end $$;

-- Swaps a valid code for a one-time token that Supabase Auth turns into a normal session.
create or replace function public.qr_sign_in(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_token text := encode(extensions.gen_random_bytes(28), 'hex');
begin
  if p_code is null or p_code !~ '^[0-9a-f]{48}$' then return null; end if;
  select q.user_id into v_id
    from private.qr_logins q join public.staff s on s.user_id = q.user_id
    where q.code_hash = extensions.digest(p_code, 'sha256');
  if v_id is null then return null; end if;
  update auth.users set recovery_token = v_token, recovery_sent_at = now() where id = v_id;
  delete from auth.one_time_tokens where user_id = v_id and token_type = 'recovery_token';
  insert into auth.one_time_tokens (id, user_id, token_type, token_hash, relates_to, created_at, updated_at)
    select gen_random_uuid(), u.id, 'recovery_token', v_token, u.email, now(), now() from auth.users u where u.id = v_id;
  return v_token;
end $$;

-- The school year shown on the sign-in page. Nothing else is readable before signing in.
create or replace function public.school_year() returns text
language sql stable security definer set search_path = '' as $$
  select data ->> 'academicYear' from public.app_data
    where collection = 'settings' and item_id = 'default' and not deleted;
$$;

create or replace function public.delete_staff_account(p_app_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.staff%rowtype;
begin
  if private.my_role() is distinct from 'developer' then
    raise exception 'DENIED' using errcode = '42501';
  end if;
  select * into t from public.staff where app_id = p_app_id;
  if not found then return; end if;
  if t.user_id = auth.uid() then raise exception 'OWN_ACCOUNT'; end if;
  delete from auth.users where id = t.user_id;
end $$;

-- ---------------------------------------------------------------- function access

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_role(), private.my_app_id(), private.my_class_ids() to authenticated;

revoke execute on function
  public.save_items(jsonb),
  public.my_staff(),
  public.save_staff_account(text, text, text, text),
  public.delete_staff_account(text),
  public.issue_staff_qr(text),
  public.cancel_staff_qr(text),
  public.qr_sign_in(text)
from public, anon;
grant execute on function
  public.save_items(jsonb),
  public.my_staff(),
  public.save_staff_account(text, text, text, text),
  public.delete_staff_account(text),
  public.issue_staff_qr(text),
  public.cancel_staff_qr(text),
  public.qr_sign_in(text)
to authenticated;
grant execute on function public.qr_sign_in(text) to anon; -- used before signing in
revoke execute on function public.school_year() from public;
grant execute on function public.school_year() to anon, authenticated;

-- ---------------------------------------------------------------- library files (PDF, Word, ...)

insert into storage.buckets (id, name, public, file_size_limit)
values ('library', 'library', false, 26214400)
on conflict (id) do nothing;

drop policy if exists rsr_library_insert on storage.objects;
create policy rsr_library_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'library' and split_part(name, '/', 1) = (select private.my_app_id()));

drop policy if exists rsr_library_delete on storage.objects;
create policy rsr_library_delete on storage.objects for delete to authenticated
  using (bucket_id = 'library' and split_part(name, '/', 1) = (select private.my_app_id()));

drop policy if exists rsr_library_read on storage.objects;
create policy rsr_library_read on storage.objects for select to authenticated
  using (
    bucket_id = 'library'
    and (
      split_part(name, '/', 1) = (select private.my_app_id())
      -- app_data has its own read rules, so a private file stays private
      or exists (
        select 1 from public.app_data d
        where d.collection = 'library' and not d.deleted
          and d.item_id = split_part(name, '/', 2)
          and d.owner_id = split_part(name, '/', 1)
      )
    )
  );

-- ---------------------------------------------------------------- first account
-- Before running this file, create the first user in Authentication -> Users -> Add user:
--   Email:            ysotheany_rsr123@staff.rsr-school.local
--   Password:         your own new password (8 characters or more)
--   Auto Confirm User: on

insert into public.staff (user_id, app_id, username, role)
select u.id, 't-theany', 'ysotheany_rsr123', 'developer'
from auth.users u
where u.email = 'ysotheany_rsr123@staff.rsr-school.local'
  and u.email_confirmed_at is not null
  and not exists (select 1 from public.staff)
on conflict do nothing;

select case
  when exists (select 1 from public.staff where role = 'developer')
    then 'OK - ready to use'
  else 'NOT FINISHED - create the first user in Authentication, then run this file again'
end as result;

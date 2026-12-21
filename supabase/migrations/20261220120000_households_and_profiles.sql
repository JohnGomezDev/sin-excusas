-- 03: profiles, households, memberships, invite codes and onboarding RPCs

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.households (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null
    constraint ck_households_name check (char_length(btrim(name)) between 1 and 80 and name = btrim(name)),
  invite_code text not null
    constraint ck_households_invite_code check (invite_code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  timezone text not null default 'America/Bogota',
  reminder_hour smallint not null default 12
    constraint ck_households_reminder_hour check (reminder_hour between 0 and 23),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_households_invite_code unique (invite_code)
);

create table public.household_members (
  id uuid primary key default extensions.gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null
    constraint ck_household_members_role check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  constraint uq_household_members_user_id unique (user_id),
  constraint uq_household_members_household_user unique (household_id, user_id)
);

-- At most one admin per household.
create unique index uq_household_members_one_admin
  on public.household_members (household_id)
  where role = 'admin';

create index idx_household_members_household_id on public.household_members (household_id);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_households_updated_at
  before update on public.households
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth → profile sync trigger
-- ---------------------------------------------------------------------------

create or replace function public.handle_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_avatar_url text;
begin
  v_full_name := nullif(btrim(coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  )), '');
  v_avatar_url := nullif(btrim(coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture',
    ''
  )), '');

  insert into public.profiles (id, full_name, email, avatar_url)
  values (new.id, v_full_name, new.email, v_avatar_url)
  on conflict (id) do update
    set full_name = coalesce(excluded.full_name, public.profiles.full_name),
        email = coalesce(excluded.email, public.profiles.email),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        updated_at = now();

  return new;
end;
$$;

revoke all on function public.handle_auth_user_profile() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_or_updated on auth.users;
create trigger on_auth_user_created_or_updated
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute function public.handle_auth_user_profile();

-- Backfill profiles for users that already existed before this migration.
insert into public.profiles (id, full_name, email, avatar_url)
select
  u.id,
  nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')), ''),
  u.email,
  nullif(btrim(coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '')), '')
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- RLS helpers (security definer avoids policy recursion on household_members)
-- ---------------------------------------------------------------------------

create or replace function public.current_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select hm.household_id
  from public.household_members hm
  where hm.user_id = (select auth.uid())
  limit 1;
$$;

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members hm
    where hm.household_id = p_household_id
      and hm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_household_admin(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members hm
    where hm.household_id = p_household_id
      and hm.user_id = (select auth.uid())
      and hm.role = 'admin'
  );
$$;

create or replace function public.shares_household_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members me
    join public.household_members other on other.household_id = me.household_id
    where me.user_id = (select auth.uid())
      and other.user_id = p_user_id
  );
$$;

revoke all on function public.current_household_id() from public, anon;
revoke all on function public.is_household_member(uuid) from public, anon;
revoke all on function public.is_household_admin(uuid) from public, anon;
revoke all on function public.shares_household_with(uuid) from public, anon;
grant execute on function public.current_household_id() to authenticated, service_role;
grant execute on function public.is_household_member(uuid) to authenticated, service_role;
grant execute on function public.is_household_admin(uuid) to authenticated, service_role;
grant execute on function public.shares_household_with(uuid) to authenticated, service_role;

-- Internal membership checks for RPCs (not callable by clients).
create or replace function public.require_member_household(p_user_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
begin
  select hm.household_id into v_household_id
  from public.household_members hm
  where hm.user_id = p_user_id;

  if not found then
    raise exception 'NOT_IN_HOUSEHOLD';
  end if;

  return v_household_id;
end;
$$;

create or replace function public.require_admin_household(p_user_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
  v_role text;
begin
  select hm.household_id, hm.role into v_household_id, v_role
  from public.household_members hm
  where hm.user_id = p_user_id;

  if not found then
    raise exception 'NOT_IN_HOUSEHOLD';
  end if;

  if v_role <> 'admin' then
    raise exception 'NOT_ADMIN';
  end if;

  return v_household_id;
end;
$$;

revoke all on function public.require_member_household(uuid) from public, anon, authenticated;
revoke all on function public.require_admin_household(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Invite code generation
-- ---------------------------------------------------------------------------

create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text := '';
  i integer;
begin
  v_bytes := extensions.gen_random_bytes(8);
  for i in 0..7 loop
    -- Alphabet length is 32, so masking a random byte is uniform.
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) & 31) + 1, 1);
  end loop;
  return v_code;
end;
$$;

revoke all on function public.generate_invite_code() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or public.shares_household_with(id)
  );

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy households_select on public.households
  for select to authenticated
  using (public.is_household_member(id));

create policy household_members_select on public.household_members
  for select to authenticated
  using (public.is_household_member(household_id));

-- ---------------------------------------------------------------------------
-- Grants (explicit; nothing for anon)
-- ---------------------------------------------------------------------------

revoke all on table public.profiles, public.households, public.household_members
  from public, anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

-- invite_code is deliberately excluded from column grants: members read the
-- household via get_my_household(), which only exposes the code to admins.
grant select (id, name, timezone, reminder_hour, created_by, created_at, updated_at)
  on public.households to authenticated;

grant select on public.household_members to authenticated;

grant all on public.profiles, public.households, public.household_members to service_role;

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

create or replace function public.create_household(p_name text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_code text;
  v_household public.households;
  v_attempt integer;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 80 then
    raise exception 'INVALID_HOUSEHOLD_NAME';
  end if;

  if exists (select 1 from public.household_members hm where hm.user_id = v_user) then
    raise exception 'ALREADY_IN_HOUSEHOLD';
  end if;

  for v_attempt in 1..20 loop
    v_code := public.generate_invite_code();
    begin
      insert into public.households (name, invite_code, created_by)
      values (v_name, v_code, v_user)
      returning * into v_household;
      exit;
    exception when unique_violation then
      if v_attempt = 20 then
        raise exception 'INVITE_CODE_GENERATION_FAILED';
      end if;
    end;
  end loop;

  begin
    insert into public.household_members (household_id, user_id, role)
    values (v_household.id, v_user, 'admin');
  exception when unique_violation then
    raise exception 'ALREADY_IN_HOUSEHOLD';
  end;

  return v_household;
end;
$$;

create or replace function public.join_household(p_invite_code text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_invite_code, '')));
  v_household public.households;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if char_length(v_code) <> 8 then
    raise exception 'INVALID_INVITE_CODE';
  end if;

  if exists (select 1 from public.household_members hm where hm.user_id = v_user) then
    raise exception 'ALREADY_IN_HOUSEHOLD';
  end if;

  select * into v_household
  from public.households h
  where h.invite_code = v_code
  for share;

  if not found then
    raise exception 'INVALID_INVITE_CODE';
  end if;

  begin
    insert into public.household_members (household_id, user_id, role)
    values (v_household.id, v_user, 'member');
  exception when unique_violation then
    raise exception 'ALREADY_IN_HOUSEHOLD';
  end;

  return v_household;
end;
$$;

create or replace function public.regenerate_invite_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_code text;
  v_attempt integer;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);

  for v_attempt in 1..20 loop
    v_code := public.generate_invite_code();
    begin
      update public.households
      set invite_code = v_code
      where id = v_household_id;
      return v_code;
    exception when unique_violation then
      if v_attempt = 20 then
        raise exception 'INVITE_CODE_GENERATION_FAILED';
      end if;
    end;
  end loop;

  raise exception 'INVITE_CODE_GENERATION_FAILED';
end;
$$;

create or replace function public.get_my_household()
returns table (
  id uuid,
  name text,
  invite_code text,
  timezone text,
  reminder_hour smallint,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz,
  role text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    h.id,
    h.name,
    case when hm.role = 'admin' then h.invite_code else null end as invite_code,
    h.timezone,
    h.reminder_hour,
    h.created_by,
    h.created_at,
    h.updated_at,
    hm.role
  from public.household_members hm
  join public.households h on h.id = hm.household_id
  where hm.user_id = (select auth.uid());
$$;

revoke all on function public.create_household(text) from public, anon;
revoke all on function public.join_household(text) from public, anon;
revoke all on function public.regenerate_invite_code() from public, anon;
revoke all on function public.get_my_household() from public, anon;

grant execute on function public.create_household(text) to authenticated, service_role;
grant execute on function public.join_household(text) to authenticated, service_role;
grant execute on function public.regenerate_invite_code() to authenticated, service_role;
grant execute on function public.get_my_household() to authenticated, service_role;

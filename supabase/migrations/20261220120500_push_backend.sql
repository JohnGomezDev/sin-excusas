-- 08: push tokens, notification log, send-push integration, cron jobs

-- ---------------------------------------------------------------------------
-- Extensions (available on Supabase free plan)
-- ---------------------------------------------------------------------------

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.push_tokens (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  expo_token text not null
    constraint ck_push_tokens_expo_token_not_blank check (char_length(btrim(expo_token)) > 0),
  platform text not null default 'android'
    constraint ck_push_tokens_platform check (platform in ('android')),
  device_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_push_tokens_expo_token unique (expo_token)
);

create index idx_push_tokens_user_id on public.push_tokens (user_id);

create trigger trg_push_tokens_updated_at
  before update on public.push_tokens
  for each row execute function public.set_updated_at();

create table public.notification_log (
  id uuid primary key default extensions.gen_random_uuid(),
  household_id uuid references public.households (id) on delete set null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null
    constraint ck_notification_log_type check (type in ('daily_reminder')),
  business_date date not null,
  sent_at timestamptz not null default now(),
  constraint uq_notification_log_user_type_date unique (user_id, type, business_date)
);

create index idx_notification_log_household_id on public.notification_log (household_id);
create index idx_notification_log_user_id on public.notification_log (user_id);

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

alter table public.push_tokens enable row level security;
alter table public.notification_log enable row level security;

create policy push_tokens_select_own on public.push_tokens
  for select to authenticated
  using (user_id = (select auth.uid()));

-- notification_log is service-role only: no policies and no client grants.

revoke all on table public.push_tokens, public.notification_log
  from public, anon, authenticated;

grant select on public.push_tokens to authenticated;
grant all on public.push_tokens, public.notification_log to service_role;

-- ---------------------------------------------------------------------------
-- Token management RPCs (owner-scoped)
-- ---------------------------------------------------------------------------

create or replace function public.register_push_token(
  p_expo_token text,
  p_device_name text default null
)
returns public.push_tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_token text := btrim(coalesce(p_expo_token, ''));
  v_device_name text := nullif(btrim(coalesce(p_device_name, '')), '');
  v_token_row public.push_tokens;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if char_length(v_token) = 0 then
    raise exception 'INVALID_PUSH_TOKEN';
  end if;

  -- A device token belongs to only one user at a time; re-registering replaces
  -- any previous owner and reactivates the token.
  insert into public.push_tokens (user_id, expo_token, platform, device_name, is_active)
  values (v_user, v_token, 'android', v_device_name, true)
  on conflict (expo_token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        device_name = excluded.device_name,
        is_active = true,
        updated_at = now()
  returning * into v_token_row;

  return v_token_row;
end;
$$;

create or replace function public.unregister_push_token(p_expo_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_token text := btrim(coalesce(p_expo_token, ''));
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if char_length(v_token) = 0 then
    return;
  end if;

  update public.push_tokens
  set is_active = false
  where expo_token = v_token
    and user_id = v_user;
end;
$$;

revoke all on function public.register_push_token(text, text) from public, anon;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated, service_role;
grant execute on function public.unregister_push_token(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Internal push dispatch (reads URL + shared secret from Supabase Vault)
--
-- Vault entries (created out-of-band, never committed):
--   send_push_url    = https://<project-ref>.supabase.co
--   send_push_secret = shared secret matching the Edge Function env var
--                      PUSH_CRON_SECRET
-- ---------------------------------------------------------------------------

create or replace function public.post_to_send_push(p_body jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_request_id bigint;
begin
  begin
    if to_regclass('vault.decrypted_secrets') is not null then
      execute 'select decrypted_secret from vault.decrypted_secrets where name = $1 limit 1'
        into v_url
        using 'send_push_url';
      execute 'select decrypted_secret from vault.decrypted_secrets where name = $1 limit 1'
        into v_secret
        using 'send_push_secret';
    end if;
  exception when others then
    v_url := null;
    v_secret := null;
  end;

  if v_url is null or v_secret is null
     or char_length(btrim(v_url)) = 0 or char_length(btrim(v_secret)) = 0 then
    return null;
  end if;

  begin
    execute $sql$
      select net.http_post(
        url := $1,
        headers := $2,
        body := $3
      )
    $sql$
    into v_request_id
    using
      rtrim(v_url, '/') || '/functions/v1/send-push',
      jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-secret', v_secret
      ),
      p_body;

    return v_request_id;
  exception when others then
    -- Push dispatch is fire-and-forget and must never break a business
    -- transaction.
    return null;
  end;
end;
$$;

revoke all on function public.post_to_send_push(jsonb) from public, anon, authenticated;
grant execute on function public.post_to_send_push(jsonb) to service_role;

create or replace function public.notify_swap_event(p_request_id uuid, p_event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.post_to_send_push(
    jsonb_build_object(
      'mode', 'swap',
      'event', p_event,
      'swapRequestId', p_request_id
    )
  );
end;
$$;

revoke all on function public.notify_swap_event(uuid, text) from public, anon, authenticated;
grant execute on function public.notify_swap_event(uuid, text) to service_role;

create or replace function public.run_hourly_reminder()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
begin
  return public.post_to_send_push(jsonb_build_object('mode', 'reminder'));
end;
$$;

revoke all on function public.run_hourly_reminder() from public, anon, authenticated;
grant execute on function public.run_hourly_reminder() to service_role;

create or replace function public.run_daily_maintenance()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household record;
begin
  for v_household in select h.id from public.households h loop
    perform public.generate_occurrences_for_window(v_household.id);
  end loop;

  perform public.expire_stale_swap_requests();
end;
$$;

revoke all on function public.run_daily_maintenance() from public, anon, authenticated;
grant execute on function public.run_daily_maintenance() to service_role;

-- ---------------------------------------------------------------------------
-- pg_cron schedules (UTC)
-- ---------------------------------------------------------------------------

do $do$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
    from cron.job
    where jobname in ('send-push-reminder-hourly', 'daily-maintenance');

    perform cron.schedule(
      'send-push-reminder-hourly',
      '0 * * * *',
      $cron$select public.run_hourly_reminder();$cron$
    );

    perform cron.schedule(
      'daily-maintenance',
      '0 5 * * *',
      $cron$select public.run_daily_maintenance();$cron$
    );
  end if;
end;
$do$;

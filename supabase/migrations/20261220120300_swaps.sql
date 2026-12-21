-- 06: swaps (barter) domain, atomic acceptance, expiration and cascade wiring

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------

create table public.swap_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  task_id uuid not null references public.tasks (id),
  requested_by uuid not null references public.profiles (id),
  target_user_id uuid not null references public.profiles (id),
  requester_occurrence_id uuid references public.occurrences (id) on delete set null,
  target_occurrence_id uuid references public.occurrences (id) on delete set null,
  requester_date date not null,
  target_date date not null,
  status text not null default 'pending'
    constraint ck_swap_requests_status
    check (status in ('pending', 'accepted', 'rejected', 'canceled', 'expired')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  resolved_by uuid references public.profiles (id),
  expired_reason text,
  constraint ck_swap_requests_distinct_users check (requested_by <> target_user_id),
  constraint ck_swap_requests_distinct_dates check (requester_date <> target_date)
);

create index idx_swap_requests_household_id on public.swap_requests (household_id);
create index idx_swap_requests_status on public.swap_requests (status);
create index idx_swap_requests_requested_by on public.swap_requests (requested_by);
create index idx_swap_requests_target_user_id on public.swap_requests (target_user_id);
create index idx_swap_requests_requester_occurrence_id on public.swap_requests (requester_occurrence_id);
create index idx_swap_requests_target_occurrence_id on public.swap_requests (target_occurrence_id);
create index idx_swap_requests_task_id on public.swap_requests (task_id);

create unique index uq_swap_requests_pending_requester_occurrence
  on public.swap_requests (requester_occurrence_id)
  where status = 'pending' and requester_occurrence_id is not null;

create unique index uq_swap_requests_pending_target_occurrence
  on public.swap_requests (target_occurrence_id)
  where status = 'pending' and target_occurrence_id is not null;

-- An occurrence cannot participate in two pending requests, even in different
-- roles (as requester occurrence in one and target occurrence in another).
create or replace function public.enforce_single_pending_swap_occurrence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'pending' then
    if new.requester_occurrence_id is not null
       and new.requester_occurrence_id = new.target_occurrence_id then
      raise exception 'SAME_OCCURRENCE';
    end if;

    if exists (
      select 1
      from public.swap_requests sr
      where sr.id <> new.id
        and sr.status = 'pending'
        and sr.household_id = new.household_id
        and (
          sr.requester_occurrence_id = new.requester_occurrence_id
          or sr.requester_occurrence_id = new.target_occurrence_id
          or sr.target_occurrence_id = new.requester_occurrence_id
          or sr.target_occurrence_id = new.target_occurrence_id
        )
    ) then
      raise exception 'SWAP_IN_PROGRESS';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_single_pending_swap_occurrence() from public, anon, authenticated;

create trigger trg_swap_requests_single_pending
  before insert or update of status, requester_occurrence_id, target_occurrence_id
  on public.swap_requests
  for each row execute function public.enforce_single_pending_swap_occurrence();

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

alter table public.swap_requests enable row level security;

create policy swap_requests_select_party on public.swap_requests
  for select to authenticated
  using (
    public.is_household_member(household_id)
    and (
      requested_by = (select auth.uid())
      or target_user_id = (select auth.uid())
    )
  );

revoke all on table public.swap_requests from public, anon, authenticated;
grant select on public.swap_requests to authenticated;
grant all on public.swap_requests to service_role;

-- ---------------------------------------------------------------------------
-- Notification integration point (replaced with the real push helper in 08)
-- ---------------------------------------------------------------------------

create or replace function public.notify_swap_event(p_request_id uuid, p_event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Intentionally a no-op until the send-push Edge Function is wired in task 08.
  return;
end;
$$;

revoke all on function public.notify_swap_event(uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Swap validation / expiration helpers
-- ---------------------------------------------------------------------------

create or replace function public.swap_request_invalid_reason(p_request_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_req public.swap_requests;
  v_today date;
  v_req_occ public.occurrences;
  v_tgt_occ public.occurrences;
begin
  select * into v_req
  from public.swap_requests sr
  where sr.id = p_request_id;

  if not found then
    return 'REQUEST_NOT_FOUND';
  end if;

  v_today := public.household_business_date(v_req.household_id);

  if v_req.requester_date < v_today or v_req.target_date < v_today then
    return 'DATE_PASSED';
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_req.household_id
      and hm.user_id = v_req.requested_by
  ) or not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_req.household_id
      and hm.user_id = v_req.target_user_id
  ) then
    return 'MEMBER_NOT_IN_HOUSEHOLD';
  end if;

  if v_req.requester_occurrence_id is null or v_req.target_occurrence_id is null then
    return 'OCCURRENCE_MISSING';
  end if;

  select * into v_req_occ
  from public.occurrences o
  where o.id = v_req.requester_occurrence_id
    and o.household_id = v_req.household_id;

  if not found then
    return 'OCCURRENCE_MISSING';
  end if;

  select * into v_tgt_occ
  from public.occurrences o
  where o.id = v_req.target_occurrence_id
    and o.household_id = v_req.household_id;

  if not found then
    return 'OCCURRENCE_MISSING';
  end if;

  if v_req_occ.status <> 'pending' or v_tgt_occ.status <> 'pending' then
    return 'OCCURRENCE_NOT_PENDING';
  end if;

  if v_req_occ.assignee_id <> v_req.requested_by
     or v_tgt_occ.assignee_id <> v_req.target_user_id
     or v_req_occ.occurrence_date <> v_req.requester_date
     or v_tgt_occ.occurrence_date <> v_req.target_date
     or v_req_occ.task_id <> v_req.task_id
     or v_tgt_occ.task_id <> v_req.task_id then
    return 'OCCURRENCE_CHANGED';
  end if;

  if exists (
    select 1 from public.occurrences o
    where o.household_id = v_req.household_id
      and o.task_id = v_req.task_id
      and o.occurrence_date = v_req.target_date
      and o.assignee_id = v_req.requested_by
  ) then
    return 'DUPLICATE_TASK';
  end if;

  if exists (
    select 1 from public.occurrences o
    where o.household_id = v_req.household_id
      and o.task_id = v_req.task_id
      and o.occurrence_date = v_req.requester_date
      and o.assignee_id = v_req.target_user_id
  ) then
    return 'DUPLICATE_TASK';
  end if;

  return null;
end;
$$;

revoke all on function public.swap_request_invalid_reason(uuid) from public, anon, authenticated;
grant execute on function public.swap_request_invalid_reason(uuid) to service_role;

create or replace function public.expire_swap_requests_for_occurrence(
  p_occurrence_id uuid,
  p_reason text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_id uuid;
  v_count integer := 0;
begin
  for v_request_id in
    select sr.id
    from public.swap_requests sr
    where sr.status = 'pending'
      and (
        sr.requester_occurrence_id = p_occurrence_id
        or sr.target_occurrence_id = p_occurrence_id
      )
    for update
  loop
    update public.swap_requests
    set status = 'expired',
        expired_reason = p_reason,
        responded_at = now()
    where id = v_request_id;

    if p_reason <> 'OCCURRENCE_COMPLETED' then
      perform public.notify_swap_event(v_request_id, 'swap_expired');
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.expire_swap_requests_for_occurrence(uuid, text)
  from public, anon, authenticated;
grant execute on function public.expire_swap_requests_for_occurrence(uuid, text) to service_role;

create or replace function public.expire_swap_requests_for_assignment(
  p_assignment_id uuid,
  p_today date,
  p_reason text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_id uuid;
  v_count integer := 0;
begin
  for v_request_id in
    select sr.id
    from public.swap_requests sr
    where sr.status = 'pending'
      and (
        sr.requester_occurrence_id in (
          select o.id from public.occurrences o
          where o.assignment_id = p_assignment_id
            and o.status = 'pending'
            and o.occurrence_date >= p_today
        )
        or sr.target_occurrence_id in (
          select o.id from public.occurrences o
          where o.assignment_id = p_assignment_id
            and o.status = 'pending'
            and o.occurrence_date >= p_today
        )
      )
    for update
  loop
    update public.swap_requests
    set status = 'expired',
        expired_reason = p_reason,
        responded_at = now()
    where id = v_request_id;

    perform public.notify_swap_event(v_request_id, 'swap_expired');
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.expire_swap_requests_for_assignment(uuid, date, text)
  from public, anon, authenticated;
grant execute on function public.expire_swap_requests_for_assignment(uuid, date, text)
  to service_role;

create or replace function public.expire_swap_requests_for_task(
  p_task_id uuid,
  p_household_id uuid,
  p_reason text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_id uuid;
  v_count integer := 0;
begin
  for v_request_id in
    select sr.id
    from public.swap_requests sr
    where sr.household_id = p_household_id
      and sr.task_id = p_task_id
      and sr.status = 'pending'
    for update
  loop
    update public.swap_requests
    set status = 'expired',
        expired_reason = p_reason,
        responded_at = now()
    where id = v_request_id;

    perform public.notify_swap_event(v_request_id, 'swap_expired');
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.expire_swap_requests_for_task(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.expire_swap_requests_for_task(uuid, uuid, text)
  to service_role;

create or replace function public.expire_stale_swap_requests()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request record;
  v_reason text;
  v_count integer := 0;
begin
  for v_request in
    select sr.id
    from public.swap_requests sr
    where sr.status = 'pending'
  loop
    v_reason := public.swap_request_invalid_reason(v_request.id);

    if v_reason is not null then
      update public.swap_requests
      set status = 'expired',
          expired_reason = v_reason,
          responded_at = now()
      where id = v_request.id
        and status = 'pending';

      if found then
        v_count := v_count + 1;
      end if;
    end if;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.expire_stale_swap_requests() from public, anon, authenticated;
grant execute on function public.expire_stale_swap_requests() to service_role;

-- ---------------------------------------------------------------------------
-- Client RPCs
-- ---------------------------------------------------------------------------

create or replace function public.list_swap_candidates(
  p_my_occurrence_id uuid,
  p_target_user_id uuid
)
returns setof public.occurrences
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_my public.occurrences;
  v_household_id uuid;
  v_today date;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_my
  from public.occurrences o
  where o.id = p_my_occurrence_id;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  v_household_id := v_my.household_id;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = v_user
  ) then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  -- Return no candidates for self, foreign targets, or invalid source occurrences.
  if p_target_user_id is null
     or p_target_user_id = v_user
     or v_my.assignee_id <> v_user
     or v_my.status <> 'pending' then
    return;
  end if;

  v_today := public.household_business_date(v_household_id);

  if v_my.occurrence_date < v_today then
    return;
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = p_target_user_id
  ) then
    return;
  end if;

  perform public.expire_stale_swap_requests();

  if exists (
    select 1 from public.swap_requests sr
    where sr.status = 'pending'
      and (
        sr.requester_occurrence_id = v_my.id
        or sr.target_occurrence_id = v_my.id
      )
  ) then
    return;
  end if;

  return query
  select o.*
  from public.occurrences o
  where o.household_id = v_household_id
    and o.task_id = v_my.task_id
    and o.status = 'pending'
    and o.occurrence_date >= v_today
    and o.assignee_id = p_target_user_id
    and o.occurrence_date <> v_my.occurrence_date
    and not exists (
      select 1 from public.swap_requests sr
      where sr.status = 'pending'
        and (
          sr.requester_occurrence_id = o.id
          or sr.target_occurrence_id = o.id
        )
    )
    and not exists (
      select 1 from public.occurrences dup
      where dup.household_id = v_household_id
        and dup.task_id = v_my.task_id
        and dup.occurrence_date = o.occurrence_date
        and dup.assignee_id = v_user
    )
    and not exists (
      select 1 from public.occurrences dup
      where dup.household_id = v_household_id
        and dup.task_id = v_my.task_id
        and dup.occurrence_date = v_my.occurrence_date
        and dup.assignee_id = p_target_user_id
    )
  order by o.occurrence_date;
end;
$$;

create or replace function public.propose_swap(
  p_my_occurrence_id uuid,
  p_target_occurrence_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_my public.occurrences;
  v_target public.occurrences;
  v_request_id uuid;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select o.household_id into v_household_id
  from public.occurrences o
  where o.id = p_my_occurrence_id;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = v_user
  ) then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  perform 1 from public.households h where h.id = v_household_id for update;
  perform public.expire_stale_swap_requests();

  select * into v_my
  from public.occurrences o
  where o.id = p_my_occurrence_id
    and o.household_id = v_household_id
  for update;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  select * into v_target
  from public.occurrences o
  where o.id = p_target_occurrence_id
    and o.household_id = v_household_id
  for update;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  if v_my.assignee_id <> v_user then
    raise exception 'NOT_ASSIGNEE';
  end if;

  v_today := public.household_business_date(v_household_id);

  if v_my.status <> 'pending' or v_target.status <> 'pending' then
    raise exception 'OCCURRENCE_NOT_PENDING';
  end if;

  if v_my.occurrence_date < v_today or v_target.occurrence_date < v_today then
    raise exception 'DATE_IN_PAST';
  end if;

  if v_target.assignee_id = v_user then
    raise exception 'SAME_USER';
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = v_target.assignee_id
  ) then
    raise exception 'NOT_MEMBER';
  end if;

  if v_my.task_id <> v_target.task_id then
    raise exception 'DIFFERENT_TASK';
  end if;

  if v_my.occurrence_date = v_target.occurrence_date then
    raise exception 'SAME_DATE';
  end if;

  if exists (
    select 1 from public.swap_requests sr
    where sr.status = 'pending'
      and (
        sr.requester_occurrence_id in (v_my.id, v_target.id)
        or sr.target_occurrence_id in (v_my.id, v_target.id)
      )
  ) then
    raise exception 'SWAP_IN_PROGRESS';
  end if;

  if exists (
    select 1 from public.occurrences o
    where o.household_id = v_household_id
      and o.task_id = v_my.task_id
      and o.occurrence_date = v_target.occurrence_date
      and o.assignee_id = v_user
  ) then
    raise exception using
      message = 'DUPLICATE_TASK',
      detail = v_target.occurrence_date::text;
  end if;

  if exists (
    select 1 from public.occurrences o
    where o.household_id = v_household_id
      and o.task_id = v_my.task_id
      and o.occurrence_date = v_my.occurrence_date
      and o.assignee_id = v_target.assignee_id
  ) then
    raise exception using
      message = 'DUPLICATE_TASK',
      detail = v_my.occurrence_date::text;
  end if;

  begin
    insert into public.swap_requests (
      household_id,
      task_id,
      requested_by,
      target_user_id,
      requester_occurrence_id,
      target_occurrence_id,
      requester_date,
      target_date,
      status
    )
    values (
      v_household_id,
      v_my.task_id,
      v_user,
      v_target.assignee_id,
      v_my.id,
      v_target.id,
      v_my.occurrence_date,
      v_target.occurrence_date,
      'pending'
    )
    returning id into v_request_id;
  exception when unique_violation then
    raise exception 'SWAP_IN_PROGRESS';
  end;

  perform public.notify_swap_event(v_request_id, 'swap_requested');

  return v_request_id;
end;
$$;

create or replace function public.respond_to_swap(
  p_request_id uuid,
  p_accept boolean
)
returns public.swap_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_request public.swap_requests;
  v_updated public.swap_requests;
  v_reason text;
  v_req_occ public.occurrences;
  v_tgt_occ public.occurrences;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if p_accept is null then
    raise exception 'INVALID_INPUT';
  end if;

  select * into v_request
  from public.swap_requests sr
  where sr.id = p_request_id;

  if not found then
    raise exception 'REQUEST_NOT_FOUND';
  end if;

  if v_request.target_user_id <> v_user then
    raise exception 'NOT_ALLOWED';
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_request.household_id
      and hm.user_id = v_user
  ) then
    raise exception 'NOT_ALLOWED';
  end if;

  perform 1 from public.households h where h.id = v_request.household_id for update;

  select * into v_request
  from public.swap_requests sr
  where sr.id = p_request_id
  for update;

  if not found then
    raise exception 'REQUEST_NOT_FOUND';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'REQUEST_NOT_PENDING';
  end if;

  if v_request.requester_occurrence_id is not null then
    select * into v_req_occ
    from public.occurrences o
    where o.id = v_request.requester_occurrence_id
      and o.household_id = v_request.household_id
    for update;
  end if;

  if v_request.target_occurrence_id is not null then
    select * into v_tgt_occ
    from public.occurrences o
    where o.id = v_request.target_occurrence_id
      and o.household_id = v_request.household_id
    for update;
  end if;

  v_reason := public.swap_request_invalid_reason(p_request_id);

  if v_reason is not null then
    update public.swap_requests
    set status = 'expired',
        expired_reason = v_reason,
        responded_at = now(),
        resolved_by = v_user
    where id = p_request_id
    returning * into v_updated;

    perform public.notify_swap_event(p_request_id, 'swap_expired');
    return v_updated;
  end if;

  if not p_accept then
    update public.swap_requests
    set status = 'rejected',
        responded_at = now(),
        resolved_by = v_user
    where id = p_request_id
    returning * into v_updated;

    perform public.notify_swap_event(p_request_id, 'swap_rejected');
    return v_updated;
  end if;

  -- Accepted: exchange assignees atomically and detach both occurrences from
  -- their original rules.
  begin
    if v_req_occ.assignment_id is not null then
      insert into public.assignment_exclusions (household_id, assignment_id, occurrence_date)
      values (
        v_request.household_id,
        v_req_occ.assignment_id,
        v_req_occ.occurrence_date
      )
      on conflict on constraint uq_assignment_exclusions_assignment_date do nothing;
    end if;

    if v_tgt_occ.assignment_id is not null then
      insert into public.assignment_exclusions (household_id, assignment_id, occurrence_date)
      values (
        v_request.household_id,
        v_tgt_occ.assignment_id,
        v_tgt_occ.occurrence_date
      )
      on conflict on constraint uq_assignment_exclusions_assignment_date do nothing;
    end if;

    update public.occurrences
    set assignee_id = v_request.target_user_id,
        assignment_id = null,
        is_from_swap = true,
        updated_at = now()
    where id = v_req_occ.id;

    update public.occurrences
    set assignee_id = v_request.requested_by,
        assignment_id = null,
        is_from_swap = true,
        updated_at = now()
    where id = v_tgt_occ.id;
  exception when unique_violation then
    -- Last-line defense: a concurrent change created a duplicate. The sub
    -- transaction rolled back both occurrence updates; expire the request.
    update public.swap_requests
    set status = 'expired',
        expired_reason = 'DUPLICATE_TASK',
        responded_at = now(),
        resolved_by = v_user
    where id = p_request_id
    returning * into v_updated;

    perform public.notify_swap_event(p_request_id, 'swap_expired');
    return v_updated;
  end;

  update public.swap_requests
  set status = 'accepted',
      responded_at = now(),
      resolved_by = v_user
  where id = p_request_id
  returning * into v_updated;

  perform public.notify_swap_event(p_request_id, 'swap_accepted');

  return v_updated;
end;
$$;

create or replace function public.cancel_swap(p_request_id uuid)
returns public.swap_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_request public.swap_requests;
  v_updated public.swap_requests;
  v_reason text;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select * into v_request
  from public.swap_requests sr
  where sr.id = p_request_id;

  if not found then
    raise exception 'REQUEST_NOT_FOUND';
  end if;

  if v_request.requested_by <> v_user then
    raise exception 'NOT_ALLOWED';
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_request.household_id
      and hm.user_id = v_user
  ) then
    raise exception 'NOT_ALLOWED';
  end if;

  perform 1 from public.households h where h.id = v_request.household_id for update;

  select * into v_request
  from public.swap_requests sr
  where sr.id = p_request_id
  for update;

  if not found then
    raise exception 'REQUEST_NOT_FOUND';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'REQUEST_NOT_PENDING';
  end if;

  v_reason := public.swap_request_invalid_reason(p_request_id);

  if v_reason is not null then
    update public.swap_requests
    set status = 'expired',
        expired_reason = v_reason,
        responded_at = now(),
        resolved_by = v_user
    where id = p_request_id
    returning * into v_updated;

    perform public.notify_swap_event(p_request_id, 'swap_expired');
    return v_updated;
  end if;

  update public.swap_requests
  set status = 'canceled',
      responded_at = now(),
      resolved_by = v_user
  where id = p_request_id
  returning * into v_updated;

  perform public.notify_swap_event(p_request_id, 'swap_canceled');

  return v_updated;
end;
$$;

revoke all on function public.list_swap_candidates(uuid, uuid) from public, anon;
revoke all on function public.propose_swap(uuid, uuid) from public, anon;
revoke all on function public.respond_to_swap(uuid, boolean) from public, anon;
revoke all on function public.cancel_swap(uuid) from public, anon;

grant execute on function public.list_swap_candidates(uuid, uuid) to authenticated, service_role;
grant execute on function public.propose_swap(uuid, uuid) to authenticated, service_role;
grant execute on function public.respond_to_swap(uuid, boolean) to authenticated, service_role;
grant execute on function public.cancel_swap(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Cascade updates to RPCs introduced in migrations 04 and 05
-- ---------------------------------------------------------------------------

create or replace function public.complete_occurrence(p_occurrence_id uuid)
returns public.occurrences
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_occurrence public.occurrences;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select o.household_id into v_household_id
  from public.occurrences o
  where o.id = p_occurrence_id;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = v_user
  ) then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  perform 1 from public.households h where h.id = v_household_id for update;

  select * into v_occurrence
  from public.occurrences o
  where o.id = p_occurrence_id
    and o.household_id = v_household_id
  for update;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  if v_occurrence.assignee_id <> v_user then
    raise exception 'NOT_ASSIGNEE';
  end if;

  if v_occurrence.status = 'completed' then
    return v_occurrence;
  end if;

  v_today := public.household_business_date(v_household_id);

  if v_occurrence.occurrence_date <> v_today then
    raise exception 'NOT_TODAY';
  end if;

  update public.occurrences
  set status = 'completed',
      completed_at = now(),
      completed_by = v_user,
      updated_at = now()
  where id = v_occurrence.id
  returning * into v_occurrence;

  perform public.expire_swap_requests_for_occurrence(v_occurrence.id, 'OCCURRENCE_COMPLETED');

  return v_occurrence;
end;
$$;

create or replace function public.delete_task(p_task_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_task public.tasks;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);
  perform 1 from public.households h where h.id = v_household_id for update;

  select * into v_task
  from public.tasks t
  where t.id = p_task_id
    and t.household_id = v_household_id
  for update;

  if not found then
    raise exception 'TASK_NOT_FOUND';
  end if;

  if v_task.is_archived then
    raise exception 'TASK_ALREADY_ARCHIVED';
  end if;

  v_today := public.household_business_date(v_household_id);

  perform public.expire_swap_requests_for_task(p_task_id, v_household_id, 'TASK_ARCHIVED');

  delete from public.occurrences o
  where o.household_id = v_household_id
    and o.task_id = p_task_id
    and o.status = 'pending'
    and o.occurrence_date >= v_today;

  delete from public.assignments a
  where a.household_id = v_household_id
    and a.task_id = p_task_id;

  update public.tasks
  set is_archived = true
  where id = p_task_id;
end;
$$;

create or replace function public.update_assignment(
  p_assignment_id uuid,
  p_task_id uuid default null,
  p_assignee_id uuid default null,
  p_weekday smallint default null,
  p_start_date date default null,
  p_occurrence_date date default null
)
returns public.assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_window_end date;
  v_old public.assignments;
  v_new public.assignments;
  v_task public.tasks;
  v_task_id uuid;
  v_assignee_id uuid;
  v_weekday smallint;
  v_start_date date;
  v_occurrence_date date;
  v_dates date[];
  v_conflicts date[];
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);
  perform 1 from public.households h where h.id = v_household_id for update;

  select * into v_old
  from public.assignments a
  where a.id = p_assignment_id
    and a.household_id = v_household_id
  for update;

  if not found then
    raise exception 'ASSIGNMENT_NOT_FOUND';
  end if;

  v_today := public.household_business_date(v_household_id);
  v_window_end := public.household_window_end(v_household_id);

  v_task_id := coalesce(p_task_id, v_old.task_id);
  v_assignee_id := coalesce(p_assignee_id, v_old.assignee_id);

  select * into v_task
  from public.tasks t
  where t.id = v_task_id
    and t.household_id = v_household_id;

  if not found then
    raise exception 'TASK_NOT_FOUND';
  end if;

  if v_task.is_archived then
    raise exception 'TASK_ARCHIVED';
  end if;

  if not exists (
    select 1
    from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = v_assignee_id
  ) then
    raise exception 'NOT_MEMBER';
  end if;

  if v_old.kind = 'recurring' then
    v_weekday := coalesce(p_weekday, v_old.weekday);
    v_start_date := coalesce(p_start_date, v_old.start_date);

    if v_weekday is null or v_weekday < 1 or v_weekday > 7 then
      raise exception 'INVALID_WEEKDAY';
    end if;

    select coalesce(array_agg(d), '{}'::date[]) into v_dates
    from public.recurring_occurrence_dates(
      v_weekday, v_start_date, v_today, v_window_end
    ) as d;

    v_conflicts := public.find_conflicting_dates(
      v_household_id,
      v_task_id,
      v_assignee_id,
      v_dates,
      v_old.id,
      null
    );

    if cardinality(v_conflicts) > 0 then
      raise exception using
        message = 'CONFLICT_DATES',
        detail = array_to_string(v_conflicts, ',');
    end if;

    perform public.expire_swap_requests_for_assignment(v_old.id, v_today, 'ASSIGNMENT_UPDATED');

    delete from public.occurrences o
    where o.assignment_id = v_old.id
      and o.status = 'pending'
      and o.occurrence_date >= v_today;

    update public.assignments
    set task_id = v_task_id,
        assignee_id = v_assignee_id,
        weekday = v_weekday,
        start_date = v_start_date
    where id = v_old.id
    returning * into v_new;

    perform public.generate_occurrences_for_window(v_household_id);

    return v_new;
  end if;

  if v_old.occurrence_date < v_today then
    raise exception 'ASSIGNMENT_IN_PAST';
  end if;

  v_occurrence_date := coalesce(p_occurrence_date, v_old.occurrence_date);

  if v_occurrence_date < v_today then
    raise exception 'DATE_IN_PAST';
  end if;

  v_conflicts := public.find_conflicting_dates(
    v_household_id,
    v_task_id,
    v_assignee_id,
    array[v_occurrence_date],
    v_old.id,
    null
  );

  if cardinality(v_conflicts) > 0 then
    raise exception using
      message = 'CONFLICT_DATES',
      detail = array_to_string(v_conflicts, ',');
  end if;

  perform public.expire_swap_requests_for_assignment(v_old.id, v_today, 'ASSIGNMENT_UPDATED');

  delete from public.occurrences o
  where o.assignment_id = v_old.id
    and o.status = 'pending'
    and o.occurrence_date >= v_today;

  update public.assignments
  set task_id = v_task_id,
      assignee_id = v_assignee_id,
      occurrence_date = v_occurrence_date
  where id = v_old.id
  returning * into v_new;

  if not exists (
    select 1
    from public.assignment_exclusions e
    where e.assignment_id = v_old.id
      and e.occurrence_date = v_occurrence_date
  ) then
    begin
      insert into public.occurrences (
        household_id, task_id, assignee_id, occurrence_date, assignment_id
      )
      values (
        v_household_id, v_task_id, v_assignee_id, v_occurrence_date, v_old.id
      );
    exception when unique_violation then
      raise exception using
        message = 'CONFLICT_DATES',
        detail = v_occurrence_date::text;
    end;
  end if;

  return v_new;
end;
$$;

create or replace function public.delete_assignment(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_assignment public.assignments;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);
  perform 1 from public.households h where h.id = v_household_id for update;

  select * into v_assignment
  from public.assignments a
  where a.id = p_assignment_id
    and a.household_id = v_household_id
  for update;

  if not found then
    raise exception 'ASSIGNMENT_NOT_FOUND';
  end if;

  v_today := public.household_business_date(v_household_id);

  perform public.expire_swap_requests_for_assignment(
    p_assignment_id, v_today, 'ASSIGNMENT_DELETED'
  );

  delete from public.occurrences o
  where o.assignment_id = p_assignment_id
    and o.status = 'pending'
    and o.occurrence_date >= v_today;

  delete from public.assignments a
  where a.id = p_assignment_id;
end;
$$;

create or replace function public.reassign_occurrence(
  p_occurrence_id uuid,
  p_new_assignee_id uuid
)
returns public.occurrences
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_occurrence public.occurrences;
  v_updated public.occurrences;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);
  perform 1 from public.households h where h.id = v_household_id for update;

  select * into v_occurrence
  from public.occurrences o
  where o.id = p_occurrence_id
    and o.household_id = v_household_id
  for update;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  if v_occurrence.status <> 'pending' then
    raise exception 'OCCURRENCE_NOT_PENDING';
  end if;

  v_today := public.household_business_date(v_household_id);

  if v_occurrence.occurrence_date < v_today then
    raise exception 'DATE_IN_PAST';
  end if;

  if not exists (
    select 1
    from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = p_new_assignee_id
  ) then
    raise exception 'NOT_MEMBER';
  end if;

  if exists (
    select 1
    from public.occurrences o
    where o.household_id = v_household_id
      and o.task_id = v_occurrence.task_id
      and o.occurrence_date = v_occurrence.occurrence_date
      and o.assignee_id = p_new_assignee_id
      and o.id <> v_occurrence.id
  ) then
    raise exception using
      message = 'DUPLICATE_TASK',
      detail = v_occurrence.occurrence_date::text;
  end if;

  perform public.expire_swap_requests_for_occurrence(
    v_occurrence.id, 'OCCURRENCE_REASSIGNED'
  );

  if v_occurrence.assignment_id is not null then
    insert into public.assignment_exclusions (household_id, assignment_id, occurrence_date)
    values (v_household_id, v_occurrence.assignment_id, v_occurrence.occurrence_date)
    on conflict on constraint uq_assignment_exclusions_assignment_date do nothing;
  end if;

  update public.occurrences
  set assignee_id = p_new_assignee_id,
      assignment_id = null
  where id = v_occurrence.id
  returning * into v_updated;

  return v_updated;
end;
$$;

create or replace function public.delete_occurrence(p_occurrence_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
  v_occurrence public.occurrences;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);
  perform 1 from public.households h where h.id = v_household_id for update;

  select * into v_occurrence
  from public.occurrences o
  where o.id = p_occurrence_id
    and o.household_id = v_household_id
  for update;

  if not found then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  if v_occurrence.status <> 'pending' then
    raise exception 'OCCURRENCE_NOT_PENDING';
  end if;

  v_today := public.household_business_date(v_household_id);

  if v_occurrence.occurrence_date < v_today then
    raise exception 'DATE_IN_PAST';
  end if;

  perform public.expire_swap_requests_for_occurrence(v_occurrence.id, 'OCCURRENCE_DELETED');

  if v_occurrence.assignment_id is not null then
    insert into public.assignment_exclusions (household_id, assignment_id, occurrence_date)
    values (v_household_id, v_occurrence.assignment_id, v_occurrence.occurrence_date)
    on conflict on constraint uq_assignment_exclusions_assignment_date do nothing;
  end if;

  delete from public.occurrences o where o.id = v_occurrence.id;
end;
$$;

-- 05: occurrence completion rules (business-day evaluation in household timezone)

-- Derived state helper: "overdue" is never stored.
-- It is pending && occurrence_date < business date in the household timezone.
create or replace function public.occurrence_state(
  p_status text,
  p_occurrence_date date,
  p_business_date date
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_status = 'pending' and p_occurrence_date < p_business_date then 'overdue'
    else p_status
  end;
$$;

revoke all on function public.occurrence_state(text, date, date) from public, anon;
grant execute on function public.occurrence_state(text, date, date) to authenticated, service_role;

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
    select 1
    from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = v_user
  ) then
    raise exception 'OCCURRENCE_NOT_FOUND';
  end if;

  -- Serialize mutations for the household, then lock the occurrence.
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

  -- Documented idempotent behavior: completing an already-completed
  -- occurrence returns the current row without modifying it.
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

  -- Pending swap requests on this occurrence are expired by the cascade added
  -- in migration 06.

  return v_occurrence;
end;
$$;

create or replace function public.uncomplete_occurrence(p_occurrence_id uuid)
returns public.occurrences
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_is_admin boolean;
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
    select 1
    from public.household_members hm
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

  v_is_admin := public.is_household_admin(v_household_id);

  if v_occurrence.assignee_id <> v_user and not v_is_admin then
    raise exception 'NOT_ALLOWED';
  end if;

  if v_occurrence.status <> 'completed' then
    raise exception 'NOT_COMPLETED';
  end if;

  v_today := public.household_business_date(v_household_id);

  if v_occurrence.occurrence_date <> v_today then
    raise exception 'NOT_TODAY';
  end if;

  update public.occurrences
  set status = 'pending',
      completed_at = null,
      completed_by = null,
      updated_at = now()
  where id = v_occurrence.id
  returning * into v_occurrence;

  return v_occurrence;
end;
$$;

revoke all on function public.complete_occurrence(uuid) from public, anon;
revoke all on function public.uncomplete_occurrence(uuid) from public, anon;

grant execute on function public.complete_occurrence(uuid) to authenticated, service_role;
grant execute on function public.uncomplete_occurrence(uuid) to authenticated, service_role;

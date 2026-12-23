-- 16: QA fixes found during Phase 4 review.
--
-- 1) Align household name limit with the onboarding validation and baseline
--    (trimmed 1-50 chars). The initial migration allowed 80.
-- 2) Do not treat a completed occurrence linked to the rule being edited as a
--    conflict: rule edits only touch pending future occurrences, and completed
--    rows are preserved (the generator skips them via the unique constraint).

alter table public.households
  drop constraint if exists ck_households_name;

alter table public.households
  add constraint ck_households_name
  check (char_length(btrim(name)) between 1 and 50 and name = btrim(name));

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

  if char_length(v_name) < 1 or char_length(v_name) > 50 then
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

create or replace function public.find_conflicting_dates(
  p_household_id uuid,
  p_task_id uuid,
  p_assignee_id uuid,
  p_dates date[],
  p_exclude_assignment_id uuid default null,
  p_exclude_occurrence_id uuid default null
)
returns date[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(d order by d), '{}'::date[])
  from unnest(p_dates) as d
  where exists (
    select 1
    from public.occurrences o
    where o.household_id = p_household_id
      and o.task_id = p_task_id
      and o.assignee_id = p_assignee_id
      and o.occurrence_date = d
      and (p_exclude_occurrence_id is null or o.id <> p_exclude_occurrence_id)
      and not (
        p_exclude_assignment_id is not null
        and o.assignment_id is not null
        and o.assignment_id = p_exclude_assignment_id
        and o.occurrence_date >= public.household_business_date(p_household_id)
      )
  );
$$;

revoke all on function public.find_conflicting_dates(uuid, uuid, uuid, date[], uuid, uuid)
  from public, anon, authenticated;

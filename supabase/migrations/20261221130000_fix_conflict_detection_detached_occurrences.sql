-- Fix conflict detection when an occurrence is detached (assignment_id IS NULL):
-- the previous NOT(...) predicate evaluated to NULL and skipped detached rows.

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
        and o.status = 'pending'
        and o.occurrence_date >= public.household_business_date(p_household_id)
      )
  );
$$;

revoke all on function public.find_conflicting_dates(uuid, uuid, uuid, date[], uuid, uuid)
  from public, anon, authenticated;

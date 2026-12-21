-- 10: compliance/history aggregation RPC

create or replace function public.get_household_compliance(
  p_from date,
  p_to date
)
returns table (
  user_id uuid,
  due_count integer,
  completed_count integer,
  missed_count integer,
  compliance_rate numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
  v_today date;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select hm.household_id into v_household_id
  from public.household_members hm
  where hm.user_id = v_user;

  if not found then
    raise exception 'NOT_IN_HOUSEHOLD';
  end if;

  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'INVALID_DATE_RANGE';
  end if;

  if (p_to - p_from) > 366 then
    raise exception 'DATE_RANGE_TOO_LARGE';
  end if;

  v_today := public.household_business_date(v_household_id);

  return query
  with members as (
    select hm.user_id
    from public.household_members hm
    where hm.household_id = v_household_id
  ),
  stats as (
    select
      m.user_id,
      count(o.id) filter (where o.id is not null)::integer as due_count,
      count(o.id) filter (where o.status = 'completed')::integer as completed_count
    from members m
    left join public.occurrences o
      on o.household_id = v_household_id
      and o.assignee_id = m.user_id
      and o.occurrence_date between p_from and p_to
      and o.occurrence_date <= v_today
    group by m.user_id
  )
  select
    s.user_id,
    s.due_count,
    s.completed_count,
    s.due_count - s.completed_count as missed_count,
    case
      when s.due_count = 0 then 0::numeric
      else s.completed_count::numeric / s.due_count::numeric
    end as compliance_rate
  from stats s
  order by s.user_id;
end;
$$;

revoke all on function public.get_household_compliance(date, date) from public, anon;
grant execute on function public.get_household_compliance(date, date)
  to authenticated, service_role;

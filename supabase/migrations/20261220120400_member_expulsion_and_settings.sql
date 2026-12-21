-- 07: member expulsion and household settings

-- ---------------------------------------------------------------------------
-- Reminder hour setting (admin only, 0-23, minutes fixed at :00)
-- ---------------------------------------------------------------------------

create or replace function public.set_reminder_hour(p_hour smallint)
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household_id uuid;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  v_household_id := public.require_admin_household(v_user);

  if p_hour is null or p_hour < 0 or p_hour > 23 then
    raise exception 'INVALID_REMINDER_HOUR';
  end if;

  update public.households
  set reminder_hour = p_hour
  where id = v_household_id;

  return p_hour;
end;
$$;

revoke all on function public.set_reminder_hour(smallint) from public, anon;
grant execute on function public.set_reminder_hour(smallint) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Expel member
-- ---------------------------------------------------------------------------

create or replace function public.expel_member(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := auth.uid();
  v_household_id uuid;
  v_admin_role text;
  v_today date;
  v_conflicts text[] := '{}';
  v_task_name text;
  v_counterparty uuid;
  v_occurrence public.occurrences;
  v_swap record;
  v_deleted_assignments integer := 0;
  v_deleted_occurrences integer := 0;
  v_reverted_occurrences integer := 0;
  v_expired_swaps integer := 0;
  v_count integer;
begin
  if v_admin is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if p_user_id is null then
    raise exception 'NOT_MEMBER';
  end if;

  select hm.household_id, hm.role
    into v_household_id, v_admin_role
  from public.household_members hm
  where hm.user_id = v_admin;

  if not found then
    raise exception 'NOT_IN_HOUSEHOLD';
  end if;

  if v_admin_role <> 'admin' then
    raise exception 'NOT_ADMIN';
  end if;

  if p_user_id = v_admin then
    raise exception 'CANNOT_EXPEL_SELF';
  end if;

  perform 1 from public.households h where h.id = v_household_id for update;

  if not exists (
    select 1 from public.household_members hm
    where hm.household_id = v_household_id
      and hm.user_id = p_user_id
  ) then
    raise exception 'NOT_MEMBER';
  end if;

  v_today := public.household_business_date(v_household_id);

  -- 1) Validate every swap-derived pending future occurrence before changing data.
  for v_occurrence in
    select o.*
    from public.occurrences o
    where o.household_id = v_household_id
      and o.assignee_id = p_user_id
      and o.status = 'pending'
      and o.occurrence_date >= v_today
      and o.assignment_id is null
      and exists (
        select 1
        from public.swap_requests sr
        where sr.household_id = v_household_id
          and sr.status = 'accepted'
          and (
            sr.requester_occurrence_id = o.id
            or sr.target_occurrence_id = o.id
          )
      )
    order by o.occurrence_date
    for update
  loop
    v_counterparty := null;
    select
      case
        when sr.requester_occurrence_id = v_occurrence.id then sr.requested_by
        else sr.target_user_id
      end
    into v_counterparty
    from public.swap_requests sr
    where sr.household_id = v_household_id
      and sr.status = 'accepted'
      and (
        sr.requester_occurrence_id = v_occurrence.id
        or sr.target_occurrence_id = v_occurrence.id
      )
    order by sr.responded_at desc nulls last, sr.created_at desc, sr.id desc
    limit 1;

    select t.name into v_task_name
    from public.tasks t
    where t.id = v_occurrence.task_id;

    if v_counterparty is null
       or not exists (
         select 1 from public.household_members hm
         where hm.household_id = v_household_id
           and hm.user_id = v_counterparty
       )
       or exists (
         select 1
         from public.occurrences o2
         where o2.household_id = v_household_id
           and o2.task_id = v_occurrence.task_id
           and o2.occurrence_date = v_occurrence.occurrence_date
           and o2.assignee_id = v_counterparty
           and o2.id <> v_occurrence.id
       )
    then
      v_conflicts := array_append(
        v_conflicts,
        coalesce(v_task_name, '?') || ' (' || v_occurrence.occurrence_date::text || ')'
      );
    end if;
  end loop;

  if cardinality(v_conflicts) > 0 then
    raise exception using
      message = 'EXPULSION_CONFLICT',
      detail = array_to_string(v_conflicts, ', ');
  end if;

  -- 2) Expire pending swap requests involving the expelled member.
  for v_swap in
    select sr.id
    from public.swap_requests sr
    where sr.household_id = v_household_id
      and sr.status = 'pending'
      and (sr.requested_by = p_user_id or sr.target_user_id = p_user_id)
    for update
  loop
    update public.swap_requests
    set status = 'expired',
        expired_reason = 'MEMBER_EXPELLED',
        responded_at = now(),
        resolved_by = v_admin
    where id = v_swap.id;

    perform public.notify_swap_event(v_swap.id, 'swap_expired');
    v_expired_swaps := v_expired_swaps + 1;
  end loop;

  -- 3) Remove future pending occurrences linked to the expelled member's rules.
  delete from public.occurrences o
  where o.household_id = v_household_id
    and o.assignee_id = p_user_id
    and o.status = 'pending'
    and o.occurrence_date >= v_today
    and o.assignment_id is not null;

  get diagnostics v_count = row_count;
  v_deleted_occurrences := v_deleted_occurrences + v_count;

  -- 4) Revert future pending occurrences owned through an accepted swap back to
  --    the counterparty of the most recent accepted swap (validation done above).
  for v_occurrence in
    select o.*
    from public.occurrences o
    where o.household_id = v_household_id
      and o.assignee_id = p_user_id
      and o.status = 'pending'
      and o.occurrence_date >= v_today
      and o.assignment_id is null
      and exists (
        select 1
        from public.swap_requests sr
        where sr.household_id = v_household_id
          and sr.status = 'accepted'
          and (
            sr.requester_occurrence_id = o.id
            or sr.target_occurrence_id = o.id
          )
      )
    for update
  loop
    v_counterparty := null;
    select
      case
        when sr.requester_occurrence_id = v_occurrence.id then sr.requested_by
        else sr.target_user_id
      end
    into v_counterparty
    from public.swap_requests sr
    where sr.household_id = v_household_id
      and sr.status = 'accepted'
      and (
        sr.requester_occurrence_id = v_occurrence.id
        or sr.target_occurrence_id = v_occurrence.id
      )
    order by sr.responded_at desc nulls last, sr.created_at desc, sr.id desc
    limit 1;

    update public.occurrences
    set assignee_id = v_counterparty
    where id = v_occurrence.id;

    v_reverted_occurrences := v_reverted_occurrences + 1;
  end loop;

  -- 5) Remove future pending detached occurrences created by an admin override
  --    (no accepted-swap origin).
  delete from public.occurrences o
  where o.household_id = v_household_id
    and o.assignee_id = p_user_id
    and o.status = 'pending'
    and o.occurrence_date >= v_today
    and o.assignment_id is null
    and not exists (
      select 1
      from public.swap_requests sr
      where sr.household_id = v_household_id
        and sr.status = 'accepted'
        and (
          sr.requester_occurrence_id = o.id
          or sr.target_occurrence_id = o.id
        )
    );

  get diagnostics v_count = row_count;
  v_deleted_occurrences := v_deleted_occurrences + v_count;

  -- 6) Delete the expelled member's assignment rules. Completed/past history
  --    occurrences keep existing with assignment_id set to null by the FK.
  delete from public.assignments a
  where a.household_id = v_household_id
    and a.assignee_id = p_user_id;

  get diagnostics v_count = row_count;
  v_deleted_assignments := v_count;

  -- 7) End membership. Push tokens are kept (they are per user/device, not per
  --    household); reminders only query current household members.
  delete from public.household_members hm
  where hm.household_id = v_household_id
    and hm.user_id = p_user_id;

  return jsonb_build_object(
    'deleted_assignments', v_deleted_assignments,
    'deleted_occurrences', v_deleted_occurrences,
    'reverted_occurrences', v_reverted_occurrences,
    'expired_swap_requests', v_expired_swaps
  );
end;
$$;

revoke all on function public.expel_member(uuid) from public, anon;
grant execute on function public.expel_member(uuid) to authenticated, service_role;

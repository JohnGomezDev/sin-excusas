begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin') as u_admin \gset
select tests.create_user('Member One') as u_m1 \gset
select tests.create_user('Member Two') as u_m2 \gset
select tests.create_user('Outsider') as u_out \gset
select tests.create_user('Other Admin') as u_other_admin \gset

select tests.act_as(:'u_admin');
select id as hh from public.create_household('Hogar Compliance') \gset
select invite_code as code from public.households where id = :'hh' \gset
select tests.act_as(:'u_m1');
select public.join_household(:'code');
select tests.act_as(:'u_m2');
select public.join_household(:'code');

select tests.act_as(:'u_other_admin');
select id as hh2 from public.create_household('Hogar Otro') \gset

select tests.business_date(:'hh') as today \gset

select tests.act_as(:'u_admin');
select id as task_limpieza from public.create_task('Limpieza') \gset

-- Fixture: 3 due occurrences for m1 (2 completed, 1 pending today) + 1 future.
insert into public.occurrences (
  household_id, task_id, assignee_id, occurrence_date, status, completed_at, completed_by
)
values
  (:'hh', :'task_limpieza', :'u_m1', :'today'::date - 2, 'completed', now(), :'u_m1'),
  (:'hh', :'task_limpieza', :'u_m1', :'today'::date - 1, 'completed', now(), :'u_m1'),
  (:'hh', :'task_limpieza', :'u_m1', :'today', 'pending', null, null),
  (:'hh', :'task_limpieza', :'u_m1', :'today'::date + 1, 'pending', null, null);

-- Other household fixture that must never leak into the first household.
do $$
declare
  v_hh2 uuid;
  v_user uuid;
  v_task uuid;
begin
  select h.id into v_hh2 from public.households h where h.name = 'Hogar Otro';
  select hm.user_id into v_user from public.household_members hm where hm.household_id = v_hh2;
  if not exists (select 1 from public.tasks t where t.household_id = v_hh2) then
    insert into public.tasks (household_id, name) values (v_hh2, 'Tarea Otro') returning id into v_task;
  else
    select t.id into v_task from public.tasks t where t.household_id = v_hh2 limit 1;
  end if;
  insert into public.occurrences (
    household_id, task_id, assignee_id, occurrence_date, status, completed_at, completed_by
  )
  values (v_hh2, v_task, v_user, (now() at time zone 'America/Bogota')::date, 'completed', now(), v_user)
  on conflict do nothing;
end;
$$;

select tests.act_as(:'u_admin');

select due_count as m1_due,
       completed_count as m1_completed,
       missed_count as m1_missed,
       compliance_rate as m1_rate
from public.get_household_compliance(:'today'::date - 7, :'today')
where user_id = :'u_m1'
\gset

select is(:'m1_due'::int, 3, 'compliance due count includes past/today occurrences only');
select is(:'m1_completed'::int, 2, 'compliance completed count matches fixture');
select is(:'m1_missed'::int, 1, 'compliance missed count derives from due minus completed');
select is(round(:'m1_rate'::numeric, 4), 0.6667::numeric, 'compliance rate is completed/due');

select due_count as m2_due,
       completed_count as m2_completed,
       missed_count as m2_missed,
       compliance_rate as m2_rate
from public.get_household_compliance(:'today'::date - 7, :'today')
where user_id = :'u_m2'
\gset

select is(:'m2_due'::int, 0, 'members with zero due occurrences are included');
select is(:'m2_completed'::int, 0, 'zero due member completed count is zero');
select is(:'m2_missed'::int, 0, 'zero due member missed count is zero');
select is(:'m2_rate'::numeric, 0::numeric, 'compliance rate is zero when due is zero');

select is(
  (select count(*)::int from public.get_household_compliance(:'today'::date - 7, :'today')),
  3,
  'compliance includes all current members and no foreign household members'
);
select is(
  (select count(*)::int
   from public.get_household_compliance(:'today'::date - 7, :'today')
   where user_id = :'u_other_admin'),
  0,
  'compliance never includes another household data'
);

select tests.act_as(:'u_m2');
select is(
  (select due_count from public.get_household_compliance(:'today'::date - 7, :'today') where user_id = :'u_m2'),
  0,
  'any member can read compliance metrics'
);

select is(
  (tests.error_details(format('select * from public.get_household_compliance(%L, %L)', :'today', :'today'::date - 1)) ->> 'message'),
  'INVALID_DATE_RANGE',
  'compliance rejects inverted date range'
);
select is(
  (tests.error_details(format('select * from public.get_household_compliance(%L, %L)', :'today'::date - 400, :'today')) ->> 'message'),
  'DATE_RANGE_TOO_LARGE',
  'compliance rejects ranges longer than 366 days'
);

select tests.act_as(:'u_out');
select is(
  (tests.error_details(format('select * from public.get_household_compliance(%L, %L)', :'today'::date - 7, :'today')) ->> 'message'),
  'NOT_IN_HOUSEHOLD',
  'non-members cannot call compliance RPC'
);

select * from finish();
rollback;

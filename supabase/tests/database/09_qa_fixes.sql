begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin QA') as u_admin \gset
select tests.create_user('Member QA') as u_member \gset
select tests.create_user('Other QA') as u_other \gset

select tests.act_as(:'u_other');
select is(
  (tests.error_details(format(
    'select public.create_household(%L)',
    repeat('x', 51)
  )) ->> 'message'),
  'INVALID_HOUSEHOLD_NAME',
  'household name longer than 50 characters is rejected'
);

select tests.act_as(:'u_admin');
select id as hh from public.create_household('Hogar QA') \gset
select invite_code as code from public.households where id = :'hh' \gset
select tests.act_as(:'u_member');
select public.join_household(:'code');

select tests.business_date(:'hh') as today \gset
select extract(isodow from :'today'::date)::int as wd_today \gset

select tests.act_as(:'u_admin');
select id as task_qa from public.create_task('Aseo QA') \gset
select id as asg_today
from public.create_recurring_assignment(
  :'task_qa',
  :'u_member',
  :'wd_today'::smallint,
  :'today'
)
\gset
select id as occ_today
from public.occurrences
where assignment_id = :'asg_today' and occurrence_date = :'today'
\gset

select tests.act_as(:'u_member');
select public.complete_occurrence(:'occ_today');

select tests.act_as(:'u_admin');
select lives_ok(
  format(
    'select public.update_assignment(%L, p_assignee_id => %L)',
    :'asg_today',
    :'u_member'
  ),
  'editing recurring rule preserves completed occurrence today without false conflict'
);
select is(
  (select status from public.occurrences where id = :'occ_today'),
  'completed',
  'completed occurrence remains completed after rule edit'
);

select * from finish();
rollback;

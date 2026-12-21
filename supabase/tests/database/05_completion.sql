begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin') as u_admin \gset
select tests.create_user('Member') as u_member \gset
select tests.create_user('Other') as u_other \gset
select tests.create_user('Outsider') as u_outsider \gset

select tests.act_as(:'u_admin');
select id as hh from public.create_household('Hogar Completar') \gset
select invite_code as code from public.households where id = :'hh' \gset
select tests.act_as(:'u_member');
select public.join_household(:'code');
select tests.act_as(:'u_other');
select public.join_household(:'code');

select tests.business_date(:'hh') as today \gset

select tests.act_as(:'u_admin');
select id as task_main from public.create_task('Principal') \gset
select id as task_other from public.create_task('Otra') \gset
select id as task_past_done from public.create_task('Ayer hecha') \gset

select id as asg_today_member
from public.create_one_off_assignment(:'task_main', :'u_member', :'today')
\gset
select id as occ_today_member
from public.occurrences where assignment_id = :'asg_today_member'
\gset

select id as asg_today_other
from public.create_one_off_assignment(:'task_other', :'u_other', :'today')
\gset
select id as occ_today_other
from public.occurrences where assignment_id = :'asg_today_other'
\gset

-- Direct fixtures for past/future dates.
insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date)
values (:'hh', :'task_main', :'u_member', :'today'::date - 1)
returning id as occ_past_member
\gset

insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date)
values (:'hh', :'task_main', :'u_member', :'today'::date + 1)
returning id as occ_future_member
\gset

insert into public.occurrences (
  household_id, task_id, assignee_id, occurrence_date, status, completed_at, completed_by
)
values (:'hh', :'task_past_done', :'u_member', :'today'::date - 1, 'completed', now(), :'u_member')
returning id as occ_past_completed
\gset

-- Derived overdue state ------------------------------------------------------

select is(public.occurrence_state('pending', :'today'::date - 1, :'today'), 'overdue', 'pending past occurrence is overdue');
select is(public.occurrence_state('pending', :'today', :'today'), 'pending', 'pending today occurrence is not overdue');
select is(public.occurrence_state('completed', :'today'::date - 1, :'today'), 'completed', 'completed past occurrence stays completed');
select is(
  (select count(*)::int from public.occurrences where status = 'pending' and occurrence_date < :'today'),
  1,
  'overdue is derived, not stored (only pending past fixture exists)'
);

-- Completion rules -----------------------------------------------------------

select tests.act_as(:'u_member');
select public.complete_occurrence(:'occ_today_member');
select is((select status from public.occurrences where id = :'occ_today_member'), 'completed', 'assignee completes own occurrence today');
select is((select completed_by from public.occurrences where id = :'occ_today_member'), :'u_member', 'completed_by records assignee');
select ok((select completed_at is not null from public.occurrences where id = :'occ_today_member'), 'completed_at is set');

select completed_at as first_completed_at
from public.occurrences where id = :'occ_today_member'
\gset

select public.complete_occurrence(:'occ_today_member');
select is(
  (select status from public.occurrences where id = :'occ_today_member'),
  'completed',
  'completing an already completed occurrence is idempotent'
);
select is(
  (select completed_at from public.occurrences where id = :'occ_today_member'),
  :'first_completed_at'::timestamptz,
  'idempotent completion does not overwrite completed_at'
);

select is(
  (tests.error_details(format('select public.complete_occurrence(%L)', :'occ_past_member')) ->> 'message'),
  'NOT_TODAY',
  'cannot complete on a previous day'
);
select is(
  (tests.error_details(format('select public.complete_occurrence(%L)', :'occ_future_member')) ->> 'message'),
  'NOT_TODAY',
  'cannot complete on a future day'
);

select tests.act_as(:'u_other');
select is(
  (tests.error_details(format('select public.complete_occurrence(%L)', :'occ_today_member')) ->> 'message'),
  'NOT_ASSIGNEE',
  'another member cannot complete someone else occurrence'
);
select is(
  (tests.error_details(format('select public.uncomplete_occurrence(%L)', :'occ_today_member')) ->> 'message'),
  'NOT_ALLOWED',
  'another member cannot uncomplete someone else occurrence'
);
select is(
  (tests.error_details(format('select public.uncomplete_occurrence(%L)', :'occ_today_other')) ->> 'message'),
  'NOT_COMPLETED',
  'cannot uncomplete a pending occurrence'
);

select tests.act_as(:'u_admin');
select is(
  (tests.error_details(format('select public.complete_occurrence(%L)', :'occ_today_other')) ->> 'message'),
  'NOT_ASSIGNEE',
  'admin cannot complete an occurrence on behalf of another member'
);

select tests.act_as(:'u_outsider');
select is(
  (tests.error_details(format('select public.complete_occurrence(%L)', :'occ_today_other')) ->> 'message'),
  'OCCURRENCE_NOT_FOUND',
  'non-member cannot complete occurrences of another household'
);

-- Un-completion rules --------------------------------------------------------

select tests.act_as(:'u_member');
select public.uncomplete_occurrence(:'occ_today_member');
select is((select status from public.occurrences where id = :'occ_today_member'), 'pending', 'assignee uncompletes own occurrence');
select is((select completed_at from public.occurrences where id = :'occ_today_member'), null, 'uncomplete clears completed_at');
select is((select completed_by from public.occurrences where id = :'occ_today_member'), null, 'uncomplete clears completed_by');

select public.complete_occurrence(:'occ_today_member');

select tests.act_as(:'u_admin');
select public.uncomplete_occurrence(:'occ_today_member');
select is((select status from public.occurrences where id = :'occ_today_member'), 'pending', 'admin can uncomplete another member occurrence on the same day');
select is((select completed_at from public.occurrences where id = :'occ_today_member'), null, 'admin uncomplete clears completed_at');

select is(
  (tests.error_details(format('select public.uncomplete_occurrence(%L)', :'occ_past_completed')) ->> 'message'),
  'NOT_TODAY',
  'admin cannot uncomplete an occurrence after its day'
);

select tests.act_as(:'u_member');
select is(
  (tests.error_details(format('select public.uncomplete_occurrence(%L)', :'occ_past_completed')) ->> 'message'),
  'NOT_TODAY',
  'assignee cannot uncomplete an occurrence after its day'
);

-- Household timezone determines the business day -----------------------------

select extract(hour from (now() at time zone 'America/Bogota'))::int as bogota_hour \gset
select case
  when :'bogota_hour'::int < 5 then 'Etc/GMT+12'
  else 'Pacific/Kiritimati'
end as shifted_tz
\gset

update public.households set timezone = :'shifted_tz' where id = :'hh';
select tests.business_date(:'hh') as shifted_today \gset
select ok(:'shifted_today' <> :'today', 'shifted timezone local date differs from Bogota date');

select tests.act_as(:'u_admin');
select id as task_shift from public.create_task('Zona Horaria') \gset
select id as asg_shift
from public.create_one_off_assignment(:'task_shift', :'u_member', :'shifted_today')
\gset
select id as occ_shift from public.occurrences where assignment_id = :'asg_shift' \gset

-- This occurrence is on the original Bogota date, which is not the household
-- business date while the shifted timezone is active.
insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date)
values (:'hh', :'task_shift', :'u_member', :'today')
returning id as occ_bogota_date
\gset

select tests.act_as(:'u_member');
select public.complete_occurrence(:'occ_shift');
select is((select status from public.occurrences where id = :'occ_shift'), 'completed', 'completion uses household timezone business date');

select is(
  (tests.error_details(format('select public.complete_occurrence(%L)', :'occ_bogota_date')) ->> 'message'),
  'NOT_TODAY',
  'completion checks household timezone, not the Bogota date'
);

update public.households set timezone = 'America/Bogota' where id = :'hh';

select * from finish();
rollback;

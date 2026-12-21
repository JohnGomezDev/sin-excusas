begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin Uno') as u_admin \gset
select tests.create_user('Member Uno') as u_member \gset
select tests.create_user('Outsider') as u_outsider \gset

select tests.act_as(:'u_admin');
select id as hh1 from public.create_household('Hogar Uno') \gset
select invite_code as code1 from public.households where id = :'hh1' \gset

select tests.act_as(:'u_member');
select public.join_household(:'code1');
select is(
  (select role from public.household_members where user_id = :'u_member'),
  'member',
  'joined user receives role member'
);

select throws_ok(
  format(
    'insert into public.household_members (household_id, user_id, role) values (%L, %L, %L)',
    :'hh1', :'u_member', 'member'
  ),
  '23505',
  null,
  'one household per user is enforced'
);

select throws_ok(
  format(
    'insert into public.household_members (household_id, user_id, role) values (%L, %L, %L)',
    :'hh1', :'u_outsider', 'admin'
  ),
  '23505',
  null,
  'at most one admin per household'
);

select throws_ok(
  format(
    'insert into public.household_members (household_id, user_id, role) values (%L, %L, %L)',
    :'hh1', :'u_outsider', 'owner'
  ),
  '23514',
  null,
  'invalid member role is rejected'
);

select tests.act_as(:'u_outsider');
select id as hh2 from public.create_household('Hogar Dos') \gset

select throws_ok(
  format('update public.households set invite_code = %L where id = %L', :'code1', :'hh2'),
  '23505',
  null,
  'invite codes are unique'
);

select throws_ok(
  format('update public.households set reminder_hour = 24 where id = %L', :'hh1'),
  '23514',
  null,
  'reminder_hour must be between 0 and 23'
);

-- Task constraints -----------------------------------------------------------

select tests.act_as(:'u_admin');
select id as task1 from public.create_task('Aseo') \gset

select throws_ok(
  format('insert into public.tasks (household_id, name) values (%L, %L)', :'hh1', 'aseo'),
  '23505',
  null,
  'task names are unique per household case-insensitively'
);

select throws_ok(
  format('insert into public.tasks (household_id, name) values (%L, %L)', :'hh1', '   '),
  '23514',
  null,
  'blank task name is rejected'
);

select throws_ok(
  format('insert into public.tasks (household_id, name) values (%L, %L)', :'hh1', repeat('a', 51)),
  '23514',
  null,
  'task name longer than 50 characters is rejected'
);

-- Assignment kind checks -----------------------------------------------------

select throws_ok(
  format(
    'insert into public.assignments (household_id, task_id, assignee_id, kind, weekday) values (%L, %L, %L, %L, 1)',
    :'hh1', :'task1', :'u_member', 'one_off'
  ),
  '23514',
  null,
  'one-off assignment with weekday is rejected'
);

select throws_ok(
  format(
    'insert into public.assignments (household_id, task_id, assignee_id, kind, occurrence_date) values (%L, %L, %L, %L, current_date)',
    :'hh1', :'task1', :'u_member', 'recurring'
  ),
  '23514',
  null,
  'recurring assignment with occurrence_date is rejected'
);

-- Occurrence uniqueness ------------------------------------------------------

select tests.business_date(:'hh1') as today \gset

select tests.act_as(:'u_admin');
select id as asg_member from public.create_one_off_assignment(:'task1', :'u_member', :'today') \gset

select id as occ_member
from public.occurrences
where household_id = :'hh1'
  and task_id = :'task1'
  and assignee_id = :'u_member'
  and occurrence_date = :'today'
\gset

select throws_ok(
  format(
    'insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date) values (%L, %L, %L, %L)',
    :'hh1', :'task1', :'u_member', :'today'
  ),
  '23505',
  null,
  'same task/person/day is rejected by the unique constraint'
);

select lives_ok(
  format(
    'insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date) values (%L, %L, %L, %L)',
    :'hh1', :'task1', :'u_admin', :'today'
  ),
  'same task and date for another member is allowed'
);

insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date)
values (:'hh1', :'task1', :'u_admin', (:'today'::date + 1))
returning id as occ_admin_next
\gset

select throws_ok(
  format(
    'insert into public.swap_requests (household_id, task_id, requested_by, target_user_id, requester_date, target_date, status) values (%L, %L, %L, %L, %L, %L, %L)',
    :'hh1', :'task1', :'u_admin', :'u_member', :'today'::date + 1, :'today', 'invalid_status'
  ),
  '23514',
  null,
  'invalid swap status is rejected'
);

insert into public.swap_requests (
  household_id, task_id, requested_by, target_user_id,
  requester_occurrence_id, target_occurrence_id,
  requester_date, target_date, status
)
values (
  :'hh1', :'task1', :'u_member', :'u_admin',
  :'occ_member', :'occ_admin_next',
  :'today', :'today'::date + 1, 'pending'
);

select throws_ok(
  format(
    'insert into public.swap_requests (household_id, task_id, requested_by, target_user_id, requester_occurrence_id, target_occurrence_id, requester_date, target_date, status) values (%L, %L, %L, %L, %L, %L, %L, %L, %L)',
    :'hh1', :'task1', :'u_admin', :'u_member',
    :'occ_admin_next', :'occ_member',
    :'today'::date + 1, :'today', 'pending'
  ),
  'P0001',
  'SWAP_IN_PROGRESS',
  'an occurrence cannot participate in two pending swap requests'
);

-- Push tables ----------------------------------------------------------------

insert into public.notification_log (household_id, user_id, type, business_date)
values (:'hh1', :'u_admin', 'daily_reminder', :'today');

select throws_ok(
  format(
    'insert into public.notification_log (household_id, user_id, type, business_date) values (%L, %L, %L, %L)',
    :'hh1', :'u_admin', 'daily_reminder', :'today'
  ),
  '23505',
  null,
  'notification_log is unique per user/type/business date'
);

insert into public.push_tokens (user_id, expo_token) values (:'u_admin', 'ExponentPushToken[test-shared]');

select throws_ok(
  format(
    'insert into public.push_tokens (user_id, expo_token) values (%L, %L)',
    :'u_member', 'ExponentPushToken[test-shared]'
  ),
  '23505',
  null,
  'expo_token is unique across users'
);

select * from finish();
rollback;

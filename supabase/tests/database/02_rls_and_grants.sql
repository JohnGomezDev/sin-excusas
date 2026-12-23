begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin A1') as a1 \gset
select tests.create_user('Member M1') as m1 \gset
select tests.create_user('Member M2') as m2 \gset
select tests.create_user('Member M3') as m3 \gset
select tests.create_user('Admin B1') as b1 \gset
select tests.create_user('Member N1') as n1 \gset

select tests.act_as(:'a1');
select id as hh1 from public.create_household('Hogar A') \gset
select invite_code as code1 from public.households where id = :'hh1' \gset

select tests.act_as(:'m1');
select public.join_household(:'code1');
select tests.act_as(:'m2');
select public.join_household(:'code1');
select tests.act_as(:'m3');
select public.join_household(:'code1');

select tests.act_as(:'b1');
select id as hh2 from public.create_household('Hogar B') \gset
select invite_code as code2 from public.households where id = :'hh2' \gset
select tests.act_as(:'n1');
select public.join_household(:'code2');

select tests.business_date(:'hh1') as today \gset

select tests.act_as(:'a1');
select id as task1 from public.create_task('Tarea A') \gset
select id as asg_a1 from public.create_one_off_assignment(:'task1', :'m1', :'today') \gset
select id as asg_a2 from public.create_one_off_assignment(:'task1', :'m2', (:'today'::date + 1)) \gset
select id as occ_m1 from public.occurrences where assignment_id = :'asg_a1' \gset
select id as occ_m2 from public.occurrences where assignment_id = :'asg_a2' \gset

select tests.act_as(:'m1');
select public.propose_swap(:'occ_m1', :'occ_m2') as swap_id \gset

select tests.act_as(:'b1');
select id as task2 from public.create_task('Tarea B') \gset
select id as asg_b1 from public.create_one_off_assignment(:'task2', :'n1', :'today') \gset
select id as occ_n1 from public.occurrences where assignment_id = :'asg_b1' \gset

insert into public.push_tokens (user_id, expo_token)
values
  (:'a1', 'ExponentPushToken[rls-a1]'),
  (:'m1', 'ExponentPushToken[rls-m1]');

insert into public.notification_log (household_id, user_id, type, business_date)
values (:'hh1', :'a1', 'daily_reminder', :'today');

-- anon has no access ---------------------------------------------------------

set local role anon;
select throws_ok(
  'select count(*) from public.households',
  '42501',
  null,
  'anon cannot read households'
);
select throws_ok(
  $$select public.create_household('Anon Home')$$,
  '42501',
  null,
  'anon cannot execute create_household'
);
select throws_ok(
  'select public.get_household_compliance(current_date, current_date)',
  '42501',
  null,
  'anon cannot execute compliance RPC'
);
reset role;

-- Household isolation --------------------------------------------------------

select tests.act_as(:'a1');
set local role authenticated;

select is((select count(*)::int from public.households), 1, 'member sees only own household');
select is((select count(*)::int from public.household_members), 4, 'member sees own household members');
select is((select count(*)::int from public.profiles), 4, 'member sees own household profiles only');
select is((select count(*)::int from public.tasks), 1, 'member sees own household tasks only');
select is((select count(*)::int from public.occurrences where household_id = :'hh2'), 0, 'member cannot see foreign occurrences');
select is((select count(*)::int from public.assignments where household_id = :'hh2'), 0, 'member cannot see foreign assignments');

select throws_ok(
  'select invite_code from public.households',
  '42501',
  null,
  'invite_code is excluded from direct table selects'
);

select throws_ok(
  format(
    'insert into public.tasks (household_id, name) values (%L, %L)',
    :'hh1', 'Direct'
  ),
  '42501',
  null,
  'authenticated cannot insert tasks directly'
);

select throws_ok(
  format(
    'update public.occurrences set status = %L where id = %L',
    'completed', :'occ_m1'
  ),
  '42501',
  null,
  'authenticated cannot update occurrences directly'
);

select throws_ok(
  format(
    'insert into public.household_members (household_id, user_id, role) values (%L, %L, %L)',
    :'hh1', :'a1', 'member'
  ),
  '42501',
  null,
  'authenticated cannot write household_members directly'
);

select throws_ok(
  format(
    'insert into public.swap_requests (household_id, task_id, requested_by, target_user_id, requester_date, target_date) values (%L, %L, %L, %L, %L, %L)',
    :'hh1', :'task1', :'m1', :'m2', :'today', :'today'::date + 1
  ),
  '42501',
  null,
  'authenticated cannot insert swap requests directly'
);

select throws_ok(
  format(
    'insert into public.push_tokens (user_id, expo_token) values (%L, %L)',
    :'a1', 'ExponentPushToken[direct]'
  ),
  '42501',
  null,
  'authenticated cannot insert push tokens directly'
);

select throws_ok(
  'select count(*) from public.notification_log',
  '42501',
  null,
  'authenticated cannot read notification_log'
);

select is(
  (select count(*)::int from public.push_tokens),
  1,
  'push token select returns only caller tokens'
);

-- Admin (not party) cannot read swap details.
select is((select count(*)::int from public.swap_requests), 0, 'admin not party cannot read swap request');

reset role;

-- Other member also cannot read swap details.
select tests.act_as(:'m3');
set local role authenticated;
select is((select count(*)::int from public.swap_requests), 0, 'other member cannot read swap request');
reset role;

-- Requester and target can read their request.
select tests.act_as(:'m1');
set local role authenticated;
select is((select count(*)::int from public.swap_requests), 1, 'requester reads swap request');
select throws_ok(
  format('select public.rename_task(%L, %L)', :'task1', 'Hack'),
  'P0001',
  'NOT_ADMIN',
  'member cannot execute admin RPC'
);
select throws_ok(
  format('select public.complete_occurrence(%L)', :'occ_n1'),
  'P0001',
  'OCCURRENCE_NOT_FOUND',
  'member cannot complete foreign household occurrence'
);
select throws_ok(
  format('select public.propose_swap(%L, %L)', :'occ_m1', :'occ_n1'),
  'P0001',
  'OCCURRENCE_NOT_FOUND',
  'member cannot propose swap with foreign occurrence'
);
reset role;

select tests.act_as(:'m2');
set local role authenticated;
select is((select count(*)::int from public.swap_requests), 1, 'target reads swap request');
reset role;

-- Other household cannot target foreign ids.
select tests.act_as(:'b1');
set local role authenticated;
select throws_ok(
  format('select public.rename_task(%L, %L)', :'task1', 'Hack'),
  'P0001',
  'TASK_NOT_FOUND',
  'admin of another household cannot rename foreign task'
);
reset role;

select * from finish();
rollback;

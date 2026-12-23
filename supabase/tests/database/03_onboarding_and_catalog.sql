begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin') as u_admin \gset
select tests.create_user('Member') as u_member \gset
select tests.create_user('Other') as u_other \gset
select tests.create_user('Late') as u_late \gset

-- Onboarding ----------------------------------------------------------------

select tests.act_as(:'u_admin');
select id as hh from public.create_household('  Hogar Test  ') \gset
select is((select name from public.households where id = :'hh'), 'Hogar Test', 'household name is trimmed');
select is((select role from public.household_members where user_id = :'u_admin'), 'admin', 'creator is admin');
select invite_code as code1 from public.households where id = :'hh' \gset
select ok(char_length(:'code1') = 8, 'invite code has 8 characters');
select ok(:'code1' ~ '^[A-HJ-NP-Z2-9]{8}$', 'invite code uses unambiguous alphabet');

select is(
  (select role from public.get_my_household()),
  'admin',
  'get_my_household returns role admin'
);
select is(
  (select invite_code from public.get_my_household()),
  :'code1',
  'get_my_household exposes invite code to admin'
);

select is(
  (tests.error_details($$select public.create_household('Otro')$$) ->> 'message'),
  'ALREADY_IN_HOUSEHOLD',
  'user cannot create a second household'
);

select tests.act_as(:'u_member');
select is(
  (tests.error_details($$select public.join_household('BADCODE1')$$) ->> 'message'),
  'INVALID_INVITE_CODE',
  'invalid invite code is rejected'
);

-- Normalization: lowercase + surrounding whitespace.
select public.join_household('  ' || lower(:'code1') || '  ');
select is(
  (select role from public.household_members where user_id = :'u_member'),
  'member',
  'valid invite code joins as member after normalization'
);
select is(
  (select role from public.get_my_household()),
  'member',
  'get_my_household returns role member'
);
select is(
  (select invite_code from public.get_my_household()),
  null,
  'get_my_household hides invite code from members'
);
select is(
  (tests.error_details(format('select public.join_household(%L)', :'code1')) ->> 'message'),
  'ALREADY_IN_HOUSEHOLD',
  'user already in a household cannot join another'
);
select is(
  (tests.error_details($$select public.regenerate_invite_code()$$) ->> 'message'),
  'NOT_ADMIN',
  'member cannot regenerate invite code'
);

select tests.act_as(:'u_admin');
select public.regenerate_invite_code() as code2 \gset
select isnt(:'code2'::text, :'code1'::text, 'regenerating invite code produces a new code');

select tests.act_as(:'u_other');
select is(
  (tests.error_details(format('select public.join_household(%L)', :'code1')) ->> 'message'),
  'INVALID_INVITE_CODE',
  'old invite code stops working immediately after regeneration'
);
select public.join_household(:'code2');
select is(
  (select role from public.household_members where user_id = :'u_other'),
  'member',
  'new invite code works'
);

-- Task catalog ---------------------------------------------------------------

select tests.act_as(:'u_admin');
select id as task_aseo from public.create_task('  Aseo  ') \gset
select is((select name from public.tasks where id = :'task_aseo'), 'Aseo', 'task name is trimmed');

select tests.clear_claims();
select is(
  (tests.error_details($$select public.create_task('Otro')$$) ->> 'message'),
  'NOT_AUTHENTICATED',
  'RPC without claims fails as not authenticated'
);

select tests.act_as(:'u_member');
select is(
  (tests.error_details($$select public.create_task('No permitido')$$) ->> 'message'),
  'NOT_ADMIN',
  'member cannot create tasks'
);

select tests.act_as(:'u_admin');
select is(
  (tests.error_details($$select public.create_task('   aseo   ')$$) ->> 'message'),
  'TASK_NAME_EXISTS',
  'task name is unique case-insensitively'
);
select is(
  (tests.error_details($$select public.create_task('   ')$$) ->> 'message'),
  'INVALID_TASK_NAME',
  'blank task name is rejected'
);
select is(
  (tests.error_details(format('select public.create_task(%L)', repeat('a', 51))) ->> 'message'),
  'INVALID_TASK_NAME',
  'task name over 50 characters is rejected'
);

select id as task_cocina from public.create_task('Cocina') \gset

select id as renamed
from public.rename_task(:'task_aseo', 'Aseo Casa')
\gset
-- rename_task returns the tasks row, whose id is the same; use the returned name.
select is((select name from public.tasks where id = :'task_aseo'), 'Aseo Casa', 'task is renamed');
select is(
  (tests.error_details(format('select public.rename_task(%L, %L)', :'task_cocina', 'aseo casa')) ->> 'message'),
  'TASK_NAME_EXISTS',
  'rename cannot collide case-insensitively'
);
select is(
  (tests.error_details(format('select public.rename_task(%L, %L)', extensions.gen_random_uuid(), 'Nada')) ->> 'message'),
  'TASK_NOT_FOUND',
  'renaming missing task fails'
);

select tests.act_as(:'u_member');
select is(
  (tests.error_details(format('select public.rename_task(%L, %L)', :'task_cocina', 'Hack')) ->> 'message'),
  'NOT_ADMIN',
  'member cannot rename tasks'
);

select tests.act_as(:'u_admin');
select id as task_temp from public.create_task('Temporal') \gset
select public.delete_task(:'task_temp');
select ok((select is_archived from public.tasks where id = :'task_temp'), 'deleted task is archived');
select is(
  (tests.error_details(format('select public.delete_task(%L)', :'task_temp')) ->> 'message'),
  'TASK_ALREADY_ARCHIVED',
  'deleting an already archived task is rejected'
);
select is(
  (tests.error_details(format('select public.rename_task(%L, %L)', :'task_temp', 'Temporal 2')) ->> 'message'),
  'TASK_ARCHIVED',
  'renaming an archived task is rejected'
);
select is(
  (tests.error_details($$select public.create_task('Temporal')$$) ->> 'message'),
  'TASK_NAME_EXISTS',
  'archived task name stays reserved'
);

select * from finish();
rollback;

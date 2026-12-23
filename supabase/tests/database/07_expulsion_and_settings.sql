begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin') as u_admin \gset
select tests.create_user('Member 1') as u_m1 \gset
select tests.create_user('Member 2') as u_m2 \gset
select tests.create_user('Member 3') as u_m3 \gset
select tests.create_user('Member 4') as u_m4 \gset
select tests.create_user('Outsider') as u_out \gset

select tests.act_as(:'u_admin');
select id as hh from public.create_household('Hogar Expulsion') \gset
select invite_code as code from public.households where id = :'hh' \gset
select tests.act_as(:'u_m1');
select public.join_household(:'code');
select tests.act_as(:'u_m2');
select public.join_household(:'code');
select tests.act_as(:'u_m3');
select public.join_household(:'code');
select tests.act_as(:'u_m4');
select public.join_household(:'code');

select tests.act_as(:'u_out');
select id as hh_out from public.create_household('Hogar Externo') \gset

select tests.business_date(:'hh') as today \gset
select extract(isodow from :'today'::date)::int as wd_today \gset

-- Reminder hour settings -----------------------------------------------------

select tests.act_as(:'u_admin');
select is((select reminder_hour from public.households where id = :'hh'), 12::smallint, 'new household defaults reminder hour to 12');

select tests.act_as(:'u_m1');
select is(
  (tests.error_details($$select public.set_reminder_hour(5::smallint)$$) ->> 'message'),
  'NOT_ADMIN',
  'member cannot change reminder hour'
);

select tests.act_as(:'u_admin');
select is(
  (tests.error_details($$select public.set_reminder_hour((-1)::smallint)$$) ->> 'message'),
  'INVALID_REMINDER_HOUR',
  'negative reminder hour is rejected'
);
select is(
  (tests.error_details($$select public.set_reminder_hour(24::smallint)$$) ->> 'message'),
  'INVALID_REMINDER_HOUR',
  'reminder hour 24 is rejected'
);
select is(
  (tests.error_details($$select public.set_reminder_hour(null::smallint)$$) ->> 'message'),
  'INVALID_REMINDER_HOUR',
  'null reminder hour is rejected'
);
select is(public.set_reminder_hour(0::smallint), 0::smallint, 'reminder hour 0 is accepted');
select is(public.set_reminder_hour(23::smallint), 23::smallint, 'reminder hour 23 is accepted');
select is((select reminder_hour from public.households where id = :'hh'), 23::smallint, 'reminder hour is persisted');
select public.set_reminder_hour(12::smallint);

-- Expel member 1: rule-derived tasks removed, history preserved --------------

select tests.act_as(:'u_admin');
select id as task_aseo from public.create_task('Aseo') \gset
select id as task_cocina from public.create_task('Cocina') \gset
select id as asg_aseo_m1 from public.create_recurring_assignment(:'task_aseo', :'u_m1', :'wd_today'::smallint, :'today') \gset
select id as asg_cocina_m1 from public.create_one_off_assignment(:'task_cocina', :'u_m1', :'today'::date + 2) \gset

select id as occ_aseo_m1_today
from public.occurrences
where assignment_id = :'asg_aseo_m1' and occurrence_date = :'today'
\gset

select tests.act_as(:'u_m1');
select public.complete_occurrence(:'occ_aseo_m1_today');

select tests.act_as(:'u_admin');
insert into public.push_tokens (user_id, expo_token)
values (:'u_m1', 'ExponentPushToken[m1-expel]');

select count(*) as m1_future_pending_before
from public.occurrences
where assignee_id = :'u_m1' and status = 'pending' and occurrence_date >= :'today'
\gset

select public.expel_member(:'u_m1') as expel1 \gset
select is((:'expel1'::jsonb ->> 'deleted_assignments')::int, 2, 'expulsion removes member assignment rules');
select is((:'expel1'::jsonb ->> 'deleted_occurrences')::int, :'m1_future_pending_before'::int, 'expulsion reports removed future pending occurrences');
select is((:'expel1'::jsonb ->> 'reverted_occurrences')::int, 0, 'no swap reversions for plain rules');
select is((:'expel1'::jsonb ->> 'expired_swap_requests')::int, 0, 'no expired swaps when none pending');

select ok(not exists (select 1 from public.household_members where household_id = :'hh' and user_id = :'u_m1'), 'expelled membership is gone');
select is((select count(*)::int from public.assignments where assignee_id = :'u_m1'), 0, 'expelled member rules are gone');
select is(
  (select count(*)::int from public.occurrences
   where assignee_id = :'u_m1' and status = 'pending' and occurrence_date >= :'today'),
  0,
  'expelled member pending future occurrences are removed'
);
select is((select status from public.occurrences where id = :'occ_aseo_m1_today'), 'completed', 'completed history is preserved');
select ok((select is_active from public.push_tokens where user_id = :'u_m1'), 'push token is kept active (not per household)');

-- Expelled user loses access and can create a new household.
select tests.act_as(:'u_m1');
set local role authenticated;
select is((select count(*)::int from public.households), 0, 'expelled user cannot read households');
select is((select count(*)::int from public.household_members), 0, 'expelled user cannot read members');
select is((select count(*)::int from public.tasks), 0, 'expelled user cannot read tasks');
select is((select count(*)::int from public.occurrences), 0, 'expelled user cannot read occurrences');
select is((select count(*)::int from public.swap_requests), 0, 'expelled user cannot read swaps');
select is((select count(*)::int from public.profiles), 1, 'expelled user still sees own profile');
select throws_ok(
  $$select public.create_task('No')$$,
  'P0001',
  'NOT_IN_HOUSEHOLD',
  'expelled user cannot call household RPCs'
);
select throws_ok(
  'select * from public.get_household_compliance(current_date, current_date)',
  'P0001',
  'NOT_IN_HOUSEHOLD',
  'expelled user cannot call compliance RPC'
);
reset role;

select tests.act_as(:'u_m1');
select id as new_hh from public.create_household('Hogar Nuevo') \gset
select is(
  (select role from public.household_members where user_id = :'u_m1' and household_id = :'new_hh'),
  'admin',
  'expelled user can create a new household'
);

-- Expel member 2: swap reversion, pending swap expiry, override cleanup ------

select tests.act_as(:'u_admin');
select id as task_cena from public.create_task('Cena') \gset
select id as task_lavar from public.create_task('Lavar') \gset
select id as task_barrer from public.create_task('Barrer') \gset

-- Swapped occurrence: Cena D2 (m2) <-> D3 (m3), accepted.
select id as asg_cena_m2 from public.create_one_off_assignment(:'task_cena', :'u_m2', :'today'::date + 2) \gset
select id as occ_cena_m2 from public.occurrences where assignment_id = :'asg_cena_m2' \gset
select id as asg_cena_m3 from public.create_one_off_assignment(:'task_cena', :'u_m3', :'today'::date + 3) \gset
select id as occ_cena_m3 from public.occurrences where assignment_id = :'asg_cena_m3' \gset
select id as asg_lavar_m2 from public.create_one_off_assignment(:'task_lavar', :'u_m2', :'today'::date + 4) \gset
select id as occ_lavar_m2 from public.occurrences where assignment_id = :'asg_lavar_m2' \gset
select id as asg_lavar_m3 from public.create_one_off_assignment(:'task_lavar', :'u_m3', :'today'::date + 5) \gset
select id as occ_lavar_m3 from public.occurrences where assignment_id = :'asg_lavar_m3' \gset

select tests.act_as(:'u_m2');
select public.propose_swap(:'occ_cena_m2', :'occ_cena_m3') as req_cena_swap \gset
select tests.act_as(:'u_m3');
select status as cena_swap_status from public.respond_to_swap(:'req_cena_swap', true) \gset
select is(:'cena_swap_status'::text, 'accepted', 'swap accepted before expulsion');

-- m2 now owns Cena D3 (originally m3's).
select is((select assignee_id from public.occurrences where id = :'occ_cena_m3'), :'u_m2', 'm2 owns swap-derived Cena D3');
select is((select assignee_id from public.occurrences where id = :'occ_cena_m2'), :'u_m3', 'm3 owns Cena D2 after swap');

-- Pending request involving m2.
select tests.act_as(:'u_m2');
select public.propose_swap(:'occ_lavar_m2', :'occ_lavar_m3') as req_lavar_exp \gset

-- Admin override detached occurrence owned by m2 (no swap origin).
select tests.act_as(:'u_admin');
select id as asg_barrer_m3 from public.create_one_off_assignment(:'task_barrer', :'u_m3', :'today'::date + 8) \gset
select id as occ_barrer_m3 from public.occurrences where assignment_id = :'asg_barrer_m3' \gset
select public.reassign_occurrence(:'occ_barrer_m3', :'u_m2');
select is((select assignee_id from public.occurrences where id = :'occ_barrer_m3'), :'u_m2', 'admin override occurrence assigned to m2');
select is((select assignment_id from public.occurrences where id = :'occ_barrer_m3'), null, 'admin override occurrence detached');

select public.expel_member(:'u_m2') as expel2 \gset
select is((:'expel2'::jsonb ->> 'deleted_assignments')::int, 2, 'm2 rules deleted (Cena and Lavar)');
select is((:'expel2'::jsonb ->> 'deleted_occurrences')::int, 2, 'm2 future linked and override occurrences deleted');
select is((:'expel2'::jsonb ->> 'reverted_occurrences')::int, 1, 'one swap-derived occurrence reverted');
select is((:'expel2'::jsonb ->> 'expired_swap_requests')::int, 1, 'pending swap involving m2 expired');

select is((select assignee_id from public.occurrences where id = :'occ_cena_m3'), :'u_m3', 'swap-derived occurrence reverted to counterparty');
select is((select assignment_id from public.occurrences where id = :'occ_cena_m3'), null, 'reverted occurrence remains detached');
select ok((select is_from_swap from public.occurrences where id = :'occ_cena_m3'), 'reverted occurrence keeps swap marker');
select is((select status from public.swap_requests where id = :'req_lavar_exp'), 'expired', 'pending swap expired on expulsion');
select is((select expired_reason from public.swap_requests where id = :'req_lavar_exp'), 'MEMBER_EXPELLED', 'expulsion expiration reason recorded');
select ok(not exists (select 1 from public.occurrences where id = :'occ_lavar_m2'), 'expelled rule occurrence deleted');
select ok(not exists (select 1 from public.occurrences where id = :'occ_barrer_m3'), 'admin override occurrence deleted');
select ok(not exists (select 1 from public.household_members where household_id = :'hh' and user_id = :'u_m2'), 'm2 membership removed');

-- Expel member 4 blocked by reversion conflict, then succeeds -----------------

select tests.act_as(:'u_admin');
select id as task_regar from public.create_task('Regar') \gset
select id as asg_regar_m3 from public.create_one_off_assignment(:'task_regar', :'u_m3', :'today'::date + 6) \gset
select id as occ_regar_m3 from public.occurrences where assignment_id = :'asg_regar_m3' \gset
select id as asg_regar_m4 from public.create_one_off_assignment(:'task_regar', :'u_m4', :'today'::date + 7) \gset
select id as occ_regar_m4 from public.occurrences where assignment_id = :'asg_regar_m4' \gset

select tests.act_as(:'u_m3');
select public.propose_swap(:'occ_regar_m3', :'occ_regar_m4') as req_regar_swap \gset
select tests.act_as(:'u_m4');
select status as regar_swap_status from public.respond_to_swap(:'req_regar_swap', true) \gset
select is(:'regar_swap_status'::text, 'accepted', 'Regar swap accepted');

-- m4 now owns D6 (originally m3's). Admin creates a duplicate Regar D6 for m3.
select tests.act_as(:'u_admin');
select id as asg_regar_conflict from public.create_one_off_assignment(:'task_regar', :'u_m3', :'today'::date + 6) \gset
select id as occ_regar_conflict from public.occurrences where assignment_id = :'asg_regar_conflict' \gset

select is(
  (tests.error_details(format('select public.expel_member(%L)', :'u_m4')) ->> 'message'),
  'EXPULSION_CONFLICT',
  'expulsion blocked when reverting would duplicate task/person/day'
);
select is(
  (tests.error_details(format('select public.expel_member(%L)', :'u_m4')) ->> 'detail'),
  'Regar (' || (:'today'::date + 6)::text || ')',
  'expulsion conflict detail identifies task and date'
);
select ok(
  exists (select 1 from public.household_members where household_id = :'hh' and user_id = :'u_m4'),
  'blocked expulsion keeps member in household'
);
select is(
  (select assignee_id from public.occurrences where id = :'occ_regar_m3'),
  :'u_m4',
  'blocked expulsion does not modify swap-derived occurrence'
);

select tests.act_as(:'u_admin');
select public.delete_occurrence(:'occ_regar_conflict');
select public.expel_member(:'u_m4') as expel4 \gset
select is((:'expel4'::jsonb ->> 'reverted_occurrences')::int, 1, 'expulsion succeeds after conflict resolution');
select is((select assignee_id from public.occurrences where id = :'occ_regar_m3'), :'u_m3', 'conflicting occurrence reverted after resolution');
select is((select assignee_id from public.occurrences where id = :'occ_regar_m4'), :'u_m3', 'other swapped occurrence unchanged');

-- Expulsion edge checks ------------------------------------------------------

select is(
  (tests.error_details(format('select public.expel_member(%L)', :'u_admin')) ->> 'message'),
  'CANNOT_EXPEL_SELF',
  'admin cannot expel themselves'
);
select is(
  (tests.error_details(format('select public.expel_member(%L)', :'u_out')) ->> 'message'),
  'NOT_MEMBER',
  'admin cannot expel a user from another household'
);

select tests.act_as(:'u_m3');
select is(
  (tests.error_details(format('select public.expel_member(%L)', :'u_admin')) ->> 'message'),
  'NOT_ADMIN',
  'non-admin cannot expel members'
);

select * from finish();
rollback;

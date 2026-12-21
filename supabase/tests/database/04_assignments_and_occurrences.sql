begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin') as u_admin \gset
select tests.create_user('Member') as u_member \gset
select tests.create_user('Other') as u_other \gset
select tests.create_user('Outsider') as u_outsider \gset

select tests.act_as(:'u_admin');
select id as hh from public.create_household('Hogar Tareas') \gset
select invite_code as code from public.households where id = :'hh' \gset
select tests.act_as(:'u_member');
select public.join_household(:'code');
select tests.act_as(:'u_other');
select public.join_household(:'code');

select tests.business_date(:'hh') as today \gset
select public.household_window_end(:'hh') as window_end \gset
select extract(isodow from :'today'::date)::int as wd_today \gset

select tests.act_as(:'u_admin');
select id as task_aseo from public.create_task('Aseo') \gset
select id as task_cocina from public.create_task('Cocina') \gset
select id as task_planchar from public.create_task('Planchar') \gset
select id as task_basura from public.create_task('Basura') \gset

-- Recurring generation window ------------------------------------------------

select id as asg_aseo
from public.create_recurring_assignment(:'task_aseo', :'u_member', :'wd_today'::smallint, :'today')
\gset

select count(*) as aseo_expected
from generate_series(:'today'::date, :'window_end'::date, interval '1 day') d
where extract(isodow from d)::int = :'wd_today'::int
\gset

select string_agg(d::date::text, ',' order by d) as aseo_dates
from generate_series(:'today'::date, :'window_end'::date, interval '1 day') d
where extract(isodow from d)::int = :'wd_today'::int
\gset

select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_aseo'),
  :'aseo_expected'::int,
  'recurring assignment generates every matching weekday through the window'
);
select ok(
  exists (
    select 1 from public.occurrences
    where assignment_id = :'asg_aseo'
      and occurrence_date = :'today'
      and assignee_id = :'u_member'
      and status = 'pending'
  ),
  'recurring assignment starting today includes today'
);
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_aseo'
     and (occurrence_date < :'today' or occurrence_date > :'window_end')),
  0,
  'recurring occurrences stay within today..window end'
);
select is(
  (select count(distinct extract(isodow from occurrence_date)::int)::int
   from public.occurrences where assignment_id = :'asg_aseo'),
  1,
  'recurring occurrences only fall on the configured weekday'
);

select count(*) as aseo_count_before
from public.occurrences where assignment_id = :'asg_aseo'
\gset

select public.generate_occurrences_for_window(:'hh');

select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_aseo'),
  :'aseo_count_before'::int,
  'occurrence generation is idempotent'
);

-- One-off assignments --------------------------------------------------------

select id as asg_cocina_once
from public.create_one_off_assignment(:'task_cocina', :'u_member', :'today'::date + 1)
\gset

select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_cocina_once'),
  1,
  'one-off assignment creates exactly one occurrence'
);
select is(
  (select occurrence_date from public.occurrences where assignment_id = :'asg_cocina_once'),
  :'today'::date + 1,
  'one-off occurrence lands on the requested date'
);

select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_cocina', :'u_member', :'today'::date - 1
  )) ->> 'message'),
  'DATE_IN_PAST',
  'past one-off date is rejected'
);

select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_cocina', :'u_outsider', :'today'::date + 3
  )) ->> 'message'),
  'NOT_MEMBER',
  'assignee must be a member of the household'
);

select id as asg_admin_cocina
from public.create_one_off_assignment(:'task_cocina', :'u_admin', :'today'::date + 2)
\gset
select ok(
  exists (
    select 1 from public.occurrences
    where assignment_id = :'asg_admin_cocina'
      and assignee_id = :'u_admin'
      and occurrence_date = :'today'::date + 2
  ),
  'admin can assign tasks to themselves'
);

select id as asg_admin_same_day
from public.create_one_off_assignment(:'task_cocina', :'u_admin', :'today'::date + 1)
\gset
select is(
  (select count(*)::int from public.occurrences
   where task_id = :'task_cocina' and occurrence_date = :'today'::date + 1),
  2,
  'same task and date for two different members is allowed'
);

-- Conflicts ------------------------------------------------------------------

select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_aseo', :'u_member', :'today'
  )) ->> 'message'),
  'CONFLICT_DATES',
  'one-off conflicting with recurring occurrence is rejected'
);
select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_aseo', :'u_member', :'today'
  )) ->> 'detail'),
  :'today',
  'conflict detail lists the conflicting date'
);

select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_cocina', :'u_member', :'today'::date + 1
  )) ->> 'message'),
  'CONFLICT_DATES',
  'one-off conflicting with one-off is rejected'
);
select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_cocina', :'u_member', :'today'::date + 1
  )) ->> 'detail'),
  (:'today'::date + 1)::text,
  'one-off conflict detail lists the date'
);

select is(
  (tests.error_details(format(
    'select public.create_recurring_assignment(%L, %L, %L, %L)',
    :'task_aseo', :'u_member', :'wd_today', :'today'
  )) ->> 'message'),
  'CONFLICT_DATES',
  'recurring conflicting with recurring is rejected'
);
select is(
  (tests.error_details(format(
    'select public.create_recurring_assignment(%L, %L, %L, %L)',
    :'task_aseo', :'u_member', :'wd_today', :'today'
  )) ->> 'detail'),
  :'aseo_dates',
  'recurring conflict detail lists every conflicting date'
);

select extract(isodow from (:'today'::date + 1))::int as wd_tomorrow \gset
select is(
  (tests.error_details(format(
    'select public.create_recurring_assignment(%L, %L, %L, %L)',
    :'task_cocina', :'u_member', :'wd_tomorrow', :'today'::date + 1
  )) ->> 'detail'),
  (:'today'::date + 1)::text,
  'recurring conflicting with one-off reports that date'
);

-- Detached occurrences and rule edits ---------------------------------------

select max(occurrence_date) as detach_date
from public.occurrences where assignment_id = :'asg_aseo'
\gset
select id as occ_detach
from public.occurrences
where assignment_id = :'asg_aseo' and occurrence_date = :'detach_date'
\gset

select id as detach_returned from public.reassign_occurrence(:'occ_detach', :'u_admin') \gset
select is((select assignee_id from public.occurrences where id = :'occ_detach'), :'u_admin', 'reassign changes assignee');
select is((select assignment_id from public.occurrences where id = :'occ_detach'), null, 'reassign detaches occurrence from rule');
select is((select is_from_swap from public.occurrences where id = :'occ_detach'), false, 'reassign does not mark as swap');

select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_aseo', :'u_admin', :'detach_date'
  )) ->> 'message'),
  'CONFLICT_DATES',
  'detached occurrence still blocks duplicate task/person/day'
);

select is(
  (tests.error_details(format(
    'select public.update_assignment(%L, p_assignee_id => %L)',
    :'asg_aseo', :'u_admin'
  )) ->> 'detail'),
  :'detach_date',
  'rule edit conflicting with detached occurrence is rejected with date'
);

select id as asg_aseo_updated
from public.update_assignment(:'asg_aseo', p_assignee_id => :'u_other')
\gset

select is(
  (select assignee_id from public.occurrences where id = :'occ_detach'),
  :'u_admin',
  'rule edit does not modify detached occurrence'
);
select is(
  (select assignment_id from public.occurrences where id = :'occ_detach'),
  null,
  'detached occurrence stays detached after rule edit'
);
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_aseo' and assignee_id = :'u_member'),
  0,
  'rule edit replaces old linked pending occurrences'
);
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_aseo' and assignee_id = :'u_other'),
  :'aseo_expected'::int - 1,
  'rule edit regenerates linked occurrences for new assignee, skipping detached date'
);
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_aseo' and occurrence_date = :'detach_date'),
  0,
  'detached date is not regenerated by the rule'
);

-- Delete individual occurrence must not be regenerated.
select min(occurrence_date) as del_date
from public.occurrences
where assignment_id = :'asg_aseo' and occurrence_date > :'today'
\gset
select id as occ_del
from public.occurrences
where assignment_id = :'asg_aseo' and occurrence_date = :'del_date'
\gset

select public.delete_occurrence(:'occ_del');
select ok(not exists (select 1 from public.occurrences where id = :'occ_del'), 'delete_occurrence removes occurrence');
select public.generate_occurrences_for_window(:'hh');
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_aseo' and occurrence_date = :'del_date'),
  0,
  'deleted occurrence date is not regenerated'
);

-- Completed occurrences are preserved; rename reflects in history ------------

select id as asg_planchar
from public.create_recurring_assignment(:'task_planchar', :'u_member', :'wd_today', :'today')
\gset
select public.rename_task(:'task_planchar', 'Planchar Ropa') as renamed_task \gset

select id as occ_planchar_today
from public.occurrences
where assignment_id = :'asg_planchar' and occurrence_date = :'today'
\gset

select tests.act_as(:'u_member');
select public.complete_occurrence(:'occ_planchar_today');
select is(
  (select status from public.occurrences where id = :'occ_planchar_today'),
  'completed',
  'member completes own occurrence today'
);

select tests.act_as(:'u_admin');
select is(
  (select t.name
   from public.occurrences o join public.tasks t on t.id = o.task_id
   where o.id = :'occ_planchar_today'),
  'Planchar Ropa',
  'rename is reflected in existing/history occurrences'
);

select public.delete_task(:'task_planchar');
select ok((select is_archived from public.tasks where id = :'task_planchar'), 'delete_task archives task');
select is(
  (select count(*)::int from public.assignments where task_id = :'task_planchar'),
  0,
  'delete_task removes assignment rules'
);
select is(
  (select count(*)::int from public.occurrences
   where task_id = :'task_planchar' and status = 'pending' and occurrence_date >= :'today'),
  0,
  'delete_task removes future pending occurrences'
);
select is(
  (select count(*)::int from public.occurrences
   where task_id = :'task_planchar' and status = 'completed'),
  1,
  'delete_task preserves completed history'
);
select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_planchar', :'u_member', :'today'::date + 2
  )) ->> 'message'),
  'TASK_ARCHIVED',
  'archived task cannot be assigned'
);

-- Delete assignment keeps completed history ---------------------------------

select id as asg_basura
from public.create_recurring_assignment(:'task_basura', :'u_member', :'wd_today', :'today')
\gset
select id as occ_basura_today
from public.occurrences
where assignment_id = :'asg_basura' and occurrence_date = :'today'
\gset

select tests.act_as(:'u_member');
select public.complete_occurrence(:'occ_basura_today');

select tests.act_as(:'u_admin');
select public.delete_assignment(:'asg_basura');
select is(
  (select count(*)::int from public.occurrences
   where task_id = :'task_basura' and status = 'pending' and occurrence_date >= :'today'),
  0,
  'delete_assignment removes future pending occurrences'
);
select is(
  (select status from public.occurrences where id = :'occ_basura_today'),
  'completed',
  'delete_assignment preserves completed occurrence'
);
select is(
  (select assignment_id from public.occurrences where id = :'occ_basura_today'),
  null,
  'completed occurrence detached when its rule is deleted'
);

-- Update one-off assignment --------------------------------------------------

select id as asg_oneoff_update
from public.create_one_off_assignment(:'task_basura', :'u_other', :'today'::date + 4)
\gset
select public.update_assignment(
  :'asg_oneoff_update',
  p_occurrence_date => (:'today'::date + 5)
);
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_oneoff_update' and occurrence_date = :'today'::date + 4),
  0,
  'updating one-off date removes old occurrence'
);
select is(
  (select count(*)::int from public.occurrences
   where assignment_id = :'asg_oneoff_update' and occurrence_date = :'today'::date + 5
     and assignee_id = :'u_other'),
  1,
  'updating one-off date creates new occurrence'
);
select public.delete_assignment(:'asg_oneoff_update');
select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_oneoff_update'),
  0,
  'deleting one-off rule removes pending occurrence'
);

-- Non-admin cannot manage assignments ---------------------------------------

select tests.act_as(:'u_member');
select is(
  (tests.error_details(format(
    'select public.create_one_off_assignment(%L, %L, %L)',
    :'task_cocina', :'u_member', :'today'::date + 6
  )) ->> 'message'),
  'NOT_ADMIN',
  'member cannot create assignments'
);
select is(
  (tests.error_details(format(
    'select public.delete_assignment(%L)',
    :'asg_admin_cocina'
  )) ->> 'message'),
  'NOT_ADMIN',
  'member cannot delete assignments'
);

select * from finish();
rollback;

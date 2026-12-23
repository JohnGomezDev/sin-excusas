begin;
\ir _helpers.psql
select no_plan();

select tests.create_user('Admin') as u_admin \gset
select tests.create_user('Ana') as u_a \gset
select tests.create_user('Beto') as u_b \gset
select tests.create_user('Carla') as u_c \gset

select tests.act_as(:'u_admin');
select id as hh from public.create_household('Hogar Intercambios') \gset
select invite_code as code from public.households where id = :'hh' \gset
select tests.act_as(:'u_a');
select public.join_household(:'code');
select tests.act_as(:'u_b');
select public.join_household(:'code');
select tests.act_as(:'u_c');
select public.join_household(:'code');

select tests.business_date(:'hh') as today \gset
select extract(isodow from :'today'::date)::int as wd_today \gset
select extract(isodow from (:'today'::date + 1))::int as wd_tomorrow \gset

-- ---------------------------------------------------------------------------
-- Candidate list filtering
-- ---------------------------------------------------------------------------

select tests.act_as(:'u_admin');
select id as task_cand from public.create_task('Candidata') \gset

select id as asg_cand_a1 from public.create_one_off_assignment(:'task_cand', :'u_a', :'today'::date + 5) \gset
select id as occ_cand_a1 from public.occurrences where assignment_id = :'asg_cand_a1' \gset

select id as asg_cand_b6 from public.create_one_off_assignment(:'task_cand', :'u_b', :'today'::date + 6) \gset
select id as occ_cand_b6 from public.occurrences where assignment_id = :'asg_cand_b6' \gset

select id as asg_cand_b0 from public.create_one_off_assignment(:'task_cand', :'u_b', :'today') \gset
select id as occ_cand_b0 from public.occurrences where assignment_id = :'asg_cand_b0' \gset

select id as asg_cand_b7 from public.create_one_off_assignment(:'task_cand', :'u_b', :'today'::date + 7) \gset
select id as occ_cand_b7 from public.occurrences where assignment_id = :'asg_cand_b7' \gset

select id as asg_cand_b9 from public.create_one_off_assignment(:'task_cand', :'u_b', :'today'::date + 9) \gset
select id as occ_cand_b9 from public.occurrences where assignment_id = :'asg_cand_b9' \gset

select id as asg_cand_a9 from public.create_one_off_assignment(:'task_cand', :'u_a', :'today'::date + 9) \gset
select id as occ_cand_a9 from public.occurrences where assignment_id = :'asg_cand_a9' \gset

select id as asg_cand_c10 from public.create_one_off_assignment(:'task_cand', :'u_c', :'today'::date + 10) \gset
select id as occ_cand_c10 from public.occurrences where assignment_id = :'asg_cand_c10' \gset

-- Complete b's occurrence today so it is excluded from candidates.
select tests.act_as(:'u_b');
select public.complete_occurrence(:'occ_cand_b0');

-- b creates a pending request on occ_cand_b7 so it is excluded too.
select public.propose_swap(:'occ_cand_b7', :'occ_cand_c10') as cand_pending_req \gset

select tests.act_as(:'u_a');
select count(*)::int as cand_count
from public.list_swap_candidates(:'occ_cand_a1', :'u_b')
\gset
select string_agg(occurrence_date::text, ',') as cand_dates
from public.list_swap_candidates(:'occ_cand_a1', :'u_b')
\gset

select is(:'cand_count'::int, 1, 'candidate list only returns the eligible target occurrence');
select is(:'cand_dates'::text, (:'today'::date + 6)::text, 'candidate list filters completed, pending, duplicate and self dates');
select is(
  (select count(*)::int from public.list_swap_candidates(:'occ_cand_a1', :'u_a')),
  0,
  'candidate list excludes self as target'
);

select tests.act_as(:'u_b');
select is(
  (select count(*)::int from public.list_swap_candidates(:'occ_cand_b7', :'u_a')),
  0,
  'candidate list returns empty when my occurrence has a pending request'
);

-- ---------------------------------------------------------------------------
-- Proposal validation codes
-- ---------------------------------------------------------------------------

select tests.act_as(:'u_a');
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_cand_a1', :'occ_cand_a9')) ->> 'message'),
  'SAME_USER',
  'cannot propose swap with self'
);

select tests.act_as(:'u_admin');
select id as task_otra from public.create_task('Otra Tarea') \gset
select id as asg_otra_b8 from public.create_one_off_assignment(:'task_otra', :'u_b', :'today'::date + 8) \gset
select id as occ_otra_b8 from public.occurrences where assignment_id = :'asg_otra_b8' \gset

select tests.act_as(:'u_a');
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_cand_a1', :'occ_otra_b8')) ->> 'message'),
  'DIFFERENT_TASK',
  'swap requires the same task'
);

select tests.act_as(:'u_admin');
select id as task_same_date from public.create_task('Mismo Dia') \gset
select id as asg_sd_a from public.create_one_off_assignment(:'task_same_date', :'u_a', :'today'::date + 4) \gset
select id as occ_sd_a from public.occurrences where assignment_id = :'asg_sd_a' \gset
select id as asg_sd_c from public.create_one_off_assignment(:'task_same_date', :'u_c', :'today'::date + 4) \gset
select id as occ_sd_c from public.occurrences where assignment_id = :'asg_sd_c' \gset

select tests.act_as(:'u_a');
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_sd_a', :'occ_sd_c')) ->> 'message'),
  'SAME_DATE',
  'swap requires distinct dates'
);

-- Completed occurrence cannot be proposed.
select tests.act_as(:'u_admin');
select id as task_done from public.create_task('Completada') \gset
select id as asg_done_a from public.create_one_off_assignment(:'task_done', :'u_a', :'today') \gset
select id as occ_done_a from public.occurrences where assignment_id = :'asg_done_a' \gset
select id as asg_done_b from public.create_one_off_assignment(:'task_done', :'u_b', :'today'::date + 1) \gset
select id as occ_done_b from public.occurrences where assignment_id = :'asg_done_b' \gset

select tests.act_as(:'u_a');
select public.complete_occurrence(:'occ_done_a');
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_done_a', :'occ_done_b')) ->> 'message'),
  'OCCURRENCE_NOT_PENDING',
  'completed occurrence cannot be swapped'
);

-- Past occurrence fixture.
select tests.act_as(:'u_admin');
select id as task_past from public.create_task('Fecha Pasada') \gset
select id as asg_past_b from public.create_one_off_assignment(:'task_past', :'u_b', :'today'::date + 1) \gset
select id as occ_past_b from public.occurrences where assignment_id = :'asg_past_b' \gset

insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date)
values (:'hh', :'task_past', :'u_a', :'today'::date - 1)
returning id as occ_past_a
\gset

select tests.act_as(:'u_a');
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_past_a', :'occ_past_b')) ->> 'message'),
  'DATE_IN_PAST',
  'past occurrence cannot be swapped'
);

-- Existing pending request blocks another proposal.
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_cand_a1', :'occ_cand_b7')) ->> 'message'),
  'SWAP_IN_PROGRESS',
  'occurrence with a pending request cannot be proposed again'
);

-- Duplicate after swapping.
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_cand_a1', :'occ_cand_b9')) ->> 'message'),
  'DUPLICATE_TASK',
  'proposal creating a duplicate task/person/day is rejected'
);
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_cand_a1', :'occ_cand_b9')) ->> 'detail'),
  (:'today'::date + 9)::text,
  'duplicate rejection identifies the conflicting date'
);

-- ---------------------------------------------------------------------------
-- Reject, cancel and permissions
-- ---------------------------------------------------------------------------

select tests.act_as(:'u_admin');
select id as task_lavar from public.create_task('Lavar') \gset
select id as asg_lavar_a from public.create_one_off_assignment(:'task_lavar', :'u_a', :'today'::date + 1) \gset
select id as occ_lavar_a from public.occurrences where assignment_id = :'asg_lavar_a' \gset
select id as asg_lavar_b from public.create_one_off_assignment(:'task_lavar', :'u_b', :'today'::date + 2) \gset
select id as occ_lavar_b from public.occurrences where assignment_id = :'asg_lavar_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_lavar_a', :'occ_lavar_b') as req_lavar1 \gset

select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_lavar_a', :'occ_lavar_b')) ->> 'message'),
  'SWAP_IN_PROGRESS',
  'same pair cannot have two pending requests'
);
select is(
  (tests.error_details(format('select public.respond_to_swap(%L, null)', :'req_lavar1')) ->> 'message'),
  'INVALID_INPUT',
  'null accept flag is rejected as invalid input'
);
select is(
  (tests.error_details(format('select public.respond_to_swap(%L, true)', :'req_lavar1')) ->> 'message'),
  'NOT_ALLOWED',
  'requester cannot accept own request'
);

select tests.act_as(:'u_c');
select is(
  (tests.error_details(format('select public.respond_to_swap(%L, true)', :'req_lavar1')) ->> 'message'),
  'NOT_ALLOWED',
  'third member cannot respond to request'
);
select is(
  (tests.error_details(format('select public.cancel_swap(%L)', :'req_lavar1')) ->> 'message'),
  'NOT_ALLOWED',
  'third member cannot cancel request'
);

select tests.act_as(:'u_b');
select is(
  (tests.error_details(format('select public.cancel_swap(%L)', :'req_lavar1')) ->> 'message'),
  'NOT_ALLOWED',
  'target cannot cancel request'
);
select status as lar1_status from public.respond_to_swap(:'req_lavar1', false) \gset
select is(:'lar1_status'::text, 'rejected', 'target can reject a pending request');
select is((select resolved_by from public.swap_requests where id = :'req_lavar1'), :'u_b', 'rejection records resolved_by');

select is(
  (tests.error_details(format('select public.respond_to_swap(%L, true)', :'req_lavar1')) ->> 'message'),
  'REQUEST_NOT_PENDING',
  'cannot respond to an already rejected request'
);

select tests.act_as(:'u_a');
select is(
  (tests.error_details(format('select public.cancel_swap(%L)', :'req_lavar1')) ->> 'message'),
  'REQUEST_NOT_PENDING',
  'cannot cancel an already rejected request'
);
select public.propose_swap(:'occ_lavar_a', :'occ_lavar_b') as req_lavar2 \gset
select status as lar2_status from public.cancel_swap(:'req_lavar2') \gset
select is(:'lar2_status'::text, 'canceled', 'requester can cancel pending request');
select is((select resolved_by from public.swap_requests where id = :'req_lavar2'), :'u_a', 'cancel records resolved_by');

select tests.act_as(:'u_b');
select is(
  (tests.error_details(format('select public.cancel_swap(%L)', :'req_lavar2')) ->> 'message'),
  'NOT_ALLOWED',
  'target cannot cancel a canceled request'
);

-- ---------------------------------------------------------------------------
-- Atomic acceptance and chained swaps (one-off occurrences)
-- ---------------------------------------------------------------------------

select tests.act_as(:'u_admin');
select id as task_cena from public.create_task('Cena') \gset
select id as asg_cena_a from public.create_one_off_assignment(:'task_cena', :'u_a', :'today') \gset
select id as occ_cena_a1 from public.occurrences where assignment_id = :'asg_cena_a' \gset
select id as asg_cena_b from public.create_one_off_assignment(:'task_cena', :'u_b', :'today'::date + 1) \gset
select id as occ_cena_b2 from public.occurrences where assignment_id = :'asg_cena_b' \gset
select id as asg_cena_c from public.create_one_off_assignment(:'task_cena', :'u_c', :'today'::date + 2) \gset
select id as occ_cena_c3 from public.occurrences where assignment_id = :'asg_cena_c' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_cena_a1', :'occ_cena_b2') as req_chain1 \gset

select tests.act_as(:'u_b');
select status as chain1_status from public.respond_to_swap(:'req_chain1', true) \gset
select is(:'chain1_status'::text, 'accepted', 'target accepts valid request');
select is((select assignee_id from public.occurrences where id = :'occ_cena_a1'), :'u_b', 'requester occurrence moves to target');
select is((select assignee_id from public.occurrences where id = :'occ_cena_b2'), :'u_a', 'target occurrence moves to requester');
select is((select assignment_id from public.occurrences where id = :'occ_cena_a1'), null, 'requester occurrence detached from rule');
select is((select assignment_id from public.occurrences where id = :'occ_cena_b2'), null, 'target occurrence detached from rule');
select ok(
  (select is_from_swap from public.occurrences where id = :'occ_cena_a1')
  and (select is_from_swap from public.occurrences where id = :'occ_cena_b2'),
  'both swapped occurrences marked as from swap'
);

-- Second swap on an already-swapped occurrence (b now owns occ_cena_a1).
select tests.act_as(:'u_b');
select public.propose_swap(:'occ_cena_a1', :'occ_cena_c3') as req_chain2 \gset

select tests.act_as(:'u_c');
select status as chain2_status from public.respond_to_swap(:'req_chain2', true) \gset
select is(:'chain2_status'::text, 'accepted', 'chained swap on already-swapped occurrence accepted');
select is((select assignee_id from public.occurrences where id = :'occ_cena_a1'), :'u_c', 'chained swap moves occurrence to third member');
select is((select assignee_id from public.occurrences where id = :'occ_cena_c3'), :'u_b', 'chained swap moves c occurrence to b');
select is((select assignee_id from public.occurrences where id = :'occ_cena_b2'), :'u_a', 'unrelated swapped occurrence unchanged');
select is(
  (select count(*)::int from public.swap_requests where task_id = :'task_cena' and status = 'accepted'),
  2,
  'accepted swaps are kept in history'
);

-- Past date after swap chain.
select tests.act_as(:'u_admin');
insert into public.occurrences (household_id, task_id, assignee_id, occurrence_date)
values (:'hh', :'task_cena', :'u_a', :'today'::date - 1)
returning id as occ_cena_past_a
\gset
select tests.act_as(:'u_a');
select is(
  (tests.error_details(format('select public.propose_swap(%L, %L)', :'occ_cena_past_a', :'occ_cena_c3')) ->> 'message'),
  'DATE_IN_PAST',
  'past occurrence cannot be swapped after chain'
);

-- ---------------------------------------------------------------------------
-- Recurring rule + accepted swap + rule edit isolation
-- ---------------------------------------------------------------------------

select tests.act_as(:'u_admin');
select id as task_aseo from public.create_task('Aseo') \gset
select id as asg_aseo_a from public.create_recurring_assignment(:'task_aseo', :'u_a', :'wd_today'::smallint, :'today') \gset
select id as asg_aseo_b from public.create_recurring_assignment(:'task_aseo', :'u_b', :'wd_tomorrow'::smallint, :'today'::date + 1) \gset

select id as occ_aseo_a_today
from public.occurrences
where assignment_id = :'asg_aseo_a' and occurrence_date = :'today'
\gset
select id as occ_aseo_b_tomorrow
from public.occurrences
where assignment_id = :'asg_aseo_b' and occurrence_date = :'today'::date + 1
\gset
select occurred_date as occ_aseo_a_future_date
from (
  select occurrence_date as occurred_date
  from public.occurrences o
  where o.assignment_id = :'asg_aseo_a' and o.occurrence_date > :'today'
  order by occurred_date
  limit 1
) x
\gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_aseo_a_today', :'occ_aseo_b_tomorrow') as req_aseo \gset

select tests.act_as(:'u_b');
select status as aseo_status from public.respond_to_swap(:'req_aseo', true) \gset
select is(:'aseo_status'::text, 'accepted', 'recurring occurrences can be swapped');
select is((select assignee_id from public.occurrences where id = :'occ_aseo_a_today'), :'u_b', 'swapped recurring occurrence assigned to target');
select is((select assignment_id from public.occurrences where id = :'occ_aseo_a_today'), null, 'swapped recurring occurrence detached');
select is((select assignee_id from public.occurrences where id = :'occ_aseo_b_tomorrow'), :'u_a', 'other recurring occurrence assigned to requester');
select ok(
  exists (
    select 1 from public.occurrences
    where assignment_id = :'asg_aseo_a'
      and occurrence_date = :'occ_aseo_a_future_date'
      and assignee_id = :'u_a'
      and status = 'pending'
  ),
  'original recurring rule keeps future occurrences unchanged'
);

-- Ensure regeneration does not recreate swapped dates.
select public.generate_occurrences_for_window(:'hh');
select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_aseo_a' and occurrence_date = :'today'),
  0,
  'swapped date is not regenerated by the rule'
);
select is(
  (select assignee_id from public.occurrences where id = :'occ_aseo_a_today'),
  :'u_b',
  'swapped detached occurrence still exists after regeneration'
);

select tests.act_as(:'u_admin');
select public.update_assignment(:'asg_aseo_a', p_assignee_id => :'u_c');
select is((select assignee_id from public.occurrences where id = :'occ_aseo_a_today'), :'u_b', 'rule edit does not affect swapped detached occurrence');
select is((select assignment_id from public.occurrences where id = :'occ_aseo_a_today'), null, 'swapped detached occurrence stays detached after rule edit');
select ok((select is_from_swap from public.occurrences where id = :'occ_aseo_a_today'), 'swapped detached occurrence keeps is_from_swap');
select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_aseo_a' and assignee_id = :'u_a'),
  0,
  'rule edit replaces linked occurrences for old assignee'
);
select ok(
  exists (
    select 1 from public.occurrences
    where assignment_id = :'asg_aseo_a'
      and assignee_id = :'u_c'
      and occurrence_date = :'occ_aseo_a_future_date'
  ),
  'rule edit regenerates linked occurrences for new assignee'
);
select is(
  (select count(*)::int from public.occurrences where assignment_id = :'asg_aseo_a' and occurrence_date = :'today'),
  0,
  'swapped date remains excluded after rule edit'
);

-- ---------------------------------------------------------------------------
-- Revalidation on acceptance and cascades
-- ---------------------------------------------------------------------------

-- Duplicate created between proposal and acceptance.
select tests.act_as(:'u_admin');
select id as task_dup from public.create_task('Duplicar') \gset
select id as asg_dup_a from public.create_one_off_assignment(:'task_dup', :'u_a', :'today'::date + 2) \gset
select id as occ_dup_a from public.occurrences where assignment_id = :'asg_dup_a' \gset
select id as asg_dup_b from public.create_one_off_assignment(:'task_dup', :'u_b', :'today'::date + 3) \gset
select id as occ_dup_b from public.occurrences where assignment_id = :'asg_dup_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_dup_a', :'occ_dup_b') as req_dup \gset

select tests.act_as(:'u_admin');
select public.create_one_off_assignment(:'task_dup', :'u_a', :'today'::date + 3);

select tests.act_as(:'u_b');
select status as dup_status, expired_reason as dup_reason
from public.respond_to_swap(:'req_dup', true)
\gset
select is(:'dup_status'::text, 'expired', 'acceptance fails revalidation and expires request');
select is(:'dup_reason'::text, 'DUPLICATE_TASK', 'expiration records duplicate reason');
select is((select assignee_id from public.occurrences where id = :'occ_dup_a'), :'u_a', 'failed acceptance does not modify requester occurrence');
select is((select assignee_id from public.occurrences where id = :'occ_dup_b'), :'u_b', 'failed acceptance does not modify target occurrence');

-- Completing an occurrence expires pending swap requests involving it.
select tests.act_as(:'u_admin');
select id as task_comp from public.create_task('Completar') \gset
select id as asg_comp_a from public.create_one_off_assignment(:'task_comp', :'u_a', :'today') \gset
select id as occ_comp_a from public.occurrences where assignment_id = :'asg_comp_a' \gset
select id as asg_comp_b from public.create_one_off_assignment(:'task_comp', :'u_b', :'today'::date + 1) \gset
select id as occ_comp_b from public.occurrences where assignment_id = :'asg_comp_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_comp_a', :'occ_comp_b') as req_comp \gset
select public.complete_occurrence(:'occ_comp_a');
select is((select status from public.swap_requests where id = :'req_comp'), 'expired', 'completion expires related pending swap');
select is((select expired_reason from public.swap_requests where id = :'req_comp'), 'OCCURRENCE_COMPLETED', 'completion expiration reason recorded');

select tests.act_as(:'u_b');
select is(
  (tests.error_details(format('select public.respond_to_swap(%L, true)', :'req_comp')) ->> 'message'),
  'REQUEST_NOT_PENDING',
  'expired request cannot be accepted'
);

-- Admin reassign cascade.
select tests.act_as(:'u_admin');
select id as task_reas from public.create_task('Reasignar') \gset
select id as asg_reas_a from public.create_one_off_assignment(:'task_reas', :'u_a', :'today'::date + 4) \gset
select id as occ_reas_a from public.occurrences where assignment_id = :'asg_reas_a' \gset
select id as asg_reas_b from public.create_one_off_assignment(:'task_reas', :'u_b', :'today'::date + 5) \gset
select id as occ_reas_b from public.occurrences where assignment_id = :'asg_reas_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_reas_a', :'occ_reas_b') as req_reas \gset
select tests.act_as(:'u_admin');
select public.reassign_occurrence(:'occ_reas_a', :'u_c');
select is((select status from public.swap_requests where id = :'req_reas'), 'expired', 'admin reassign expires related swap');
select is((select expired_reason from public.swap_requests where id = :'req_reas'), 'OCCURRENCE_REASSIGNED', 'reassign expiration reason recorded');
select is((select assignee_id from public.occurrences where id = :'occ_reas_a'), :'u_c', 'reassigned occurrence updated');

-- Admin delete occurrence cascade.
select tests.act_as(:'u_admin');
select id as task_del from public.create_task('Eliminar') \gset
select id as asg_del_a from public.create_one_off_assignment(:'task_del', :'u_a', :'today'::date + 4) \gset
select id as occ_del_a from public.occurrences where assignment_id = :'asg_del_a' \gset
select id as asg_del_b from public.create_one_off_assignment(:'task_del', :'u_b', :'today'::date + 5) \gset
select id as occ_del_b from public.occurrences where assignment_id = :'asg_del_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_del_a', :'occ_del_b') as req_del \gset
select tests.act_as(:'u_admin');
select public.delete_occurrence(:'occ_del_b');
select is((select status from public.swap_requests where id = :'req_del'), 'expired', 'delete occurrence expires related swap');
select is((select expired_reason from public.swap_requests where id = :'req_del'), 'OCCURRENCE_DELETED', 'delete occurrence expiration reason recorded');
select ok(not exists (select 1 from public.occurrences where id = :'occ_del_b'), 'deleted occurrence removed');

-- Admin archive task cascade.
select tests.act_as(:'u_admin');
select id as task_arch from public.create_task('Archivar') \gset
select id as asg_arch_a from public.create_one_off_assignment(:'task_arch', :'u_a', :'today'::date + 4) \gset
select id as occ_arch_a from public.occurrences where assignment_id = :'asg_arch_a' \gset
select id as asg_arch_b from public.create_one_off_assignment(:'task_arch', :'u_b', :'today'::date + 5) \gset
select id as occ_arch_b from public.occurrences where assignment_id = :'asg_arch_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_arch_a', :'occ_arch_b') as req_arch \gset
select tests.act_as(:'u_admin');
select public.delete_task(:'task_arch');
select is((select status from public.swap_requests where id = :'req_arch'), 'expired', 'task archive expires related swap');
select is((select expired_reason from public.swap_requests where id = :'req_arch'), 'TASK_ARCHIVED', 'task archive expiration reason recorded');
select is((select count(*)::int from public.occurrences where task_id = :'task_arch' and status = 'pending'), 0, 'task archive removes its pending occurrences');

-- Admin update assignment cascade.
select tests.act_as(:'u_admin');
select id as task_edit from public.create_task('EditarRegla') \gset
select id as asg_edit_a from public.create_one_off_assignment(:'task_edit', :'u_a', :'today'::date + 4) \gset
select id as occ_edit_a from public.occurrences where assignment_id = :'asg_edit_a' \gset
select id as asg_edit_b from public.create_one_off_assignment(:'task_edit', :'u_b', :'today'::date + 5) \gset
select id as occ_edit_b from public.occurrences where assignment_id = :'asg_edit_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_edit_a', :'occ_edit_b') as req_edit \gset
select tests.act_as(:'u_admin');
select public.update_assignment(:'asg_edit_b', p_occurrence_date => (:'today'::date + 6));
select is((select status from public.swap_requests where id = :'req_edit'), 'expired', 'assignment edit expires related swap');
select is((select expired_reason from public.swap_requests where id = :'req_edit'), 'ASSIGNMENT_UPDATED', 'assignment edit expiration reason recorded');

-- Admin delete assignment cascade.
select tests.act_as(:'u_admin');
select id as task_delrule from public.create_task('BorrarRegla') \gset
select id as asg_delrule_a from public.create_one_off_assignment(:'task_delrule', :'u_a', :'today'::date + 4) \gset
select id as occ_delrule_a from public.occurrences where assignment_id = :'asg_delrule_a' \gset
select id as asg_delrule_b from public.create_one_off_assignment(:'task_delrule', :'u_b', :'today'::date + 5) \gset
select id as occ_delrule_b from public.occurrences where assignment_id = :'asg_delrule_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_delrule_a', :'occ_delrule_b') as req_delrule \gset
select tests.act_as(:'u_admin');
select public.delete_assignment(:'asg_delrule_a');
select is((select status from public.swap_requests where id = :'req_delrule'), 'expired', 'assignment delete expires related swap');
select is((select expired_reason from public.swap_requests where id = :'req_delrule'), 'ASSIGNMENT_DELETED', 'assignment delete expiration reason recorded');

-- Date passing (deterministic across any time of day using UTC-12 -> UTC+14).
update public.households set timezone = 'Etc/GMT+12' where id = :'hh';
select tests.business_date(:'hh') as behind_today \gset

select tests.act_as(:'u_admin');
select id as task_pa from public.create_task('Pasado A') \gset
select id as asg_pa_a from public.create_one_off_assignment(:'task_pa', :'u_a', :'behind_today') \gset
select id as occ_pa_a from public.occurrences where assignment_id = :'asg_pa_a' \gset
select id as asg_pa_b from public.create_one_off_assignment(:'task_pa', :'u_b', :'behind_today'::date + 1) \gset
select id as occ_pa_b from public.occurrences where assignment_id = :'asg_pa_b' \gset

select id as task_pb from public.create_task('Pasado B') \gset
select id as asg_pb_a from public.create_one_off_assignment(:'task_pb', :'u_a', :'behind_today') \gset
select id as occ_pb_a from public.occurrences where assignment_id = :'asg_pb_a' \gset
select id as asg_pb_b from public.create_one_off_assignment(:'task_pb', :'u_b', :'behind_today'::date + 1) \gset
select id as occ_pb_b from public.occurrences where assignment_id = :'asg_pb_b' \gset

select tests.act_as(:'u_a');
select public.propose_swap(:'occ_pa_a', :'occ_pa_b') as req_pa \gset
select public.propose_swap(:'occ_pb_a', :'occ_pb_b') as req_pb \gset

update public.households set timezone = 'Pacific/Kiritimati' where id = :'hh';
select tests.business_date(:'hh') as ahead_today \gset
select ok(:'ahead_today' > :'behind_today', 'ahead timezone is a later local date');

select tests.act_as(:'u_b');
select status as pa_status, expired_reason as pa_reason
from public.respond_to_swap(:'req_pa', true)
\gset
select is(:'pa_status'::text, 'expired', 'acceptance after date passed expires request');
select is(:'pa_reason'::text, 'DATE_PASSED', 'date expiration reason recorded');
select is((select assignee_id from public.occurrences where id = :'occ_pa_a'), :'u_a', 'expired acceptance leaves occurrences untouched');
select is((select assignee_id from public.occurrences where id = :'occ_pa_b'), :'u_b', 'expired acceptance leaves target occurrence untouched');

select public.expire_stale_swap_requests();
select is((select status from public.swap_requests where id = :'req_pb'), 'expired', 'expire_stale_swap_requests expires passed request');
select is((select expired_reason from public.swap_requests where id = :'req_pb'), 'DATE_PASSED', 'lazy expiration records date reason');

update public.households set timezone = 'America/Bogota' where id = :'hh';

select * from finish();
rollback;

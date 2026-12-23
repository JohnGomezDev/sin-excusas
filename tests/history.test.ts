import {
  buildHistoryMemberSummaries,
  buildHistoryPeriod,
  buildMemberHistoryOccurrences,
  canGoNextHistoryPeriod,
  formatCompliancePercentage,
  formatHistoryPeriodLabel,
  getCurrentHistoryPeriod,
  getHistoryOccurrenceStatus,
  shiftHistoryPeriod,
} from '@/features/history/lib/history-period';
import type { MemberDetails } from '@/features/members/types/member.types';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

const members: MemberDetails[] = [
  {
    user_id: 'u1',
    role: 'admin',
    joined_at: '2026-12-01T00:00:00Z',
    full_name: 'Ana',
    email: 'ana@example.com',
    avatar_url: null,
  },
  {
    user_id: 'u2',
    role: 'member',
    joined_at: '2026-12-02T00:00:00Z',
    full_name: 'Beto',
    email: 'beto@example.com',
    avatar_url: null,
  },
];

function occurrence(overrides: Partial<HouseholdOccurrence>): HouseholdOccurrence {
  return {
    id: 'occ',
    household_id: 'h1',
    task_id: 't1',
    assignee_id: 'u1',
    occurrence_date: '2026-12-21',
    assignment_id: null,
    is_from_swap: false,
    status: 'pending',
    completed_at: null,
    completed_by: null,
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
    task: { id: 't1', name: 'Cena' },
    assignee: { id: 'u1', full_name: 'Ana', avatar_url: null },
    ...overrides,
  };
}

describe('history helpers', () => {
  const businessDate = '2026-12-21';

  it('builds and labels weekly and monthly periods', () => {
    const week = getCurrentHistoryPeriod('week', businessDate);
    expect(week).toEqual({
      mode: 'week',
      anchorDate: '2026-12-21',
      from: '2026-12-21',
      to: '2026-12-27',
    });
    expect(formatHistoryPeriodLabel(week)).toBe('21 – 27 de diciembre de 2026');

    const month = buildHistoryPeriod('month', businessDate);
    expect(month.from).toBe('2026-12-01');
    expect(month.to).toBe('2026-12-31');
    expect(formatHistoryPeriodLabel(month)).toBe('Diciembre de 2026');
  });

  it('navigates periods without going into the future', () => {
    const currentWeek = getCurrentHistoryPeriod('week', businessDate);
    expect(canGoNextHistoryPeriod(currentWeek, businessDate)).toBe(false);
    const previousWeek = shiftHistoryPeriod(currentWeek, -1);
    expect(previousWeek.from).toBe('2026-12-14');
    expect(canGoNextHistoryPeriod(previousWeek, businessDate)).toBe(true);

    const currentMonth = getCurrentHistoryPeriod('month', businessDate);
    expect(canGoNextHistoryPeriod(currentMonth, businessDate)).toBe(false);
    const previousMonth = shiftHistoryPeriod(currentMonth, -1);
    expect(formatHistoryPeriodLabel(previousMonth)).toBe('Noviembre de 2026');
    expect(canGoNextHistoryPeriod(previousMonth, businessDate)).toBe(true);
  });

  it('formats compliance percentages and empty metrics', () => {
    expect(formatCompliancePercentage(2 / 3, 3)).toBe('67 %');
    expect(formatCompliancePercentage(1, 1)).toBe('100 %');
    expect(formatCompliancePercentage(0, 4)).toBe('0 %');
    expect(formatCompliancePercentage(0, 0)).toBe('—');
  });

  it('merges compliance rows with every household member', () => {
    const summaries = buildHistoryMemberSummaries(members, [
      {
        user_id: 'u1',
        due_count: 3,
        completed_count: 2,
        missed_count: 1,
        compliance_rate: 2 / 3,
      },
    ]);
    expect(summaries).toHaveLength(2);
    expect(summaries[0]).toMatchObject({
      dueCount: 3,
      completedCount: 2,
      missedCount: 1,
    });
    expect(summaries[0].complianceRate).toBeCloseTo(2 / 3);
    expect(summaries[1]).toMatchObject({
      dueCount: 0,
      completedCount: 0,
      missedCount: 0,
      complianceRate: 0,
    });
  });

  it('derives occurrence statuses and filters future occurrences out of details', () => {
    expect(getHistoryOccurrenceStatus({ status: 'completed', occurrence_date: '2026-12-20' }, businessDate)).toBe('completed');
    expect(getHistoryOccurrenceStatus({ status: 'pending', occurrence_date: '2026-12-20' }, businessDate)).toBe('overdue');
    expect(getHistoryOccurrenceStatus({ status: 'pending', occurrence_date: '2026-12-21' }, businessDate)).toBe('pending_today');

    const groups = buildMemberHistoryOccurrences(
      [
        occurrence({ id: '1', occurrence_date: '2026-12-22' }),
        occurrence({ id: '2', occurrence_date: '2026-12-21' }),
        occurrence({ id: '3', occurrence_date: '2026-12-20' }),
        occurrence({ id: '4', assignee_id: 'u2', occurrence_date: '2026-12-21' }),
      ],
      'u1',
      businessDate,
    );
    expect(groups.map((group) => group.date)).toEqual(['2026-12-20', '2026-12-21']);
    expect(groups[1].occurrences.map((item) => item.id)).toEqual(['2']);
  });
});

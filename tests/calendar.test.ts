import {
  getCalendarNavigationBounds,
  getDayCellAccessibilityLabel,
  getMonthGridRange,
  groupOccurrencesByDate,
  groupOccurrencesByMember,
  isWithinGenerationWindow,
  shiftMonth,
  shiftWeek,
  summarizeCalendarDays,
  summarizeDayOccurrences,
} from '@/features/calendar/lib/calendar';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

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

describe('calendar helpers', () => {
  const businessDate = '2026-12-21';

  it('groups occurrences by date and member', () => {
    const items = [
      occurrence({ id: '1', occurrence_date: '2026-12-22', assignee_id: 'u2', assignee: { id: 'u2', full_name: 'Beto', avatar_url: null } }),
      occurrence({ id: '2', occurrence_date: '2026-12-21' }),
      occurrence({ id: '3', occurrence_date: '2026-12-22' }),
    ];
    const byDate = groupOccurrencesByDate(items);
    expect(byDate.map((group) => group.date)).toEqual(['2026-12-21', '2026-12-22']);
    expect(byDate[1].occurrences.map((item) => item.id)).toEqual(['1', '3']);

    const byMember = groupOccurrencesByMember(items);
    expect(byMember.map((group) => group.memberName)).toEqual(['Ana', 'Beto']);
    expect(byMember[1].occurrences.map((item) => item.id)).toEqual(['1']);
  });

  it('summarizes a day with statuses and swapped count', () => {
    const summary = summarizeDayOccurrences(
      '2026-12-21',
      [
        occurrence({ id: '1', status: 'completed' }),
        occurrence({ id: '2', status: 'pending', is_from_swap: true, assignee_id: 'u2' }),
        occurrence({ id: '3', status: 'pending', occurrence_date: '2026-12-20' }),
      ],
      businessDate,
    );
    expect(summary).toMatchObject({
      date: '2026-12-21',
      total: 3,
      completed: 1,
      pending: 1,
      overdue: 1,
      swapped: 1,
    });
    expect(summary.memberIds.sort()).toEqual(['u1', 'u2']);
  });

  it('summarizes visible calendar days', () => {
    const summaries = summarizeCalendarDays(
      ['2026-12-20', '2026-12-21'],
      [
        occurrence({ id: '1', occurrence_date: '2026-12-21', status: 'completed' }),
        occurrence({ id: '2', occurrence_date: '2026-12-20' }),
      ],
      businessDate,
    );
    expect(summaries.get('2026-12-20')?.overdue).toBe(1);
    expect(summaries.get('2026-12-21')?.completed).toBe(1);
  });

  it('bounds navigation to the current month and the two following months', () => {
    const startBounds = getCalendarNavigationBounds(businessDate, '2026-12-21');
    expect(startBounds.window).toEqual({ start: '2026-12-01', end: '2027-02-28' });
    expect(startBounds.canGoPrevMonth).toBe(false);
    expect(startBounds.canGoNextMonth).toBe(true);
    expect(startBounds.canGoPrevWeek).toBe(true);
    expect(startBounds.canGoNextWeek).toBe(true);

    const endBounds = getCalendarNavigationBounds(businessDate, '2027-02-22');
    expect(endBounds.canGoNextMonth).toBe(false);
    expect(endBounds.canGoNextWeek).toBe(false);
    expect(endBounds.canGoPrevMonth).toBe(true);
  });

  it('shifts weeks and months correctly', () => {
    expect(shiftWeek('2026-12-21', 1)).toBe('2026-12-28');
    expect(shiftWeek('2026-12-21', -1)).toBe('2026-12-14');
    expect(shiftMonth('2026-12-21', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-12-21', -1)).toBe('2026-11-01');
    expect(getMonthGridRange('2026-12-15')).toEqual({
      from: '2026-11-30',
      to: '2027-01-03',
    });
  });

  it('checks generation window membership', () => {
    expect(isWithinGenerationWindow('2026-12-01', businessDate)).toBe(true);
    expect(isWithinGenerationWindow('2027-02-28', businessDate)).toBe(true);
    expect(isWithinGenerationWindow('2026-11-30', businessDate)).toBe(false);
    expect(isWithinGenerationWindow('2027-03-01', businessDate)).toBe(false);
  });

  it('builds Spanish accessibility labels for day cells', () => {
    const summary = summarizeDayOccurrences(
      '2026-12-21',
      [occurrence({ id: '1', status: 'completed' }), occurrence({ id: '2' })],
      businessDate,
    );
    expect(getDayCellAccessibilityLabel('2026-12-21', summary)).toBe(
      'lunes, 21 de diciembre de 2026, 2 tareas, 1 completadas',
    );
    expect(getDayCellAccessibilityLabel('2026-12-21', undefined)).toBe(
      'lunes, 21 de diciembre de 2026, sin tareas',
    );
    expect(
      getDayCellAccessibilityLabel(
        '2026-12-21',
        summarizeDayOccurrences(
          '2026-12-21',
          [occurrence({ id: '1', status: 'pending' })],
          businessDate,
        ),
        false,
        true,
      ),
    ).toBe(
      'lunes, 21 de diciembre de 2026, 1 tarea, 0 completadas, incluye tareas tuyas',
    );
  });

  it('announces overdue and swapped counts in day cell labels', () => {
    const summary = summarizeDayOccurrences(
      '2026-12-21',
      [
        occurrence({ id: '1', status: 'pending', is_from_swap: true }),
        occurrence({ id: '2', status: 'pending', occurrence_date: '2026-12-20' }),
      ],
      businessDate,
    );
    expect(getDayCellAccessibilityLabel('2026-12-21', summary)).toBe(
      'lunes, 21 de diciembre de 2026, 2 tareas, 0 completadas, 1 vencida, 1 intercambiada',
    );
  });
});

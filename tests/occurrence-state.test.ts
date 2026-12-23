import {
  canCompleteOccurrence,
  canUncompleteOccurrence,
  deriveOccurrenceState,
  detectBusinessDateChange,
  groupUpcomingByDate,
  groupUpcomingOccurrences,
  partitionOccurrencesByState,
} from '@/lib/occurrence-state';
import type { OccurrenceWithTask } from '@/features/occurrences/types/occurrence.types';

describe('occurrence UI state derivation', () => {
  const businessDate = '2026-12-21';

  it('derives completed, pending and overdue states', () => {
    expect(deriveOccurrenceState('completed', '2026-12-20', businessDate)).toBe('completed');
    expect(deriveOccurrenceState('pending', '2026-12-21', businessDate)).toBe('pending');
    expect(deriveOccurrenceState('pending', '2026-12-22', businessDate)).toBe('pending');
    expect(deriveOccurrenceState('pending', '2026-12-20', businessDate)).toBe('overdue');
  });

  it('partitions day occurrences into pending, completed and overdue', () => {
    const occurrences = [
      { id: 'a', status: 'pending', occurrence_date: '2026-12-21' },
      { id: 'b', status: 'completed', occurrence_date: '2026-12-21' },
      { id: 'c', status: 'pending', occurrence_date: '2026-12-19' },
      { id: 'd', status: 'pending', occurrence_date: '2026-12-23' },
    ];
    const result = partitionOccurrencesByState(occurrences, businessDate);
    expect(result.pending.map((item) => item.id)).toEqual(['a', 'd']);
    expect(result.completed.map((item) => item.id)).toEqual(['b']);
    expect(result.overdue.map((item) => item.id)).toEqual(['c']);
  });

  it('allows completion only for the assignee occurrence on the business day', () => {
    expect(canCompleteOccurrence({ status: 'pending', occurrence_date: '2026-12-21' }, businessDate)).toBe(true);
    expect(canCompleteOccurrence({ status: 'pending', occurrence_date: '2026-12-22' }, businessDate)).toBe(false);
    expect(canCompleteOccurrence({ status: 'pending', occurrence_date: '2026-12-20' }, businessDate)).toBe(false);
    expect(canCompleteOccurrence({ status: 'completed', occurrence_date: '2026-12-21' }, businessDate)).toBe(false);
    expect(canUncompleteOccurrence({ status: 'completed', occurrence_date: '2026-12-21' }, businessDate)).toBe(true);
    expect(canUncompleteOccurrence({ status: 'pending', occurrence_date: '2026-12-21' }, businessDate)).toBe(false);
  });

  it('groups upcoming occurrences sorted by date', () => {
    const occurrences = [
      { id: '1', status: 'pending', occurrence_date: '2026-12-24' },
      { id: '2', status: 'pending', occurrence_date: '2026-12-22' },
      { id: '3', status: 'pending', occurrence_date: '2026-12-24' },
    ];
    const groups = groupUpcomingByDate(occurrences);
    expect(groups.map((group) => group.date)).toEqual(['2026-12-22', '2026-12-24']);
    expect(groups[1].items.map((item) => item.id)).toEqual(['1', '3']);
  });

  it('groups typed upcoming occurrences', () => {
    const occurrence = {
      id: 'x',
      household_id: 'h',
      task_id: 't',
      assignee_id: 'u',
      occurrence_date: '2026-12-22',
      assignment_id: null,
      is_from_swap: false,
      status: 'pending',
      completed_at: null,
      completed_by: null,
      created_at: '2026-12-21T10:00:00Z',
      updated_at: '2026-12-21T10:00:00Z',
      task: { id: 't', name: 'Cena' },
    } satisfies OccurrenceWithTask;
    expect(groupUpcomingOccurrences([occurrence])).toEqual([
      { date: '2026-12-22', items: [occurrence] },
    ]);
  });

  it('detects a business date change at Bogotá midnight with fixed instants', () => {
    expect(
      detectBusinessDateChange('2025-12-31', new Date('2026-01-01T04:30:00Z')),
    ).toEqual({ businessDate: '2025-12-31', hasChanged: false });
    expect(
      detectBusinessDateChange('2025-12-31', new Date('2026-01-01T05:00:00Z')),
    ).toEqual({ businessDate: '2026-01-01', hasChanged: true });
  });
});

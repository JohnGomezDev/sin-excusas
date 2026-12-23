import { getBusinessDate, HOUSEHOLD_TIMEZONE } from '@/lib/dates';
import type { DateOnly } from '@/types/date.types';
import type {
  OccurrenceUiState,
  OccurrenceWithTask,
  UpcomingOccurrenceGroup,
} from '@/features/occurrences/types/occurrence.types';

type OccurrenceLike = {
  status: string;
  occurrence_date: DateOnly;
};

export function deriveOccurrenceState(
  status: string,
  occurrenceDate: DateOnly,
  businessDate: DateOnly,
): OccurrenceUiState {
  if (status === 'completed') {
    return 'completed';
  }
  return occurrenceDate < businessDate ? 'overdue' : 'pending';
}

export function partitionOccurrencesByState<T extends OccurrenceLike>(
  occurrences: T[],
  businessDate: DateOnly,
): {
  pending: T[];
  completed: T[];
  overdue: T[];
} {
  const pending: T[] = [];
  const completed: T[] = [];
  const overdue: T[] = [];

  for (const occurrence of occurrences) {
    const state = deriveOccurrenceState(occurrence.status, occurrence.occurrence_date, businessDate);
    if (state === 'completed') {
      completed.push(occurrence);
    } else if (state === 'overdue') {
      overdue.push(occurrence);
    } else {
      pending.push(occurrence);
    }
  }

  return { pending, completed, overdue };
}

export function partitionDaySections<T extends OccurrenceLike>(
  occurrences: T[],
  businessDate: DateOnly,
): { pending: T[]; completed: T[]; overdue: T[] } {
  return partitionOccurrencesByState(occurrences, businessDate);
}

export function groupUpcomingByDate<T extends OccurrenceLike>(
  occurrences: T[],
): { date: DateOnly; items: T[] }[] {
  const groups = new Map<DateOnly, T[]>();
  const sorted = [...occurrences].sort((a, b) => a.occurrence_date.localeCompare(b.occurrence_date));
  for (const occurrence of sorted) {
    const existing = groups.get(occurrence.occurrence_date);
    if (existing) {
      existing.push(occurrence);
    } else {
      groups.set(occurrence.occurrence_date, [occurrence]);
    }
  }
  return Array.from(groups.entries()).map(([date, items]) => ({ date, items }));
}

export function groupUpcomingOccurrences(
  occurrences: OccurrenceWithTask[],
): UpcomingOccurrenceGroup[] {
  return groupUpcomingByDate(occurrences);
}

export function detectBusinessDateChange(
  previousDate: DateOnly,
  now: Date,
  timeZone: string = HOUSEHOLD_TIMEZONE,
): { businessDate: DateOnly; hasChanged: boolean } {
  const businessDate = getBusinessDate(timeZone, now);
  return { businessDate, hasChanged: businessDate !== previousDate };
}

export function canCompleteOccurrence(
  occurrence: OccurrenceLike,
  businessDate: DateOnly,
): boolean {
  return occurrence.status === 'pending' && occurrence.occurrence_date === businessDate;
}

export function canUncompleteOccurrence(
  occurrence: OccurrenceLike,
  businessDate: DateOnly,
): boolean {
  return occurrence.status === 'completed' && occurrence.occurrence_date === businessDate;
}

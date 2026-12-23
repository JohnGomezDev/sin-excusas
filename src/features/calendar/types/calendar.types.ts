import type { DateOnly, DateRange } from '@/types/date.types';
import type { Occurrence } from '@/types/occurrence.types';
import type { OccurrenceAssigneeSummary, OccurrenceTaskSummary } from '@/features/occurrences/types/occurrence.types';

export type HouseholdOccurrence = Occurrence & {
  task: OccurrenceTaskSummary;
  assignee: OccurrenceAssigneeSummary;
};

export type CalendarMode = 'week' | 'month';

export type CalendarDaySummary = {
  date: DateOnly;
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  swapped: number;
  memberIds: string[];
};

export type CalendarDayOccurrences = {
  date: DateOnly;
  occurrences: HouseholdOccurrence[];
};

export type CalendarMemberGroup = {
  memberId: string;
  memberName: string;
  avatarUrl: string | null;
  occurrences: HouseholdOccurrence[];
};

export type CalendarNavigationBounds = {
  window: DateRange;
  canGoPrevWeek: boolean;
  canGoNextWeek: boolean;
  canGoPrevMonth: boolean;
  canGoNextMonth: boolean;
};

export type CalendarRange = {
  from: DateOnly;
  to: DateOnly;
};

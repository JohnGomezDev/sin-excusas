import {
  addDays,
  addMonths,
  endOfMonth,
  formatLongDateWithYear,
  getGenerationWindow,
  getMonthRange,
  getWeekRange,
  isDateInRange,
  startOfMonth,
} from '@/lib/dates';
import { deriveOccurrenceState } from '@/lib/occurrence-state';
import { es, formatMessage, formatPlural } from '@/i18n/es';
import type { DateOnly } from '@/types/date.types';
import type {
  CalendarDayOccurrences,
  CalendarDaySummary,
  CalendarMemberGroup,
  CalendarNavigationBounds,
  HouseholdOccurrence,
} from '@/features/calendar/types/calendar.types';

export function groupOccurrencesByDate(
  occurrences: HouseholdOccurrence[],
): CalendarDayOccurrences[] {
  const byDate = new Map<DateOnly, HouseholdOccurrence[]>();
  const sorted = [...occurrences].sort((a, b) => {
    const dateComparison = a.occurrence_date.localeCompare(b.occurrence_date);
    if (dateComparison !== 0) {
      return dateComparison;
    }
    return a.created_at.localeCompare(b.created_at);
  });

  for (const occurrence of sorted) {
    const existing = byDate.get(occurrence.occurrence_date);
    if (existing) {
      existing.push(occurrence);
    } else {
      byDate.set(occurrence.occurrence_date, [occurrence]);
    }
  }

  return Array.from(byDate.entries()).map(([date, items]) => ({
    date,
    occurrences: items,
  }));
}

export function groupOccurrencesByMember(
  occurrences: HouseholdOccurrence[],
): CalendarMemberGroup[] {
  const groups = new Map<string, CalendarMemberGroup>();
  for (const occurrence of occurrences) {
    const existing = groups.get(occurrence.assignee_id);
    if (existing) {
      existing.occurrences.push(occurrence);
    } else {
      groups.set(occurrence.assignee_id, {
        memberId: occurrence.assignee_id,
        memberName: occurrence.assignee.full_name?.trim() || es.settings.nameFallback,
        avatarUrl: occurrence.assignee.avatar_url,
        occurrences: [occurrence],
      });
    }
  }
  return Array.from(groups.values()).sort((a, b) =>
    a.memberName.localeCompare(b.memberName, 'es'),
  );
}

export function summarizeDayOccurrences(
  date: DateOnly,
  occurrences: HouseholdOccurrence[],
  businessDate: DateOnly,
): CalendarDaySummary {
  let completed = 0;
  let pending = 0;
  let overdue = 0;
  let swapped = 0;
  const memberIds = new Set<string>();

  for (const occurrence of occurrences) {
    const state = deriveOccurrenceState(occurrence.status, occurrence.occurrence_date, businessDate);
    if (state === 'completed') {
      completed += 1;
    } else if (state === 'overdue') {
      overdue += 1;
    } else {
      pending += 1;
    }
    if (occurrence.is_from_swap) {
      swapped += 1;
    }
    memberIds.add(occurrence.assignee_id);
  }

  return {
    date,
    total: occurrences.length,
    completed,
    pending,
    overdue,
    swapped,
    memberIds: Array.from(memberIds),
  };
}

export function summarizeCalendarDays(
  dates: DateOnly[],
  occurrences: HouseholdOccurrence[],
  businessDate: DateOnly,
): Map<DateOnly, CalendarDaySummary> {
  const byDate = new Map<DateOnly, HouseholdOccurrence[]>();
  for (const date of dates) {
    byDate.set(date, []);
  }
  for (const occurrence of occurrences) {
    const list = byDate.get(occurrence.occurrence_date);
    if (list) {
      list.push(occurrence);
    } else {
      byDate.set(occurrence.occurrence_date, [occurrence]);
    }
  }

  const summaries = new Map<DateOnly, CalendarDaySummary>();
  for (const [date, dayOccurrences] of byDate.entries()) {
    summaries.set(date, summarizeDayOccurrences(date, dayOccurrences, businessDate));
  }
  return summaries;
}

export function getCalendarNavigationBounds(
  businessDate: DateOnly,
  anchorDate: DateOnly,
): CalendarNavigationBounds {
  const window = getGenerationWindow(businessDate);
  const currentWeek = getWeekRange(anchorDate);
  const currentMonthRange = getMonthRange(anchorDate);
  const windowStartMonth = startOfMonth(window.start);
  const windowEndMonth = startOfMonth(window.end);
  const currentMonthStart = startOfMonth(currentMonthRange.start);

  return {
    window,
    canGoPrevWeek: currentWeek.start > window.start,
    canGoNextWeek: addDays(currentWeek.start, 7) <= window.end,
    canGoPrevMonth: currentMonthStart > windowStartMonth,
    canGoNextMonth: currentMonthStart < windowEndMonth,
  };
}

export function isWithinGenerationWindow(date: DateOnly, businessDate: DateOnly): boolean {
  return isDateInRange(date, getGenerationWindow(businessDate));
}

export function shiftWeek(date: DateOnly, amount: number): DateOnly {
  const { start } = getWeekRange(date);
  return addDays(start, amount * 7);
}

export function shiftMonth(date: DateOnly, amount: number): DateOnly {
  const monthStart = startOfMonth(date);
  return addMonths(monthStart, amount);
}

export function getMonthGridRange(monthDate: DateOnly): { from: DateOnly; to: DateOnly } {
  const gridStart = getWeekRange(startOfMonth(monthDate)).start;
  const gridEnd = getWeekRange(endOfMonth(monthDate)).end;
  return { from: gridStart, to: gridEnd };
}

export function getDayCellAccessibilityLabel(
  date: DateOnly,
  summary: CalendarDaySummary | undefined,
  isSelected = false,
  hasOwnTasks = false,
): string {
  const formattedDate = formatLongDateWithYear(date);
  let base: string;
  if (!summary || summary.total === 0) {
    base = formatMessage(es.calendar.dayCellEmptyA11y, { date: formattedDate });
  } else if (summary.total === 1) {
    base = formatMessage(es.calendar.dayCellOneTaskA11y, {
      date: formattedDate,
      completed: summary.completed,
    });
  } else {
    base = formatMessage(es.calendar.dayCellManyTasksA11y, {
      date: formattedDate,
      count: summary.total,
      completed: summary.completed,
    });
  }
  if (summary && summary.overdue > 0) {
    base += formatPlural(
      summary.overdue,
      es.calendar.dayCellOverdueSingularA11y,
      es.calendar.dayCellOverduePluralA11y,
    );
  }
  if (summary && summary.swapped > 0) {
    base += formatPlural(
      summary.swapped,
      es.calendar.dayCellSwappedSingularA11y,
      es.calendar.dayCellSwappedPluralA11y,
    );
  }
  if (hasOwnTasks) {
    base += es.calendar.dayCellOwnTasksA11y;
  }
  if (isSelected) {
    return formatMessage(es.calendar.dayCellSelectedA11y, { date: base });
  }
  return base;
}

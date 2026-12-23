import { formatShortDateWithYear } from '@/lib/dates';
import { getWeekdayOption } from '@/features/assignments/lib/assignment-form';
import { es, formatMessage } from '@/i18n/es';
import type { AssignmentWithDetails } from '@/features/assignments/types/assignment.types';

function capitalize(value: string): string {
  if (!value) {
    return value;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatAssignmentSchedule(assignment: AssignmentWithDetails): string {
  if (assignment.kind === 'recurring' && assignment.weekday && assignment.start_date) {
    const weekdayOption = getWeekdayOption(assignment.weekday);
    return formatMessage(es.assignments.recurringSchedule, {
      phrase: capitalize(weekdayOption?.phrase ?? ''),
      date: formatShortDateWithYear(assignment.start_date),
    });
  }
  if (assignment.occurrence_date) {
    return formatShortDateWithYear(assignment.occurrence_date);
  }
  return '';
}

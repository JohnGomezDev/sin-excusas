import {
  formatShortDate,
  formatShortDateWithYear,
  getBusinessDate,
  getGenerationWindow,
} from '@/lib/dates';
import { es } from '@/i18n/es';
import type { DateOnly } from '@/types/date.types';
import type {
  AssignmentFormValidationErrors,
  AssignmentFormValues,
  WeekdayOption,
} from '@/features/assignments/types/assignment.types';

function getWeekdayLabel(weekday: number): string {
  const labels = es.assignments.weekdays as Record<string, string>;
  return labels[String(weekday)] ?? '';
}

function getWeekdayPhrase(weekday: number): string {
  const phrases = es.assignments.weekdayPhrases as Record<string, string>;
  return phrases[String(weekday)] ?? '';
}

export function getWeekdayOptions(): WeekdayOption[] {
  return [1, 2, 3, 4, 5, 6, 7].map((value) => ({
    value,
    label: getWeekdayLabel(value),
    phrase: getWeekdayPhrase(value),
  }));
}

export function getWeekdayOption(weekday: number): WeekdayOption | null {
  return getWeekdayOptions().find((option) => option.value === weekday) ?? null;
}

export function validateAssignmentForm(
  values: AssignmentFormValues,
  options: { allowPastStartDate?: boolean; businessDate?: DateOnly } = {},
): AssignmentFormValidationErrors {
  const businessDate = options.businessDate ?? getBusinessDate();
  const generationWindowEnd = getGenerationWindow(businessDate).end;
  const errors: AssignmentFormValidationErrors = {};

  if (!values.taskId) {
    errors.taskId = 'task_required';
  }
  if (!values.assigneeId) {
    errors.assigneeId = 'member_required';
  }

  if (values.kind === 'recurring') {
    if (!values.weekday) {
      errors.weekday = 'weekday_required';
    }
    if (!values.startDate) {
      errors.startDate = 'date_required';
    } else if (!options.allowPastStartDate && values.startDate < businessDate) {
      errors.startDate = 'date_past';
    } else if (values.startDate > generationWindowEnd) {
      errors.startDate = 'date_out_of_window';
    }
  } else if (!values.occurrenceDate) {
    errors.occurrenceDate = 'date_required';
  } else if (values.occurrenceDate < businessDate) {
    errors.occurrenceDate = 'date_past';
  } else if (values.occurrenceDate > generationWindowEnd) {
    errors.occurrenceDate = 'date_out_of_window';
  }

  return errors;
}

export function formatConflictDateList(
  dates: DateOnly[],
  referenceDate: DateOnly = getBusinessDate(),
): string {
  const referenceYear = referenceDate.slice(0, 4);
  return dates
    .map((date) =>
      date.slice(0, 4) === referenceYear
        ? formatShortDate(date)
        : formatShortDateWithYear(date),
    )
    .join(', ');
}

import { normalizeError, parseConflictDates, getErrorDisplayMessage } from '@/lib/errors';
import { formatConflictDateList } from '@/features/assignments/lib/assignment-form';
import { es, formatMessage } from '@/i18n/es';

export function getAssignmentErrorMessage(error: unknown): string {
  const normalized = normalizeError(error);
  if (normalized.code === 'CONFLICT_DATES') {
    const dates = parseConflictDates(normalized.details);
    if (dates.length > 0) {
      return formatMessage(es.assignments.form.conflictMessage, {
        dates: formatConflictDateList(dates),
      });
    }
  }
  return getErrorDisplayMessage(error);
}

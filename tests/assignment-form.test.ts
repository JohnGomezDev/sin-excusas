import {
  formatConflictDateList,
  getWeekdayOption,
  getWeekdayOptions,
  validateAssignmentForm,
} from '@/features/assignments/lib/assignment-form';
import { getAssignmentErrorMessage } from '@/features/assignments/utils/assignment-error.utils';
import { es } from '@/i18n/es';

const baseValues = {
  taskId: 'task-1',
  assigneeId: 'user-1',
  kind: 'recurring' as const,
  weekday: 1,
  startDate: '2026-12-21',
  occurrenceDate: null,
};

describe('assignment form helpers', () => {
  it('maps ISO weekdays to Spanish labels and phrases', () => {
    const options = getWeekdayOptions();
    expect(options).toHaveLength(7);
    expect(options[0]).toEqual({ value: 1, label: 'Lunes', phrase: 'todos los lunes' });
    expect(options[6]).toEqual({ value: 7, label: 'Domingo', phrase: 'todos los domingos' });
    expect(getWeekdayOption(3)?.label).toBe('Miércoles');
    expect(getWeekdayOption(9)).toBeNull();
  });

  it('validates required fields', () => {
    expect(
      validateAssignmentForm(
        { ...baseValues, taskId: null, assigneeId: null, weekday: null, startDate: null },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({
      taskId: 'task_required',
      assigneeId: 'member_required',
      weekday: 'weekday_required',
      startDate: 'date_required',
    });

    expect(
      validateAssignmentForm(
        { ...baseValues, kind: 'one_off', weekday: null, occurrenceDate: null },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({ occurrenceDate: 'date_required' });
  });

  it('rejects dates before the business date unless allowed', () => {
    expect(
      validateAssignmentForm(
        { ...baseValues, startDate: '2026-12-20' },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({ startDate: 'date_past' });
    expect(
      validateAssignmentForm(
        { ...baseValues, startDate: '2026-12-20' },
        { businessDate: '2026-12-21', allowPastStartDate: true },
      ),
    ).toEqual({});
    expect(
      validateAssignmentForm(
        { ...baseValues, kind: 'one_off', weekday: null, occurrenceDate: '2026-12-20' },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({ occurrenceDate: 'date_past' });
  });

  it('rejects dates outside the generation window', () => {
    // Business date 2026-12-21 -> window covers Dec 2026, Jan 2027, Feb 2027.
    expect(
      validateAssignmentForm(
        { ...baseValues, kind: 'one_off', weekday: null, occurrenceDate: '2027-03-01' },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({ occurrenceDate: 'date_out_of_window' });
    expect(
      validateAssignmentForm(
        { ...baseValues, startDate: '2027-03-01' },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({ startDate: 'date_out_of_window' });
    expect(
      validateAssignmentForm(
        { ...baseValues, kind: 'one_off', weekday: null, occurrenceDate: '2027-02-28' },
        { businessDate: '2026-12-21' },
      ),
    ).toEqual({});
  });

  it('formats conflicting dates in Colombian Spanish', () => {
    expect(formatConflictDateList(['2026-12-21', '2026-12-28', '2027-01-04'], '2026-12-21')).toBe(
      '21 dic, 28 dic, 4 ene 2027',
    );
  });

  it('maps conflict errors with formatted dates', () => {
    const message = getAssignmentErrorMessage({
      message: 'CONFLICT_DATES',
      details: '2026-12-21,2026-12-28',
      code: 'P0001',
    });
    expect(message).toBe(
      `Ya hay una tarea igual asignada en estas fechas: 21 dic, 28 dic.`,
    );
    expect(es.errors.codes.CONFLICT_DATES).toContain('{dates}');
  });
});

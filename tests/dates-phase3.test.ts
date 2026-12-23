import {
  addMonths,
  endOfMonth,
  formatDayMonth,
  formatDayMonthWithYear,
  formatLongDateWithYear,
  formatMonthYearLabel,
  formatWeekRangeLabel,
  getGenerationWindow,
  getWeekRange,
  isValidDateOnly,
  startOfMonth,
} from '@/lib/dates';

describe('phase 3 date helpers', () => {
  it('adds months clamping to the end of the target month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-12-15', 2)).toBe('2027-02-15');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
  });

  it('builds the generation window for the current and next two months', () => {
    expect(getGenerationWindow('2026-12-21')).toEqual({
      start: '2026-12-01',
      end: '2027-02-28',
    });
    expect(getGenerationWindow('2024-01-15')).toEqual({
      start: '2024-01-01',
      end: '2024-03-31',
    });
  });

  it('formats dates and periods in Spanish', () => {
    expect(formatLongDateWithYear('2026-12-21')).toBe('lunes, 21 de diciembre de 2026');
    expect(formatDayMonth('2026-12-21')).toBe('21 de diciembre');
    expect(formatDayMonthWithYear('2026-12-21')).toBe('21 de diciembre de 2026');
    expect(formatMonthYearLabel('2026-12-21')).toBe('Diciembre de 2026');
    expect(formatWeekRangeLabel('2026-12-21', '2026-12-27')).toBe(
      '21 – 27 de diciembre de 2026',
    );
    expect(formatWeekRangeLabel('2026-12-28', '2027-01-03')).toBe(
      '28 dic 2026 – 3 ene 2027',
    );
  });

  it('validates date-only strings and month boundaries', () => {
    expect(isValidDateOnly('2026-12-21')).toBe(true);
    expect(isValidDateOnly('2026-02-30')).toBe(false);
    expect(isValidDateOnly('21/12/2026')).toBe(false);
    expect(startOfMonth('2026-12-21')).toBe('2026-12-01');
    expect(endOfMonth('2024-02-10')).toBe('2024-02-29');
    expect(getWeekRange('2026-12-23')).toEqual({
      start: '2026-12-21',
      end: '2026-12-27',
    });
  });
});

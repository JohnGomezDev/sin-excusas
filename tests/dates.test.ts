import {
  buildMonthGrid,
  buildWeekDays,
  daysBetween,
  formatLongDate,
  formatShortDate,
  formatWeekday,
  getBusinessDate,
  getMonthRange,
  getWeekRange,
  HOUSEHOLD_TIMEZONE,
  isPastDate,
  isToday,
  parseDateOnly,
  toDateOnly,
} from '@/lib/dates';

describe('business dates in America/Bogota', () => {
  it('uses America/Bogota as the default household timezone', () => {
    expect(HOUSEHOLD_TIMEZONE).toBe('America/Bogota');
  });

  it('handles the Bogotá midnight boundary', () => {
    expect(getBusinessDate(HOUSEHOLD_TIMEZONE, new Date('2026-01-01T04:30:00Z'))).toBe(
      '2025-12-31',
    );
    expect(getBusinessDate(HOUSEHOLD_TIMEZONE, new Date('2026-01-01T05:00:00Z'))).toBe(
      '2026-01-01',
    );
  });

  it('converts timestamps and date-only values', () => {
    expect(toDateOnly(new Date('2026-01-01T04:30:00Z'))).toBe('2025-12-31');
    expect(toDateOnly('2026-01-01T05:00:00Z')).toBe('2026-01-01');
    expect(toDateOnly('2026-03-15')).toBe('2026-03-15');
    expect(toDateOnly('2026-03-15')).toBe(toDateOnly(parseDateOnly('2026-03-15')));
  });

  it('builds Monday-to-Sunday week ranges', () => {
    expect(getWeekRange('2026-12-21')).toEqual({ start: '2026-12-21', end: '2026-12-27' });
    expect(getWeekRange('2026-12-23')).toEqual({ start: '2026-12-21', end: '2026-12-27' });
    expect(getWeekRange('2026-12-27')).toEqual({ start: '2026-12-21', end: '2026-12-27' });
    expect(getWeekRange('2026-12-28')).toEqual({ start: '2026-12-28', end: '2027-01-03' });
  });

  it('builds week days starting on Monday', () => {
    expect(buildWeekDays('2026-12-23')).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
    ]);
  });

  it('builds month ranges including leap years', () => {
    expect(getMonthRange('2026-02-15')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(getMonthRange('2024-02-10')).toEqual({ start: '2024-02-01', end: '2024-02-29' });
    expect(getMonthRange('2026-12-31')).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('builds a 42-cell month grid with adjacent days around the month', () => {
    const grid = buildMonthGrid('2026-12-15');
    expect(grid).toHaveLength(42);
    expect(grid[0]).toEqual({ date: '2026-11-30', isCurrentMonth: false });
    expect(grid[1]).toEqual({ date: '2026-12-01', isCurrentMonth: true });
    expect(grid[31]).toEqual({ date: '2026-12-31', isCurrentMonth: true });
    expect(grid[32]).toEqual({ date: '2027-01-01', isCurrentMonth: false });
    expect(grid[41]).toEqual({ date: '2027-01-10', isCurrentMonth: false });
    expect(grid.filter((cell) => cell.isCurrentMonth)).toHaveLength(31);
  });

  it('formats dates in Spanish', () => {
    expect(formatLongDate('2026-12-21')).toBe('lunes, 21 de diciembre');
    expect(formatShortDate('2026-12-21')).toBe('21 dic');
    expect(formatWeekday('2026-12-21')).toBe('Lunes');
  });

  it('compares date-only values against the business date', () => {
    expect(isPastDate('2025-12-31', '2026-01-01')).toBe(true);
    expect(isPastDate('2026-01-01', '2026-01-01')).toBe(false);
    expect(isToday('2026-01-01', '2026-01-01')).toBe(true);
    expect(isToday('2026-01-02', '2026-01-01')).toBe(false);
  });

  it('computes day differences without timezone drift', () => {
    expect(daysBetween('2026-01-01', '2026-01-01')).toBe(0);
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
  });

  it('rejects malformed date-only values', () => {
    expect(() => parseDateOnly('2026-02-30')).toThrow(RangeError);
    expect(() => parseDateOnly('21/12/2026')).toThrow(RangeError);
  });
});

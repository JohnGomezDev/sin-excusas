import { formatInTimeZone } from 'date-fns-tz';
import { es as esLocale } from 'date-fns/locale';
import type { DateOnly, DateRange, MonthGridCell } from '@/types/date.types';

export const HOUSEHOLD_TIMEZONE = 'America/Bogota';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function parseParts(value: DateOnly): { year: number; month: number; day: number } {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    throw new RangeError(`Invalid date-only value: ${value}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new RangeError(`Invalid date-only value: ${value}`);
  }
  return { year, month, day };
}

function formatParts(year: number, month: number, day: number): DateOnly {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dateOnlyToUtcDate(value: DateOnly): Date {
  const { year, month, day } = parseParts(value);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function addDaysToDateOnly(value: DateOnly, amount: number): DateOnly {
  const { year, month, day } = parseParts(value);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return formatParts(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function formatDateOnly(value: DateOnly, pattern: string): string {
  return formatInTimeZone(dateOnlyToUtcDate(value), 'UTC', pattern, { locale: esLocale });
}

export function getBusinessDate(
  timeZone: string = HOUSEHOLD_TIMEZONE,
  now: Date = new Date(),
): DateOnly {
  return formatInTimeZone(now, timeZone, 'yyyy-MM-dd');
}

export function toDateOnly(
  value: Date | string,
  timeZone: string = HOUSEHOLD_TIMEZONE,
): DateOnly {
  if (typeof value === 'string') {
    if (DATE_ONLY_PATTERN.test(value)) {
      parseParts(value);
      return value;
    }
    return formatInTimeZone(new Date(value), timeZone, 'yyyy-MM-dd');
  }
  return formatInTimeZone(value, timeZone, 'yyyy-MM-dd');
}

export function parseDateOnly(value: DateOnly): Date {
  const { year, month, day } = parseParts(value);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

export function formatLongDate(value: DateOnly): string {
  return formatDateOnly(value, "EEEE, d 'de' MMMM");
}

export function formatShortDate(value: DateOnly): string {
  return formatDateOnly(value, "d MMM");
}

export function formatWeekday(value: DateOnly): string {
  const weekday = formatDateOnly(value, 'EEEE');
  return weekday.charAt(0).toUpperCase() + weekday.slice(1);
}

export function getWeekRange(value: DateOnly): DateRange {
  const { year, month, day } = parseParts(value);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const offsetFromMonday = (dayOfWeek + 6) % 7;
  const start = addDaysToDateOnly(value, -offsetFromMonday);
  const end = addDaysToDateOnly(start, 6);
  return { start, end };
}

export function getMonthRange(value: DateOnly): DateRange {
  const { year, month } = parseParts(value);
  const start = formatParts(year, month, 1);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = formatParts(year, month, lastDay);
  return { start, end };
}

export function buildWeekDays(value: DateOnly): DateOnly[] {
  const { start } = getWeekRange(value);
  return Array.from({ length: 7 }, (_, index) => addDaysToDateOnly(start, index));
}

export function buildMonthGrid(value: DateOnly): MonthGridCell[] {
  const { year, month } = parseParts(value);
  const firstOfMonth = formatParts(year, month, 1);
  const { start } = getWeekRange(firstOfMonth);
  const cellCount = 42;

  return Array.from({ length: cellCount }, (_, index) => {
    const date = addDaysToDateOnly(start, index);
    const parts = parseParts(date);
    return {
      date,
      isCurrentMonth: parts.year === year && parts.month === month,
    };
  });
}

export function isPastDate(value: DateOnly, businessDate: DateOnly = getBusinessDate()): boolean {
  parseParts(value);
  return value < businessDate;
}

export function isToday(value: DateOnly, businessDate: DateOnly = getBusinessDate()): boolean {
  parseParts(value);
  return value === businessDate;
}

export function daysBetween(from: DateOnly, to: DateOnly): number {
  return Math.round(
    (dateOnlyToUtcDate(to).getTime() - dateOnlyToUtcDate(from).getTime()) / MILLISECONDS_PER_DAY,
  );
}

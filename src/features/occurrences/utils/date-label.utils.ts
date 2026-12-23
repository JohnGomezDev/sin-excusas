import { daysBetween, formatLongDate } from '@/lib/dates';
import { es, formatMessage } from '@/i18n/es';
import type { DateOnly } from '@/types/date.types';

export function formatDayHeading(date: DateOnly, businessDate: DateOnly): string {
  const diff = daysBetween(businessDate, date);
  const base = formatLongDate(date);
  if (diff === 0) {
    return `${es.calendar.dayDetail.today} · ${base}`;
  }
  if (diff === 1) {
    return `${es.calendar.dayDetail.tomorrow} · ${base}`;
  }
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function formatTaskSwapLabel(taskName: string, date: DateOnly): string {
  return formatMessage(es.today.swapActionA11y, {
    task: taskName,
    date: formatLongDate(date),
  });
}

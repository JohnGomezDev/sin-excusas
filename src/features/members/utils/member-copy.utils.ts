import { formatShortDateWithYear } from '@/lib/dates';
import { getErrorDisplayMessage, normalizeError } from '@/lib/errors';
import { es, formatMessage } from '@/i18n/es';
import type {
  MemberDetails,
  ReminderHourOption,
} from '@/features/members/types/member.types';

export function formatReminderHour(hour: number): string {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    return '—';
  }
  if (hour === 0) {
    return '12:00 a. m.';
  }
  if (hour < 12) {
    return `${hour}:00 a. m.`;
  }
  if (hour === 12) {
    return '12:00 m.';
  }
  return `${hour - 12}:00 p. m.`;
}

export function getReminderHourOptions(): ReminderHourOption[] {
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatReminderHour(hour),
  }));
}

export function getRoleLabel(role: string): string {
  return role === 'admin' ? es.common.role.admin : es.common.role.member;
}

export function getMemberDisplayName(member: MemberDetails): string {
  const name = member.full_name?.trim();
  if (name) {
    return name;
  }
  const email = member.email?.trim();
  if (email) {
    return email;
  }
  return es.settings.nameFallback;
}

export function formatExpulsionConflictDetails(details?: string | null): string {
  if (!details) {
    return '';
  }
  const pattern = /([^,()]+?)\s*\((\d{4}-\d{2}-\d{2})\)/g;
  const formatted: string[] = [];
  let match = pattern.exec(details);
  while (match) {
    const taskName = match[1].trim();
    const date = match[2];
    formatted.push(`${taskName} (${formatShortDateWithYear(date)})`);
    match = pattern.exec(details);
  }
  return formatted.length > 0 ? formatted.join(', ') : details;
}

export function getMemberErrorMessage(error: unknown): string {
  const normalized = normalizeError(error);
  if (normalized.code === 'EXPULSION_CONFLICT') {
    return formatMessage(es.errors.codes.EXPULSION_CONFLICT, {
      details: formatExpulsionConflictDetails(normalized.details),
    });
  }
  return getErrorDisplayMessage(error);
}

export function buildInviteShareMessage(code: string): string {
  return formatMessage(es.members.shareMessage, { code });
}

import { formatDayMonthWithYear, formatLongDateWithYear } from '@/lib/dates';
import { es, formatMessage, formatPlural } from '@/i18n/es';
import type { DateOnly } from '@/types/date.types';
import type {
  SwapDatePair,
  SwapDescriptionParams,
  SwapParty,
  SwapProfileSummary,
  SwapRequestWithDetails,
  SwapStatusPresentation,
} from '@/features/swaps/types/swap.types';

export function getSwapStatusPresentation(status: string): SwapStatusPresentation {
  switch (status) {
    case 'accepted':
      return {
        label: es.common.status.accepted,
        tone: 'success',
        icon: 'checkmark-circle-outline',
      };
    case 'rejected':
      return {
        label: es.common.status.rejected,
        tone: 'danger',
        icon: 'close-circle-outline',
      };
    case 'canceled':
      return {
        label: es.common.status.canceled,
        tone: 'canceled',
        icon: 'ban-outline',
      };
    case 'expired':
      return {
        label: es.common.status.expired,
        tone: 'warning',
        icon: 'alert-circle-outline',
      };
    default:
      return {
        label: es.common.status.pending,
        tone: 'pending',
        icon: 'time-outline',
      };
  }
}

export function getSwapParty(
  request: SwapRequestWithDetails,
  userId: string | null,
): SwapParty {
  if (!userId) {
    return 'none';
  }
  if (request.target_user_id === userId) {
    return 'target';
  }
  if (request.requested_by === userId) {
    return 'requester';
  }
  return 'none';
}

export function getSwapOtherProfile(
  request: SwapRequestWithDetails,
  userId: string | null,
): SwapProfileSummary {
  const party = getSwapParty(request, userId);
  if (party === 'requester') {
    return request.target;
  }
  return request.requester;
}

export function getSwapDatesForUser(
  request: SwapRequestWithDetails,
  userId: string | null,
): SwapDatePair {
  const party = getSwapParty(request, userId);
  if (party === 'target') {
    return {
      myDate: request.target_date,
      otherDate: request.requester_date,
    };
  }
  return {
    myDate: request.requester_date,
    otherDate: request.target_date,
  };
}

export function buildSwapDescription({
  taskName,
  myDate,
  otherDate,
  otherName,
}: SwapDescriptionParams): string {
  return formatMessage(es.swaps.detail.description, {
    task: taskName,
    myDate: formatDayMonthWithYear(myDate),
    otherDate: formatDayMonthWithYear(otherDate),
    otherName,
  });
}

export function formatSwapLongDate(date: DateOnly): string {
  return formatLongDateWithYear(date);
}

export function formatSwapDate(date: DateOnly): string {
  return formatDayMonthWithYear(date);
}

export function getSwapExpiredReasonMessage(reason: string | null): string {
  if (!reason) {
    return es.swaps.detail.expiredDescription;
  }
  const reasons = es.swaps.detail.expiredReasons as Record<string, string>;
  return reasons[reason] ?? es.swaps.detail.expiredDescription;
}

export function formatRelativeCreatedAt(isoDate: string, now: Date = new Date()): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) {
    return es.swaps.relative.justNow;
  }
  const diffSeconds = Math.max(0, Math.floor((now.getTime() - timestamp) / 1000));
  if (diffSeconds < 60) {
    return es.swaps.relative.justNow;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return formatMessage(es.swaps.relative.minutes, { count: diffMinutes });
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return formatMessage(es.swaps.relative.hours, { count: diffHours });
  }
  const diffDays = Math.floor(diffHours / 24);
  return formatPlural(
    diffDays,
    es.swaps.relative.day,
    es.swaps.relative.days,
  );
}

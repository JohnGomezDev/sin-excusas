import type {
  NotificationData,
  NotificationRouteTarget,
} from '@/features/notifications/types/notification.types';

type NotificationResponseLike = {
  actionIdentifier?: string;
  notification?: {
    request?: {
      identifier?: string;
      content?: {
        data?: unknown;
      };
    };
  };
};

export function getNotificationData(raw: unknown): NotificationData {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const record = raw as Record<string, unknown>;
  return {
    type: record.type,
    swapRequestId: record.swapRequestId,
    businessDate: record.businessDate,
  };
}

export function getNotificationRoute(rawData: unknown): NotificationRouteTarget {
  const data = getNotificationData(rawData);
  if (data.type === 'daily_reminder') {
    return { kind: 'today' };
  }
  if (data.type === 'swap' && typeof data.swapRequestId === 'string') {
    const id = data.swapRequestId.trim();
    if (id.length > 0) {
      return { kind: 'swap', swapRequestId: id };
    }
  }
  return { kind: 'none' };
}

export function getNotificationResponseKey(
  response: NotificationResponseLike | null | undefined,
): string | null {
  const identifier = response?.notification?.request?.identifier;
  if (!identifier) {
    return null;
  }
  return `${identifier}:${response?.actionIdentifier ?? 'default'}`;
}

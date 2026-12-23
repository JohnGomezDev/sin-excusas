import {
  getNotificationResponseKey,
  getNotificationRoute,
} from '@/features/notifications/lib/notification-routing';

describe('notification routing helpers', () => {
  it('routes daily reminders to Today', () => {
    expect(getNotificationRoute({ type: 'daily_reminder', businessDate: '2026-12-21' })).toEqual({
      kind: 'today',
    });
  });

  it('routes swap notifications to the request detail', () => {
    expect(getNotificationRoute({ type: 'swap', swapRequestId: ' req-1 ' })).toEqual({
      kind: 'swap',
      swapRequestId: 'req-1',
    });
  });

  it('ignores malformed or unknown payloads', () => {
    expect(getNotificationRoute({ type: 'swap' })).toEqual({ kind: 'none' });
    expect(getNotificationRoute({ type: 'swap', swapRequestId: '  ' })).toEqual({
      kind: 'none',
    });
    expect(getNotificationRoute({ type: 'unknown' })).toEqual({ kind: 'none' });
    expect(getNotificationRoute(null)).toEqual({ kind: 'none' });
    expect(getNotificationRoute('daily_reminder')).toEqual({ kind: 'none' });
  });

  it('builds a stable response key to avoid double navigation', () => {
    const response = {
      actionIdentifier: 'default',
      notification: {
        request: {
          identifier: 'notif-1',
          content: { data: { type: 'daily_reminder' } },
        },
      },
    };
    expect(getNotificationResponseKey(response)).toBe('notif-1:default');
    expect(getNotificationResponseKey({})).toBeNull();
  });
});

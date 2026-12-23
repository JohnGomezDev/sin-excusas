import { useContext } from 'react';
import { NotificationContext } from '@/providers/notification-context';
import type { NotificationContextValue } from '@/features/notifications/types/notification.types';

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

import { createContext } from 'react';
import type { NotificationContextValue } from '@/features/notifications/types/notification.types';

export const NotificationContext = createContext<NotificationContextValue | null>(null);

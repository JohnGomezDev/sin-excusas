import type { Tables } from './database';

export type PushToken = Tables<'push_tokens'>;
export type NotificationLog = Tables<'notification_log'>;
export type NotificationType = NotificationLog['type'];

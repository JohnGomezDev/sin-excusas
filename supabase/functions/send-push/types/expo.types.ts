import type { NotificationChannelId } from "./notification.types.ts";

export type ExpoTicket = {
  status?: string;
  id?: string;
  message?: string;
  details?: {
    error?: string;
    errorCode?: string;
  };
};

export type ExpoPushMessage = {
  to: string;
  title: string;
  body: string;
  data: Record<string, string>;
  channelId: NotificationChannelId;
  sound: "default";
};

export type ExpoPushResult = {
  sent: number;
  deactivated: number;
};

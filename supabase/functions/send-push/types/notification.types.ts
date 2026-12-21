export type NotificationChannelId = "reminders" | "swaps";

export type SwapEvent =
  | "swap_requested"
  | "swap_accepted"
  | "swap_rejected"
  | "swap_canceled"
  | "swap_expired";

export type NotificationContent = {
  title: string;
  body: string;
  data: Record<string, string>;
};

export type SwapNotificationInput = {
  event: SwapEvent;
  taskName: string;
  requesterName: string;
  targetName: string;
  requesterDate: string;
  targetDate: string;
  swapRequestId: string;
};

export type ReminderTaskEntry = {
  name: string;
  createdAt: string;
};

export type ReminderRecipientGroup = {
  householdId: string;
  userId: string;
  businessDate: string;
  tasks: ReminderTaskEntry[];
};

export type ReminderRunResult = {
  mode: "reminder";
  households: number;
  users?: number;
  claimed?: number;
  sent: number;
  deactivated?: number;
  skipped: number;
};

export type SwapRunResult = {
  mode: "swap";
  event: SwapEvent;
  sent: number;
  deactivated: number;
  recipients: number;
};

export type ErrorResult = {
  error: string;
};

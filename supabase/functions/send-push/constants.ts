import type { SwapEvent } from "./types/notification.types.ts";

export const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
export const EXPO_BATCH_SIZE = 100;
export const INVALID_TOKEN_ERRORS = new Set([
  "DeviceNotRegistered",
  "InvalidToken",
  "MismatchedSenderId",
]);
export const SWAP_EVENTS: SwapEvent[] = [
  "swap_requested",
  "swap_accepted",
  "swap_rejected",
  "swap_canceled",
  "swap_expired",
];

export type NotificationPermissionState =
  | 'undetermined'
  | 'granted'
  | 'denied'
  | 'unavailable';

export type PushRegistrationState =
  | 'idle'
  | 'registering'
  | 'registered'
  | 'error'
  | 'unavailable';

export type NotificationData = {
  type?: unknown;
  swapRequestId?: unknown;
  businessDate?: unknown;
};

export type NotificationRouteTarget =
  | { kind: 'today' }
  | { kind: 'swap'; swapRequestId: string }
  | { kind: 'none' };

export type NotificationContextValue = {
  permissionState: NotificationPermissionState;
  canAskAgain: boolean;
  registrationState: PushRegistrationState;
  requestPermission: () => Promise<void>;
  openSystemSettings: () => Promise<void>;
  retryRegistration: () => Promise<void>;
  refreshPermissionState: () => Promise<void>;
};

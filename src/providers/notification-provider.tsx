import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { colors } from '@/constants/theme';
import { es } from '@/i18n/es';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useHousehold } from '@/features/household/hooks/use-household';
import { registerSignOutHook } from '@/features/auth/lib/sign-out-hooks';
import {
  registerPushToken,
  unregisterPushToken,
} from '@/features/notifications/api';
import { NOTIFICATION_CHANNEL_IDS } from '@/features/notifications/constants';
import {
  getNotificationResponseKey,
  getNotificationRoute,
} from '@/features/notifications/lib/notification-routing';
import { NotificationContext } from '@/providers/notification-context';
import type {
  NotificationContextValue,
  NotificationPermissionState,
  PushRegistrationState,
} from '@/features/notifications/types/notification.types';

const STORED_TOKEN_KEY = 'sinexcusas.push_token';
const AUTO_REQUEST_KEY = 'sinexcusas.notification_auto_requested';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function resolveProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as
    | { eas?: { projectId?: unknown } }
    | undefined;
  const fromExtra = extra?.eas?.projectId;
  if (typeof fromExtra === 'string' && fromExtra.trim().length > 0) {
    return fromExtra.trim();
  }
  const fromEas = Constants.easConfig?.projectId;
  if (typeof fromEas === 'string' && fromEas.trim().length > 0) {
    return fromEas.trim();
  }
  return null;
}

function mapPermissionState(
  response: Notifications.NotificationPermissionsStatus,
): NotificationPermissionState {
  if (response.granted) {
    return 'granted';
  }
  if (response.status === 'denied') {
    return 'denied';
  }
  return 'undetermined';
}

export function NotificationProvider({ children }: PropsWithChildren) {
  const { status: authStatus, user } = useAuth();
  const { status: householdStatus, household } = useHousehold();
  const userId = user?.id ?? null;
  const householdId = household?.id ?? null;
  const canUseHousehold =
    authStatus === 'authenticated' &&
    householdStatus === 'in-household' &&
    Boolean(userId && householdId);
  const isAuthLoading =
    authStatus === 'loading' ||
    (authStatus === 'authenticated' && householdStatus === 'loading');

  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>('undetermined');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [registrationState, setRegistrationState] =
    useState<PushRegistrationState>('idle');
  const [permissionLoaded, setPermissionLoaded] = useState(false);
  const [autoRequestLoaded, setAutoRequestLoaded] = useState(false);
  const [permissionExplainerUserId, setPermissionExplainerUserId] = useState<
    string | null
  >(null);

  const tokenRef = useRef<string | null>(null);
  const registeredUserIdRef = useRef<string | null>(null);
  const isRegisteringRef = useRef(false);
  const registrationStateRef = useRef<PushRegistrationState>('idle');
  const autoRequestedRef = useRef(false);
  const isRequestingPermissionRef = useRef(false);
  const canHandleResponsesRef = useRef(false);
  const navigationReadyRef = useRef(false);
  const handledResponseKeysRef = useRef<Set<string>>(new Set());

  const changeRegistrationState = useCallback((next: PushRegistrationState) => {
    registrationStateRef.current = next;
    setRegistrationState(next);
  }, []);

  useEffect(() => {
    canHandleResponsesRef.current = canUseHousehold;
    navigationReadyRef.current = !isAuthLoading;
  }, [canUseHousehold, isAuthLoading]);

  const refreshPermissionState = useCallback(async () => {
    try {
      const response = await Notifications.getPermissionsAsync();
      setPermissionState(mapPermissionState(response));
      setCanAskAgain(response.canAskAgain);
    } catch {
      // Keep the previous state if the native module is unavailable.
    } finally {
      setPermissionLoaded(true);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (isRequestingPermissionRef.current) {
      return;
    }
    isRequestingPermissionRef.current = true;
    try {
      const response = await Notifications.requestPermissionsAsync();
      setPermissionState(mapPermissionState(response));
      setCanAskAgain(response.canAskAgain);
    } catch {
      // Keep the current state if the OS prompt could not be shown.
    } finally {
      isRequestingPermissionRef.current = false;
    }
  }, []);

  const closePermissionExplainer = useCallback(() => {
    setPermissionExplainerUserId(null);
  }, []);

  const enableNotificationsFromExplainer = useCallback(() => {
    setPermissionExplainerUserId(null);
    void requestPermission();
  }, [requestPermission]);

  const registerCurrentToken = useCallback(
    async (force = false) => {
      if (!userId || !householdId || permissionState !== 'granted') {
        return;
      }
      if (!Device.isDevice) {
        changeRegistrationState('unavailable');
        return;
      }
      if (isRegisteringRef.current) {
        return;
      }
      if (
        !force &&
        registrationStateRef.current === 'registered' &&
        registeredUserIdRef.current === userId
      ) {
        return;
      }
      isRegisteringRef.current = true;
      changeRegistrationState('registering');
      try {
        const projectId = resolveProjectId();
        if (!projectId) {
          throw new Error('Missing Expo project id');
        }
        const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
        const deviceName =
          [Device.manufacturer, Device.modelName].filter(Boolean).join(' ').trim() || null;
        await registerPushToken(tokenResult.data, deviceName);
        tokenRef.current = tokenResult.data;
        registeredUserIdRef.current = userId;
        try {
          await AsyncStorage.setItem(STORED_TOKEN_KEY, tokenResult.data);
        } catch {
          // Persistence is best-effort; registration already succeeded.
        }
        changeRegistrationState('registered');
      } catch {
        changeRegistrationState('error');
      } finally {
        isRegisteringRef.current = false;
      }
    },
    [changeRegistrationState, householdId, permissionState, userId],
  );

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    void Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_IDS.reminders, {
      name: es.notifications.remindersChannel,
      description: es.notifications.remindersChannelDescription,
      importance: AndroidImportance.DEFAULT,
      lightColor: colors.primary,
    }).catch(() => {});
    void Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_IDS.swaps, {
      name: es.notifications.swapsChannel,
      description: es.notifications.swapsChannelDescription,
      importance: AndroidImportance.HIGH,
      lightColor: colors.primary,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    Notifications.getPermissionsAsync()
      .then((response) => {
        if (!cancelled) {
          setPermissionState(mapPermissionState(response));
          setCanAskAgain(response.canAskAgain);
          setPermissionLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPermissionLoaded(true);
        }
      });
    const loadStoredState = async () => {
      try {
        const entries = await AsyncStorage.multiGet([
          STORED_TOKEN_KEY,
          AUTO_REQUEST_KEY,
        ]);
        if (cancelled) {
          return;
        }
        const storedToken = entries[0]?.[1];
        if (storedToken) {
          tokenRef.current = storedToken;
        }
        autoRequestedRef.current = entries[1]?.[1] === '1';
      } catch {
        // Ignore storage failures; notifications still work without persistence.
      } finally {
        if (!cancelled) {
          setAutoRequestLoaded(true);
        }
      }
    };
    void loadStoredState();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        void refreshPermissionState();
        void registerCurrentToken(false);
      }
    });
    return () => subscription.remove();
  }, [refreshPermissionState, registerCurrentToken]);

  useEffect(() => {
    if (!canUseHousehold) {
      registeredUserIdRef.current = null;
      return;
    }
    if (permissionState === 'granted') {
      const timer = setTimeout(() => {
        void registerCurrentToken(false);
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    canUseHousehold,
    changeRegistrationState,
    permissionState,
    registerCurrentToken,
  ]);

  useEffect(() => {
    if (!permissionLoaded || !autoRequestLoaded) {
      return;
    }
    if (!canUseHousehold || !Device.isDevice) {
      return;
    }
    if (permissionState === 'granted' || !canAskAgain) {
      return;
    }
    if (autoRequestedRef.current) {
      return;
    }
    autoRequestedRef.current = true;
    void AsyncStorage.setItem(AUTO_REQUEST_KEY, '1').catch(() => {});
    setPermissionExplainerUserId(userId);
  }, [
    autoRequestLoaded,
    canAskAgain,
    canUseHousehold,
    permissionLoaded,
    permissionState,
    userId,
  ]);

  const isPermissionExplainerVisible =
    permissionExplainerUserId !== null &&
    permissionExplainerUserId === userId &&
    canUseHousehold &&
    permissionState === 'undetermined' &&
    canAskAgain;

  useEffect(() => {
    return registerSignOutHook(async () => {
      let token = tokenRef.current;
      if (!token) {
        try {
          token = await AsyncStorage.getItem(STORED_TOKEN_KEY);
        } catch {
          token = null;
        }
      }
      if (token) {
        try {
          await unregisterPushToken(token);
        } catch {
          // Sign-out must still complete if the network call fails.
        }
      }
      tokenRef.current = null;
      registeredUserIdRef.current = null;
      setPermissionExplainerUserId(null);
      try {
        await AsyncStorage.removeItem(STORED_TOKEN_KEY);
      } catch {
        // Ignore storage failures.
      }
      changeRegistrationState('idle');
    });
  }, [changeRegistrationState]);

  useEffect(() => {
    const subscription = Notifications.addPushTokenListener(() => {
      void registerCurrentToken(true);
    });
    return () => subscription.remove();
  }, [registerCurrentToken]);

  const openSystemSettings = useCallback(async () => {
    try {
      await Linking.openSettings();
    } catch {
      // Ignore failures opening system settings.
    }
  }, []);

  const retryRegistration = useCallback(async () => {
    await registerCurrentToken(true);
  }, [registerCurrentToken]);

  const handleResponse = useCallback((response: Notifications.NotificationResponse) => {
    if (!navigationReadyRef.current) {
      return;
    }
    const key = getNotificationResponseKey(response);
    if (key) {
      if (handledResponseKeysRef.current.has(key)) {
        return;
      }
      handledResponseKeysRef.current.add(key);
    }
    if (!canHandleResponsesRef.current) {
      return;
    }
    const route = getNotificationRoute(response.notification.request.content.data);
    if (route.kind === 'today') {
      router.push('/today');
    } else if (route.kind === 'swap') {
      router.push({
        pathname: '/swaps/[id]',
        params: { id: route.swapRequestId },
      });
    }
  }, []);

  useEffect(() => {
    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => subscription.remove();
  }, [handleResponse]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }
    let cancelled = false;
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!cancelled && response) {
          handleResponse(response);
          void Notifications.clearLastNotificationResponseAsync().catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [handleResponse, isAuthLoading]);

  const value = useMemo<NotificationContextValue>(
    () => ({
      permissionState,
      canAskAgain,
      registrationState: !Device.isDevice
        ? 'unavailable'
        : canUseHousehold
          ? registrationState
          : 'idle',
      requestPermission,
      openSystemSettings,
      retryRegistration,
      refreshPermissionState,
    }),
    [
      canAskAgain,
      canUseHousehold,
      openSystemSettings,
      permissionState,
      refreshPermissionState,
      registrationState,
      requestPermission,
      retryRegistration,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ModalSheet
        visible={isPermissionExplainerVisible}
        title={es.notifications.explanationTitle}
        onClose={closePermissionExplainer}
        footer={
          <>
            <Button
              title={es.notifications.notNow}
              variant="secondary"
              onPress={closePermissionExplainer}
            />
            <Button
              title={es.notifications.enable}
              icon="notifications-outline"
              onPress={enableNotificationsFromExplainer}
            />
          </>
        }
      >
        <AppText variant="body" color={colors.textSecondary}>
          {es.notifications.explanation}
        </AppText>
      </ModalSheet>
    </NotificationContext.Provider>
  );
}

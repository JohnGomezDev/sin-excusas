import { useEffect } from 'react';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { colors } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useHousehold } from '@/features/household/hooks/use-household';
import { es } from '@/i18n/es';
import { AuthProvider } from '@/providers/auth-provider';
import { HouseholdProvider } from '@/providers/household-provider';
import { NotificationProvider } from '@/providers/notification-provider';
import { QueryProvider } from '@/providers/query-provider';

export { AppErrorBoundary as ErrorBoundary } from '@/components/app-error-boundary';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { status: authStatus } = useAuth();
  const {
    status: householdStatus,
    errorMessage: householdErrorMessage,
    refresh: refreshHousehold,
  } = useHousehold();

  const isLoading =
    authStatus === 'loading' ||
    (authStatus === 'authenticated' && householdStatus === 'loading');

  useEffect(() => {
    if (!isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) {
    return <LoadingState message={es.common.loading} />;
  }

  if (authStatus === 'authenticated' && householdStatus === 'error') {
    return (
      <Screen>
        <ErrorState
          title={es.settings.householdError}
          message={householdErrorMessage ?? es.common.offline}
          onRetry={() => {
            void refreshHousehold();
          }}
        />
      </Screen>
    );
  }

  const isAuthenticated = authStatus === 'authenticated';
  const hasHousehold = householdStatus === 'in-household';

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={isAuthenticated && !hasHousehold}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={isAuthenticated && hasHousehold}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryProvider>
        <AuthProvider>
          <HouseholdProvider>
            <NotificationProvider>
              <RootNavigator />
            </NotificationProvider>
            <StatusBar style="dark" />
          </HouseholdProvider>
        </AuthProvider>
      </QueryProvider>
    </SafeAreaProvider>
  );
}

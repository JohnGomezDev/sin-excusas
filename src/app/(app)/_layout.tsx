import { Stack } from 'expo-router';
import { colors } from '@/constants/theme';
import { RealtimeProvider } from '@/providers/realtime-provider';

export { AppErrorBoundary as ErrorBoundary } from '@/components/app-error-boundary';

export default function AppLayout() {
  return (
    <RealtimeProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
      </Stack>
    </RealtimeProvider>
  );
}

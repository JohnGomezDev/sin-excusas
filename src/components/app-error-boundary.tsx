import type { ErrorBoundaryProps } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { es } from '@/i18n/es';

export function AppErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <Screen>
        <ErrorState
          message={es.common.genericError}
          onRetry={() => {
            void retry();
          }}
        />
      </Screen>
    </SafeAreaProvider>
  );
}

import { Redirect } from 'expo-router';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { es } from '@/i18n/es';

export function AuthCallbackScreen() {
  const { status, isSigningIn } = useAuth();

  if (status === 'loading' || isSigningIn) {
    return (
      <Screen>
        <LoadingState message={es.auth.login.googleLoading} />
      </Screen>
    );
  }

  if (status === 'authenticated') {
    return <Redirect href="/" />;
  }

  return <Redirect href="/login" />;
}

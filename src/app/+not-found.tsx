import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';
import { es } from '@/i18n/es';

export default function NotFoundRoute() {
  const { replace } = useRouter();

  const handleGoHome = () => {
    replace('/');
  };

  return (
    <Screen>
      <EmptyState
        icon="help-circle-outline"
        title={es.common.notFoundTitle}
        description={es.common.notFoundDescription}
        action={<Button title={es.common.goHome} onPress={handleGoHome} />}
      />
    </Screen>
  );
}

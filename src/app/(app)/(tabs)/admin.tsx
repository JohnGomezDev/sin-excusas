import { Redirect } from 'expo-router';
import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useHousehold } from '@/features/household/hooks/use-household';
import { es } from '@/i18n/es';

export default function AdminRoute() {
  const { isAdmin } = useHousehold();

  if (!isAdmin) {
    return <Redirect href="/today" />;
  }

  return <PlaceholderScreen icon="settings-outline" description={es.admin.comingSoonDescription} />;
}

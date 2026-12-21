import { PlaceholderScreen } from '@/components/placeholder-screen';
import { es } from '@/i18n/es';

export default function TodayRoute() {
  return (
    <PlaceholderScreen icon="today-outline" description={es.today.comingSoonDescription} />
  );
}

import { useLocalSearchParams } from 'expo-router';
import { DayDetailScreen } from '@/features/calendar/components/day-detail-screen';

export default function DayDetailRoute() {
  const params = useLocalSearchParams<{ date?: string | string[] }>();
  const rawDate = Array.isArray(params.date) ? params.date[0] : params.date;
  return <DayDetailScreen dateParam={rawDate ?? ''} />;
}

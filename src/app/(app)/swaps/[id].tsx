import { useLocalSearchParams } from 'expo-router';
import { SwapDetailScreen } from '@/features/swaps/components/swap-detail-screen';

export default function SwapDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; created?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const rawCreated = Array.isArray(params.created) ? params.created[0] : params.created;
  return <SwapDetailScreen requestId={rawId ?? ''} showCreatedMessage={rawCreated === '1'} />;
}

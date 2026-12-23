import { useLocalSearchParams } from 'expo-router';
import { SwapProposalScreen } from '@/features/swaps/components/swap-proposal-screen';

export default function SwapProposalRoute() {
  const params = useLocalSearchParams<{ occurrenceId?: string | string[] }>();
  const rawId = Array.isArray(params.occurrenceId)
    ? params.occurrenceId[0]
    : params.occurrenceId;
  return <SwapProposalScreen occurrenceId={rawId ?? null} />;
}

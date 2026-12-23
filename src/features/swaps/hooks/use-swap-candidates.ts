import { useQuery } from '@tanstack/react-query';
import { listSwapCandidates } from '@/features/swaps/api';
import { queryKeys } from '@/constants/query-keys';
import { useHousehold } from '@/features/household/hooks/use-household';
import type { SwapCandidate } from '@/features/swaps/types/swap.types';

export function useSwapCandidates(
  myOccurrenceId: string | null,
  targetUserId: string | null,
) {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.occurrences.swapCandidates(
      householdId ?? '',
      myOccurrenceId ?? '',
      targetUserId ?? '',
    ),
    queryFn: () =>
      myOccurrenceId && targetUserId
        ? listSwapCandidates(myOccurrenceId, targetUserId)
        : ([] as SwapCandidate[]),
    enabled: Boolean(householdId && myOccurrenceId && targetUserId),
  });
}

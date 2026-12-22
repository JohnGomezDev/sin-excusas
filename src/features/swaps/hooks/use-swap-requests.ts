import { useQuery } from '@tanstack/react-query';
import { fetchSwapRequests } from '@/features/swaps/api';
import { queryKeys } from '@/constants/query-keys';
import type { SwapRequestWithDetails } from '@/features/swaps/types/swap.types';
import { useHousehold } from '@/features/household/hooks/use-household';

export function useSwapRequests() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.swapRequests.all(householdId ?? ''),
    queryFn: () =>
      householdId ? fetchSwapRequests() : ([] as SwapRequestWithDetails[]),
    enabled: Boolean(householdId),
  });
}

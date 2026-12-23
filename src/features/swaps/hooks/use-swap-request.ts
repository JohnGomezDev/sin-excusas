import { useQuery } from '@tanstack/react-query';
import { fetchSwapRequest } from '@/features/swaps/api';
import { queryKeys } from '@/constants/query-keys';
import { useHousehold } from '@/features/household/hooks/use-household';

export function useSwapRequest(requestId: string | null) {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.swapRequests.detail(householdId ?? '', requestId ?? ''),
    queryFn: () => (requestId ? fetchSwapRequest(requestId) : null),
    enabled: Boolean(householdId && requestId),
  });
}

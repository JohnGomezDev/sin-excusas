import { useQuery } from '@tanstack/react-query';
import { fetchMyHousehold } from '@/features/household/api';
import { queryKeys } from '@/constants/query-keys';

export function useMyHousehold(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.household.mine(userId),
    queryFn: fetchMyHousehold,
    enabled: Boolean(userId),
    staleTime: 0,
    refetchInterval: 60_000,
    retry: 1,
  });
}

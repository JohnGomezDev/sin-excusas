import { useQuery } from '@tanstack/react-query';
import { fetchHouseholdMembers } from '@/features/household/api';
import { queryKeys } from '@/constants/query-keys';
import type { HouseholdMemberWithProfile } from '@/types/household.types';

export function useMembers(householdId: string | null) {
  return useQuery({
    queryKey: queryKeys.household.members(householdId ?? ''),
    queryFn: () => {
      if (!householdId) {
        return [] as HouseholdMemberWithProfile[];
      }
      return fetchHouseholdMembers(householdId);
    },
    enabled: Boolean(householdId),
  });
}

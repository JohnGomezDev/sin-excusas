import { useQuery } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { fetchMembers } from '@/features/members/api';
import { queryKeys } from '@/constants/query-keys';
import type { MemberDetails } from '@/features/members/types/member.types';

export function useMembers() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.household.members(householdId ?? ''),
    queryFn: () => (householdId ? fetchMembers() : ([] as MemberDetails[])),
    enabled: Boolean(householdId),
  });
}

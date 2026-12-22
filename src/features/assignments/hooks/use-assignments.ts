import { useQuery } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { fetchAssignments } from '@/features/assignments/api';
import { queryKeys } from '@/constants/query-keys';
import type { AssignmentWithDetails } from '@/features/assignments/types/assignment.types';

export function useAssignments() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.assignments.list(householdId ?? ''),
    queryFn: () => (householdId ? fetchAssignments() : ([] as AssignmentWithDetails[])),
    enabled: Boolean(householdId),
  });
}

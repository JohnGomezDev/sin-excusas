import { useQuery } from '@tanstack/react-query';
import { fetchMyOverdueOccurrences } from '@/features/occurrences/api';
import { queryKeys } from '@/constants/query-keys';
import type { OccurrenceWithTask } from '@/features/occurrences/types/occurrence.types';

export function useMyOverdue(
  householdId: string | null,
  userId: string | null,
  beforeDate: string,
  limit = 10,
) {
  return useQuery({
    queryKey: queryKeys.occurrences.mine(householdId ?? '', userId ?? '', undefined, beforeDate),
    queryFn: () => {
      if (!householdId || !userId) {
        return [] as OccurrenceWithTask[];
      }
      return fetchMyOverdueOccurrences(householdId, userId, beforeDate, limit);
    },
    enabled: Boolean(householdId && userId && beforeDate),
  });
}

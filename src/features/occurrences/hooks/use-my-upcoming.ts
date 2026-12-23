import { useQuery } from '@tanstack/react-query';
import { fetchMyUpcomingOccurrences } from '@/features/occurrences/api';
import { addDays } from '@/lib/dates';
import { queryKeys } from '@/constants/query-keys';
import type { OccurrenceWithTask } from '@/features/occurrences/types/occurrence.types';

export function useMyUpcoming(
  householdId: string | null,
  userId: string | null,
  fromDate: string,
  days = 7,
) {
  const toDate = addDays(fromDate, days - 1);
  return useQuery({
    queryKey: queryKeys.occurrences.mine(householdId ?? '', userId ?? '', fromDate, toDate),
    queryFn: () => {
      if (!householdId || !userId) {
        return [] as OccurrenceWithTask[];
      }
      return fetchMyUpcomingOccurrences(householdId, userId, fromDate, days);
    },
    enabled: Boolean(householdId && userId && fromDate),
  });
}

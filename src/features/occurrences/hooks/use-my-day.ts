import { useQuery } from '@tanstack/react-query';
import { fetchMyOccurrencesForDate } from '@/features/occurrences/api';
import { queryKeys } from '@/constants/query-keys';
import type { OccurrenceWithTask } from '@/features/occurrences/types/occurrence.types';

export function useMyDay(householdId: string | null, userId: string | null, date: string) {
  return useQuery({
    queryKey: queryKeys.occurrences.mine(householdId ?? '', userId ?? '', date, date),
    queryFn: () => {
      if (!householdId || !userId) {
        return [] as OccurrenceWithTask[];
      }
      return fetchMyOccurrencesForDate(householdId, userId, date);
    },
    enabled: Boolean(householdId && userId && date),
  });
}

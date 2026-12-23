import { useQuery } from '@tanstack/react-query';
import { fetchHouseholdOccurrences } from '@/features/calendar/api';
import { queryKeys } from '@/constants/query-keys';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

export function useHouseholdOccurrences(
  householdId: string | null,
  fromDate: string | null,
  toDate: string | null,
) {
  return useQuery({
    queryKey: queryKeys.occurrences.byRange(householdId ?? '', fromDate ?? '', toDate ?? ''),
    queryFn: () => {
      if (!fromDate || !toDate) {
        return [] as HouseholdOccurrence[];
      }
      return fetchHouseholdOccurrences(fromDate, toDate);
    },
    enabled: Boolean(householdId && fromDate && toDate),
  });
}

import { useQuery } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { fetchHistoryOccurrences } from '@/features/history/api';
import { queryKeys } from '@/constants/query-keys';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

export function useHouseholdHistoryDetail(
  fromDate: string | null,
  toDate: string | null,
) {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.history.byRange(householdId ?? '', fromDate ?? '', toDate ?? ''),
    queryFn: () =>
      fromDate && toDate
        ? fetchHistoryOccurrences(fromDate, toDate)
        : ([] as HouseholdOccurrence[]),
    enabled: Boolean(householdId && fromDate && toDate),
  });
}

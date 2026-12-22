import { useQuery } from '@tanstack/react-query';
import { fetchOccurrenceById } from '@/features/occurrences/api';
import { queryKeys } from '@/constants/query-keys';
import { useHousehold } from '@/features/household/hooks/use-household';

export function useOccurrenceDetail(occurrenceId: string | null) {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.occurrences.byId(householdId ?? '', occurrenceId ?? ''),
    queryFn: () => (occurrenceId ? fetchOccurrenceById(occurrenceId) : null),
    enabled: Boolean(householdId && occurrenceId),
  });
}

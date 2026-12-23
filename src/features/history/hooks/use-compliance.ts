import { useQuery } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { fetchCompliance } from '@/features/history/api';
import { queryKeys } from '@/constants/query-keys';
import type { ComplianceMetric } from '@/types/compliance.types';

export function useCompliance(fromDate: string | null, toDate: string | null) {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.compliance.byRange(
      householdId ?? '',
      fromDate ?? '',
      toDate ?? '',
    ),
    queryFn: () =>
      fromDate && toDate ? fetchCompliance(fromDate, toDate) : ([] as ComplianceMetric[]),
    enabled: Boolean(householdId && fromDate && toDate),
  });
}

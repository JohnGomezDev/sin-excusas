import { useQuery } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { fetchTasks } from '@/features/tasks/api';
import { queryKeys } from '@/constants/query-keys';
import type { TaskWithUsage } from '@/features/tasks/types/task.types';

export function useTasks() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;

  return useQuery({
    queryKey: queryKeys.tasks.list(householdId ?? ''),
    queryFn: () => (householdId ? fetchTasks() : ([] as TaskWithUsage[])),
    enabled: Boolean(householdId),
  });
}

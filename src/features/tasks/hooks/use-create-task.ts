import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { createTask } from '@/features/tasks/api';
import { normalizeTaskName } from '@/features/tasks/lib/task-validation';
import { invalidateTaskViews } from '@/lib/query-invalidation';

export function useCreateTask() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => createTask(normalizeTaskName(name)),
    onSuccess: async () => {
      if (householdId) {
        await invalidateTaskViews(queryClient, householdId);
      }
    },
  });
}

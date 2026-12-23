import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { deleteTask } from '@/features/tasks/api';
import { invalidateTaskViews } from '@/lib/query-invalidation';

export function useDeleteTask() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => deleteTask(taskId),
    onSuccess: async () => {
      if (householdId) {
        await invalidateTaskViews(queryClient, householdId);
      }
    },
  });
}

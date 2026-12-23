import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { renameTask } from '@/features/tasks/api';
import { normalizeTaskName } from '@/features/tasks/lib/task-validation';
import { invalidateTaskViews } from '@/lib/query-invalidation';

type RenameTaskInput = {
  taskId: string;
  name: string;
};

export function useRenameTask() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, name }: RenameTaskInput) =>
      renameTask(taskId, normalizeTaskName(name)),
    onSuccess: async () => {
      if (householdId) {
        await invalidateTaskViews(queryClient, householdId);
      }
    },
  });
}

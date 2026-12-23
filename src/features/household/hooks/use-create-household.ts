import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createHousehold } from '@/features/household/api';
import { normalizeHouseholdName } from '@/features/household/lib/invite-code';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { queryKeys } from '@/constants/query-keys';

export function useCreateHousehold() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (name: string) => createHousehold(normalizeHouseholdName(name)),
    onSuccess: async (household) => {
      if (user) {
        queryClient.setQueryData(queryKeys.household.mine(user.id), household);
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.household.root });
    },
  });
}

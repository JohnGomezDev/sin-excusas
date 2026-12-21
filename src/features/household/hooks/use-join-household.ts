import { useMutation, useQueryClient } from '@tanstack/react-query';
import { joinHousehold } from '@/features/household/api';
import { normalizeInviteCode } from '@/features/household/lib/invite-code';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { queryKeys } from '@/constants/query-keys';

export function useJoinHousehold() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: (code: string) => joinHousehold(normalizeInviteCode(code)),
    onSuccess: async (household) => {
      if (user) {
        queryClient.setQueryData(queryKeys.household.mine(user.id), household);
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.household.root });
    },
  });
}

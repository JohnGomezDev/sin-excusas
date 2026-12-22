import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useHousehold } from '@/features/household/hooks/use-household';
import {
  expelMember,
  regenerateInviteCode,
  setReminderHour,
} from '@/features/members/api';
import { queryKeys } from '@/constants/query-keys';
import { invalidateMemberViews } from '@/lib/query-invalidation';

export function useRegenerateInviteCode() {
  const { user } = useAuth();
  const { household } = useHousehold();
  const userId = user?.id ?? null;
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: regenerateInviteCode,
    onSuccess: async () => {
      if (userId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.household.mine(userId) });
      }
      if (householdId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.household.scope(householdId),
        });
      }
    },
  });
}

export function useExpelMember() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => expelMember(userId),
    onSuccess: async () => {
      if (householdId) {
        await invalidateMemberViews(queryClient, householdId);
      }
    },
  });
}

export function useSetReminderHour() {
  const { user } = useAuth();
  const { household } = useHousehold();
  const userId = user?.id ?? null;
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (hour: number) => setReminderHour(hour),
    onSuccess: async () => {
      if (userId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.household.mine(userId) });
      }
      if (householdId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.household.scope(householdId),
        });
      }
    },
  });
}

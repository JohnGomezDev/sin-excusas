import { useEffect, type PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useHousehold } from '@/features/household/hooks/use-household';
import { queryKeys } from '@/constants/query-keys';
import { supabase } from '@/lib/supabase';

const INVALIDATION_DELAY_MS = 150;

export function RealtimeProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!householdId || !userId) {
      return;
    }

    let needsScopeInvalidation = false;
    let needsContextInvalidation = false;
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const flush = () => {
      flushTimer = null;
      if (needsScopeInvalidation) {
        needsScopeInvalidation = false;
        void queryClient.invalidateQueries({ queryKey: queryKeys.household.scope(householdId) });
      }
      if (needsContextInvalidation) {
        needsContextInvalidation = false;
        void queryClient.invalidateQueries({ queryKey: queryKeys.household.mine(userId) });
      }
    };

    const scheduleInvalidation = (table: string) => {
      needsScopeInvalidation = true;
      if (table === 'households' || table === 'household_members') {
        needsContextInvalidation = true;
      }
      if (flushTimer === null) {
        flushTimer = setTimeout(flush, INVALIDATION_DELAY_MS);
      }
    };

    const householdFilter = `household_id=eq.${householdId}`;
    const channel = supabase
      .channel(`household-realtime-${householdId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'household_members', filter: householdFilter },
        () => scheduleInvalidation('household_members'),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'household_members',
          filter: `user_id=eq.${userId}`,
        },
        () => scheduleInvalidation('household_members'),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'households', filter: `id=eq.${householdId}` },
        () => scheduleInvalidation('households'),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: householdFilter },
        () => scheduleInvalidation('tasks'),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'assignments', filter: householdFilter },
        () => scheduleInvalidation('assignments'),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'occurrences', filter: householdFilter },
        () => scheduleInvalidation('occurrences'),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'swap_requests', filter: householdFilter },
        () => scheduleInvalidation('swap_requests'),
      )
      .subscribe();

    return () => {
      if (flushTimer !== null) {
        clearTimeout(flushTimer);
      }
      void supabase.removeChannel(channel);
    };
  }, [householdId, queryClient, userId]);

  return children;
}

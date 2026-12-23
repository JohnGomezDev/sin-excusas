import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  type PropsWithChildren,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useMyHousehold } from '@/features/household/hooks/use-my-household';
import { getErrorDisplayMessage } from '@/lib/errors';
import { queryKeys } from '@/constants/query-keys';
import type {
  HouseholdContextValue,
  HouseholdStatus,
  MemberRole,
} from '@/types/household.types';

export const HouseholdContext = createContext<HouseholdContextValue | null>(null);

export function HouseholdProvider({ children }: PropsWithChildren) {
  const { status: authStatus, user } = useAuth();
  const queryClient = useQueryClient();
  const { data, error, isError, isLoading, refetch } = useMyHousehold(user?.id ?? null);
  const previousHouseholdIdRef = useRef<string | null>(null);
  const currentHouseholdId = data?.id ?? null;

  useEffect(() => {
    const previousHouseholdId = previousHouseholdIdRef.current;
    if (previousHouseholdId && previousHouseholdId !== currentHouseholdId) {
      queryClient.removeQueries({ queryKey: queryKeys.household.scope(previousHouseholdId) });
    }
    previousHouseholdIdRef.current = currentHouseholdId;
  }, [currentHouseholdId, queryClient]);

  const refresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  let status: HouseholdStatus;
  if (authStatus === 'loading') {
    status = 'loading';
  } else if (!user) {
    status = 'no-household';
  } else if (isLoading && !data) {
    status = 'loading';
  } else if (isError && !data) {
    status = 'error';
  } else if (!data) {
    status = 'no-household';
  } else {
    status = 'in-household';
  }

  const role: MemberRole | null =
    data?.role === 'admin' ? 'admin' : data?.role === 'member' ? 'member' : null;

  const value: HouseholdContextValue = {
    status,
    household: data ?? null,
    membership: data && role ? { householdId: data.id, role } : null,
    role,
    isAdmin: role === 'admin',
    errorMessage: isError ? getErrorDisplayMessage(error) : null,
    refresh,
  };

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}

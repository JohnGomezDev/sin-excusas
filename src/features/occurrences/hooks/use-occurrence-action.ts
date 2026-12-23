import { useCallback, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { invalidateOccurrenceViews } from '@/lib/query-invalidation';
import { getErrorDisplayMessage } from '@/lib/errors';
import type { Occurrence } from '@/types/occurrence.types';

type OccurrenceActionState = {
  run: (occurrenceId: string) => Promise<Occurrence | null>;
  isPending: (occurrenceId: string) => boolean;
  errorMessage: string | null;
  clearError: () => void;
};

export function useOccurrenceAction(
  mutationFn: (occurrenceId: string) => Promise<Occurrence>,
): OccurrenceActionState {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();
  const inFlightRef = useRef<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { mutateAsync } = useMutation({ mutationFn });

  const run = useCallback(
    async (occurrenceId: string): Promise<Occurrence | null> => {
      if (inFlightRef.current.has(occurrenceId)) {
        return null;
      }
      inFlightRef.current.add(occurrenceId);
      setPendingIds(new Set(inFlightRef.current));
      setErrorMessage(null);
      try {
        const result = await mutateAsync(occurrenceId);
        if (householdId) {
          await invalidateOccurrenceViews(queryClient, householdId);
        }
        return result;
      } catch (error) {
        setErrorMessage(getErrorDisplayMessage(error));
        if (householdId) {
          await invalidateOccurrenceViews(queryClient, householdId);
        }
        return null;
      } finally {
        inFlightRef.current.delete(occurrenceId);
        setPendingIds(new Set(inFlightRef.current));
      }
    },
    [householdId, mutateAsync, queryClient],
  );

  const isPending = useCallback(
    (occurrenceId: string) => pendingIds.has(occurrenceId),
    [pendingIds],
  );

  const clearError = useCallback(() => setErrorMessage(null), []);

  return { run, isPending, errorMessage, clearError };
}

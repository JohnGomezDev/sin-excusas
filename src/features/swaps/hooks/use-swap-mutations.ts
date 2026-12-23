import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import { cancelSwap, proposeSwap, respondToSwap } from '@/features/swaps/api';
import { invalidateSwapViews } from '@/lib/query-invalidation';

type ProposeSwapInput = {
  myOccurrenceId: string;
  targetOccurrenceId: string;
};

type RespondToSwapInput = {
  requestId: string;
  accept: boolean;
};

function useSwapInvalidation() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();
  return async () => {
    if (householdId) {
      await invalidateSwapViews(queryClient, householdId);
    }
  };
}

export function useProposeSwap() {
  const invalidate = useSwapInvalidation();
  return useMutation({
    mutationFn: (input: ProposeSwapInput) =>
      proposeSwap(input.myOccurrenceId, input.targetOccurrenceId),
    onSuccess: invalidate,
  });
}

export function useRespondToSwap() {
  const invalidate = useSwapInvalidation();
  return useMutation({
    mutationFn: (input: RespondToSwapInput) =>
      respondToSwap(input.requestId, input.accept),
    onSuccess: invalidate,
  });
}

export function useCancelSwap() {
  const invalidate = useSwapInvalidation();
  return useMutation({
    mutationFn: (requestId: string) => cancelSwap(requestId),
    onSuccess: invalidate,
  });
}

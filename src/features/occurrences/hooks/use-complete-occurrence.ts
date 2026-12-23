import { completeOccurrence } from '@/features/occurrences/api';
import { useOccurrenceAction } from '@/features/occurrences/hooks/use-occurrence-action';
import type { CompleteOccurrenceHook } from '@/features/occurrences/types/occurrence.types';

export function useCompleteOccurrence(): CompleteOccurrenceHook {
  const { run, isPending, errorMessage, clearError } = useOccurrenceAction(completeOccurrence);
  return { complete: run, isPending, errorMessage, clearError };
}

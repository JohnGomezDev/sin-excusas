import { uncompleteOccurrence } from '@/features/occurrences/api';
import { useOccurrenceAction } from '@/features/occurrences/hooks/use-occurrence-action';
import type { UncompleteOccurrenceHook } from '@/features/occurrences/types/occurrence.types';

export function useUncompleteOccurrence(): UncompleteOccurrenceHook {
  const { run, isPending, errorMessage, clearError } = useOccurrenceAction(uncompleteOccurrence);
  return { uncomplete: run, isPending, errorMessage, clearError };
}

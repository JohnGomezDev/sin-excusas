import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/constants/query-keys';

export async function invalidateOccurrenceViews(
  queryClient: QueryClient,
  householdId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.occurrences.all(householdId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.swapRequests.all(householdId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.compliance.all(householdId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.history.all(householdId) }),
  ]);
}

export async function invalidateAssignmentViews(
  queryClient: QueryClient,
  householdId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all(householdId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(householdId) }),
    invalidateOccurrenceViews(queryClient, householdId),
  ]);
}

export async function invalidateTaskViews(
  queryClient: QueryClient,
  householdId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all(householdId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all(householdId) }),
    invalidateOccurrenceViews(queryClient, householdId),
  ]);
}

export async function invalidateSwapViews(
  queryClient: QueryClient,
  householdId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.swapRequests.all(householdId) }),
    invalidateOccurrenceViews(queryClient, householdId),
  ]);
}

export async function invalidateMemberViews(
  queryClient: QueryClient,
  householdId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.household.members(householdId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.household.scope(householdId) }),
    invalidateOccurrenceViews(queryClient, householdId),
  ]);
}

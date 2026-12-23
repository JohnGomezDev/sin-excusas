import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useHousehold } from '@/features/household/hooks/use-household';
import {
  createOneOffAssignment,
  createRecurringAssignment,
  deleteAssignment,
  deleteOccurrence,
  reassignOccurrence,
  updateAssignment,
} from '@/features/assignments/api';
import { invalidateAssignmentViews } from '@/lib/query-invalidation';
import type {
  ReassignOccurrenceInput,
  UpdateAssignmentInput,
} from '@/features/assignments/types/assignment.types';

type CreateRecurringInput = {
  taskId: string;
  assigneeId: string;
  weekday: number;
  startDate: string;
};

type CreateOneOffInput = {
  taskId: string;
  assigneeId: string;
  occurrenceDate: string;
};

function useAssignmentInvalidation() {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const queryClient = useQueryClient();
  return async () => {
    if (householdId) {
      await invalidateAssignmentViews(queryClient, householdId);
    }
  };
}

export function useCreateRecurringAssignment() {
  const invalidate = useAssignmentInvalidation();
  return useMutation({
    mutationFn: (input: CreateRecurringInput) =>
      createRecurringAssignment(
        input.taskId,
        input.assigneeId,
        input.weekday,
        input.startDate,
      ),
    onSuccess: invalidate,
  });
}

export function useCreateOneOffAssignment() {
  const invalidate = useAssignmentInvalidation();
  return useMutation({
    mutationFn: (input: CreateOneOffInput) =>
      createOneOffAssignment(input.taskId, input.assigneeId, input.occurrenceDate),
    onSuccess: invalidate,
  });
}

export function useUpdateAssignment() {
  const invalidate = useAssignmentInvalidation();
  return useMutation({
    mutationFn: (input: UpdateAssignmentInput) => updateAssignment(input),
    onSuccess: invalidate,
  });
}

export function useDeleteAssignment() {
  const invalidate = useAssignmentInvalidation();
  return useMutation({
    mutationFn: (assignmentId: string) => deleteAssignment(assignmentId),
    onSuccess: invalidate,
  });
}

export function useReassignOccurrence() {
  const invalidate = useAssignmentInvalidation();
  return useMutation({
    mutationFn: (input: ReassignOccurrenceInput) => reassignOccurrence(input),
    onSuccess: invalidate,
  });
}

export function useDeleteOccurrence() {
  const invalidate = useAssignmentInvalidation();
  return useMutation({
    mutationFn: (occurrenceId: string) => deleteOccurrence(occurrenceId),
    onSuccess: invalidate,
  });
}

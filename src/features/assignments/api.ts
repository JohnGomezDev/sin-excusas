import { supabase } from '@/lib/supabase';
import type { Assignment } from '@/types/assignment.types';
import type { Occurrence } from '@/types/occurrence.types';
import type {
  AssignmentKind,
  AssignmentWithDetails,
  ReassignOccurrenceInput,
  UpdateAssignmentInput,
} from '@/features/assignments/types/assignment.types';

const ASSIGNMENT_SELECT =
  '*, task:tasks(id, name), assignee:profiles!assignments_assignee_id_fkey(id, full_name, avatar_url)';

export async function fetchAssignments(): Promise<AssignmentWithDetails[]> {
  const { data, error } = await supabase
    .from('assignments')
    .select(ASSIGNMENT_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }
  return (data ?? []) as unknown as AssignmentWithDetails[];
}

export async function createRecurringAssignment(
  taskId: string,
  assigneeId: string,
  weekday: number,
  startDate: string,
): Promise<Assignment> {
  const { data, error } = await supabase.rpc('create_recurring_assignment', {
    p_task_id: taskId,
    p_assignee_id: assigneeId,
    p_weekday: weekday,
    p_start_date: startDate,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function createOneOffAssignment(
  taskId: string,
  assigneeId: string,
  occurrenceDate: string,
): Promise<Assignment> {
  const { data, error } = await supabase.rpc('create_one_off_assignment', {
    p_task_id: taskId,
    p_assignee_id: assigneeId,
    p_occurrence_date: occurrenceDate,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function updateAssignment(input: UpdateAssignmentInput): Promise<Assignment> {
  const base = {
    p_assignment_id: input.assignmentId,
    p_task_id: input.taskId,
    p_assignee_id: input.assigneeId,
  };
  const args =
    input.kind === 'recurring'
      ? {
          ...base,
          p_weekday: input.weekday ?? undefined,
          p_start_date: input.startDate ?? undefined,
        }
      : {
          ...base,
          p_occurrence_date: input.occurrenceDate ?? undefined,
        };
  const { data, error } = await supabase.rpc('update_assignment', args);
  if (error) {
    throw error;
  }
  return data;
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_assignment', {
    p_assignment_id: assignmentId,
  });
  if (error) {
    throw error;
  }
}

export async function reassignOccurrence({
  occurrenceId,
  newAssigneeId,
}: ReassignOccurrenceInput): Promise<Occurrence> {
  const { data, error } = await supabase.rpc('reassign_occurrence', {
    p_occurrence_id: occurrenceId,
    p_new_assignee_id: newAssigneeId,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function deleteOccurrence(occurrenceId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_occurrence', {
    p_occurrence_id: occurrenceId,
  });
  if (error) {
    throw error;
  }
}

export function isRecurringKind(kind: string): kind is Extract<AssignmentKind, 'recurring'> {
  return kind === 'recurring';
}

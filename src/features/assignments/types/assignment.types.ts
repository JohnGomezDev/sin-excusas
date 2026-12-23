import type { Assignment } from '@/types/assignment.types';
import type { DateOnly } from '@/types/date.types';

export type AssignmentTaskSummary = {
  id: string;
  name: string;
};

export type AssignmentAssigneeSummary = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

export type AssignmentWithDetails = Assignment & {
  task: AssignmentTaskSummary;
  assignee: AssignmentAssigneeSummary;
};

export type AssignmentKind = 'recurring' | 'one_off';

export type AssignmentFormValues = {
  taskId: string | null;
  assigneeId: string | null;
  kind: AssignmentKind;
  weekday: number | null;
  startDate: DateOnly | null;
  occurrenceDate: DateOnly | null;
};

export type AssignmentFormValidationIssue =
  | 'task_required'
  | 'member_required'
  | 'weekday_required'
  | 'date_required'
  | 'date_past'
  | 'date_out_of_window';

export type AssignmentFormValidationErrors = Partial<
  Record<'taskId' | 'assigneeId' | 'weekday' | 'startDate' | 'occurrenceDate', AssignmentFormValidationIssue>
>;

export type UpdateAssignmentInput = {
  assignmentId: string;
  taskId: string;
  assigneeId: string;
  kind: AssignmentKind;
  weekday: number | null;
  startDate: DateOnly | null;
  occurrenceDate: DateOnly | null;
};

export type ReassignOccurrenceInput = {
  occurrenceId: string;
  newAssigneeId: string;
};

export type WeekdayOption = {
  value: number;
  label: string;
  phrase: string;
};

export type AssignmentConflictDetails = {
  code: string;
  dates: DateOnly[];
};

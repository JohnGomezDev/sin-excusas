import type { Occurrence } from '@/types/occurrence.types';
import type { DateOnly } from '@/types/date.types';

export type OccurrenceTaskSummary = {
  id: string;
  name: string;
};

export type OccurrenceWithTask = Occurrence & {
  task: OccurrenceTaskSummary;
};

export type OccurrenceUiState = 'completed' | 'pending' | 'overdue';

export type OccurrenceDaySections = {
  pending: OccurrenceWithTask[];
  completed: OccurrenceWithTask[];
  overdue: OccurrenceWithTask[];
};

export type DateGroup<T> = {
  date: DateOnly;
  items: T[];
};

export type UpcomingOccurrenceGroup = DateGroup<OccurrenceWithTask>;

export type OccurrenceAssigneeSummary = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

export type OccurrenceDetail = Occurrence & {
  task: OccurrenceTaskSummary;
  assignee: OccurrenceAssigneeSummary;
};

export type CompleteOccurrenceHook = {
  complete: (occurrenceId: string) => Promise<Occurrence | null>;
  isPending: (occurrenceId: string) => boolean;
  errorMessage: string | null;
  clearError: () => void;
};

export type UncompleteOccurrenceHook = {
  uncomplete: (occurrenceId: string) => Promise<Occurrence | null>;
  isPending: (occurrenceId: string) => boolean;
  errorMessage: string | null;
  clearError: () => void;
};

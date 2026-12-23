import type { DateOnly } from '@/types/date.types';
import type { Occurrence } from '@/types/occurrence.types';
import type { SwapRequest } from '@/types/swap.types';
import type { BadgeTone } from '@/types/ui.types';

export type SwapProfileSummary = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

export type SwapTaskSummary = {
  id: string;
  name: string;
};

export type SwapRequestWithDetails = SwapRequest & {
  task: SwapTaskSummary;
  requester: SwapProfileSummary;
  target: SwapProfileSummary;
};

export type SwapListTab = 'received' | 'sent';

export type SwapCandidate = Occurrence;

export type SwapParty = 'requester' | 'target' | 'none';

export type SwapStatusPresentation = {
  label: string;
  tone: BadgeTone;
  icon: 'time-outline' | 'checkmark-circle-outline' | 'close-circle-outline' | 'ban-outline' | 'alert-circle-outline';
};

export type SwapDescriptionParams = {
  taskName: string;
  myDate: DateOnly;
  otherDate: DateOnly;
  otherName: string;
};

export type SwapDatePair = {
  myDate: DateOnly;
  otherDate: DateOnly;
};

export type SwapExpiredReason =
  | 'DATE_PASSED'
  | 'OCCURRENCE_COMPLETED'
  | 'OCCURRENCE_DELETED'
  | 'OCCURRENCE_REASSIGNED'
  | 'TASK_ARCHIVED'
  | 'ASSIGNMENT_UPDATED'
  | 'ASSIGNMENT_DELETED'
  | 'MEMBER_EXPELLED'
  | 'DUPLICATE_TASK'
  | 'OCCURRENCE_CHANGED'
  | 'OCCURRENCE_NOT_PENDING'
  | 'OCCURRENCE_MISSING'
  | 'MEMBER_NOT_IN_HOUSEHOLD';


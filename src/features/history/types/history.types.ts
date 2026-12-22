import type { DateOnly } from '@/types/date.types';
import type { ComplianceMetric } from '@/types/compliance.types';
import type { MemberDetails } from '@/features/members/types/member.types';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

export type HistoryPeriodMode = 'week' | 'month';

export type HistoryPeriod = {
  mode: HistoryPeriodMode;
  anchorDate: DateOnly;
  from: DateOnly;
  to: DateOnly;
};

export type ComplianceByMember = ComplianceMetric;

export type HistoryMemberSummary = {
  member: MemberDetails;
  dueCount: number;
  completedCount: number;
  missedCount: number;
  complianceRate: number;
};

export type HistoryMemberOccurrences = {
  date: DateOnly;
  occurrences: HouseholdOccurrence[];
};

export type HistoryOccurrenceStatus = 'completed' | 'pending_today' | 'overdue';

export type HistoryOccurrenceItem = {
  occurrence: HouseholdOccurrence;
  status: HistoryOccurrenceStatus;
};

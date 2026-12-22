import {
  addDays,
  addMonths,
  formatMonthYearLabel,
  formatWeekRangeLabel,
  getMonthRange,
  getWeekRange,
  startOfMonth,
} from '@/lib/dates';
import { es } from '@/i18n/es';
import type { DateOnly } from '@/types/date.types';
import type { ComplianceMetric } from '@/types/compliance.types';
import type { MemberDetails } from '@/features/members/types/member.types';
import type {
  HistoryMemberOccurrences,
  HistoryMemberSummary,
  HistoryOccurrenceStatus,
  HistoryPeriod,
  HistoryPeriodMode,
} from '@/features/history/types/history.types';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

export function buildHistoryPeriod(
  mode: HistoryPeriodMode,
  anchorDate: DateOnly,
): HistoryPeriod {
  const range = mode === 'week' ? getWeekRange(anchorDate) : getMonthRange(anchorDate);
  return {
    mode,
    anchorDate,
    from: range.start,
    to: range.end,
  };
}

export function getCurrentHistoryPeriod(
  mode: HistoryPeriodMode,
  businessDate: DateOnly,
): HistoryPeriod {
  return buildHistoryPeriod(mode, businessDate);
}

export function shiftHistoryPeriod(
  period: HistoryPeriod,
  amount: number,
): HistoryPeriod {
  const nextAnchor =
    period.mode === 'week'
      ? addDays(period.anchorDate, amount * 7)
      : addMonths(startOfMonth(period.anchorDate), amount);
  return buildHistoryPeriod(period.mode, nextAnchor);
}

export function canGoNextHistoryPeriod(
  period: HistoryPeriod,
  businessDate: DateOnly,
): boolean {
  if (period.mode === 'week') {
    const nextStart = addDays(period.from, 7);
    const currentStart = getWeekRange(businessDate).start;
    return nextStart <= currentStart;
  }
  const nextStart = startOfMonth(addMonths(startOfMonth(period.anchorDate), 1));
  const currentStart = startOfMonth(businessDate);
  return nextStart <= currentStart;
}

export function formatHistoryPeriodLabel(period: HistoryPeriod): string {
  return period.mode === 'week'
    ? formatWeekRangeLabel(period.from, period.to)
    : formatMonthYearLabel(period.from);
}

export function formatCompliancePercentage(
  complianceRate: number,
  dueCount: number,
): string {
  if (dueCount <= 0) {
    return es.history.percentageNone;
  }
  if (!Number.isFinite(complianceRate)) {
    return es.history.percentageNone;
  }
  const clamped = Math.min(1, Math.max(0, complianceRate));
  return `${Math.round(clamped * 100)} %`;
}

export function buildHistoryMemberSummaries(
  members: MemberDetails[],
  complianceRows: ComplianceMetric[],
): HistoryMemberSummary[] {
  const byUser = new Map(complianceRows.map((row) => [row.user_id, row]));
  return members.map((member) => {
    const row = byUser.get(member.user_id);
    const dueCount = Number(row?.due_count ?? 0);
    const completedCount = Number(row?.completed_count ?? 0);
    const missedCount = Number(row?.missed_count ?? 0);
    const complianceRate = dueCount === 0 ? 0 : Number(row?.compliance_rate ?? 0);
    return {
      member,
      dueCount,
      completedCount,
      missedCount,
      complianceRate,
    };
  });
}

export function getHistoryOccurrenceStatus(
  occurrence: Pick<HouseholdOccurrence, 'status' | 'occurrence_date'>,
  businessDate: DateOnly,
): HistoryOccurrenceStatus {
  if (occurrence.status === 'completed') {
    return 'completed';
  }
  if (occurrence.occurrence_date < businessDate) {
    return 'overdue';
  }
  return 'pending_today';
}

export function buildMemberHistoryOccurrences(
  occurrences: HouseholdOccurrence[],
  memberId: string,
  businessDate: DateOnly,
): HistoryMemberOccurrences[] {
  const dueOccurrences = occurrences
    .filter(
      (occurrence) =>
        occurrence.assignee_id === memberId &&
        occurrence.occurrence_date <= businessDate,
    )
    .sort((a, b) => {
      const comparison = a.occurrence_date.localeCompare(b.occurrence_date);
      if (comparison !== 0) {
        return comparison;
      }
      return a.created_at.localeCompare(b.created_at);
    });

  const groups = new Map<DateOnly, HouseholdOccurrence[]>();
  for (const occurrence of dueOccurrences) {
    const existing = groups.get(occurrence.occurrence_date);
    if (existing) {
      existing.push(occurrence);
    } else {
      groups.set(occurrence.occurrence_date, [occurrence]);
    }
  }

  return Array.from(groups.entries()).map(([date, items]) => ({
    date,
    occurrences: items,
  }));
}

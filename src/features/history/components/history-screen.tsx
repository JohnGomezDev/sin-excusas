import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Divider } from '@/components/ui/divider';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { IconButton } from '@/components/ui/icon-button';
import { LoadingState } from '@/components/ui/loading-state';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  colors,
  fontWeights,
  iconSizes,
  layout,
  spacing,
} from '@/constants/theme';
import { useCompliance } from '@/features/history/hooks/use-compliance';
import { useHouseholdHistoryDetail } from '@/features/history/hooks/use-household-history-detail';
import {
  buildHistoryMemberSummaries,
  buildHistoryPeriod,
  buildMemberHistoryOccurrences,
  canGoNextHistoryPeriod,
  formatCompliancePercentage,
  formatHistoryPeriodLabel,
  getHistoryOccurrenceStatus,
  shiftHistoryPeriod,
} from '@/features/history/lib/history-period';
import { useMembers } from '@/features/members/hooks/use-members';
import {
  getMemberDisplayName,
  getRoleLabel,
} from '@/features/members/utils/member-copy.utils';
import { useBusinessDate } from '@/hooks/use-business-date';
import { es, formatMessage } from '@/i18n/es';
import {
  formatLongDateWithYear,
  formatTimeInHousehold,
} from '@/lib/dates';
import { getErrorDisplayMessage } from '@/lib/errors';
import type { DateOnly } from '@/types/date.types';
import type { SegmentedOption } from '@/types/ui.types';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';
import type { HistoryPeriodMode } from '@/features/history/types/history.types';

const PERIOD_OPTIONS: readonly SegmentedOption<HistoryPeriodMode>[] = [
  { label: es.history.periodWeek, value: 'week' },
  { label: es.history.periodMonth, value: 'month' },
];

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

type HistoryOccurrenceBadgeProps = {
  occurrence: HouseholdOccurrence;
  businessDate: DateOnly;
};

function HistoryOccurrenceBadge({
  occurrence,
  businessDate,
}: HistoryOccurrenceBadgeProps) {
  const status = getHistoryOccurrenceStatus(occurrence, businessDate);
  if (status === 'completed') {
    return (
      <Badge
        label={es.occurrences.statusLabels.completed}
        tone="completed"
        icon="checkmark-circle-outline"
      />
    );
  }
  if (status === 'overdue') {
    return (
      <Badge
        label={es.occurrences.statusLabels.overdue}
        tone="overdue"
        icon="alert-circle-outline"
      />
    );
  }
  return (
    <Badge
      label={es.occurrences.pendingToday}
      tone="pending"
      icon="time-outline"
    />
  );
}

export function HistoryScreen() {
  const router = useRouter();
  const { businessDate } = useBusinessDate();
  const membersQuery = useMembers();

  const [mode, setMode] = useState<HistoryPeriodMode>('week');
  const [anchorDate, setAnchorDate] = useState<DateOnly>(businessDate);
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const period = useMemo(
    () => buildHistoryPeriod(mode, anchorDate),
    [anchorDate, mode],
  );
  const complianceQuery = useCompliance(period.from, period.to);
  const detailQuery = useHouseholdHistoryDetail(period.from, period.to);

  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const summaries = useMemo(
    () => buildHistoryMemberSummaries(members, complianceQuery.data ?? []),
    [complianceQuery.data, members],
  );
  const totalDue = summaries.reduce((total, summary) => total + summary.dueCount, 0);
  const canGoNext = canGoNextHistoryPeriod(period, businessDate);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        complianceQuery.refetch(),
        detailQuery.refetch(),
        membersQuery.refetch(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleModeChange = (nextMode: HistoryPeriodMode) => {
    setMode(nextMode);
    setExpandedMemberId(null);
  };

  const handlePrev = () => {
    const previous = shiftHistoryPeriod(period, -1);
    setAnchorDate(previous.anchorDate);
  };

  const handleNext = () => {
    if (!canGoNext) {
      return;
    }
    const next = shiftHistoryPeriod(period, 1);
    setAnchorDate(next.anchorDate);
  };

  const isLoading =
    (complianceQuery.isLoading && !complianceQuery.data) ||
    (membersQuery.isLoading && !membersQuery.data);
  const error =
    (complianceQuery.isError && !complianceQuery.data && complianceQuery.error) ||
    (membersQuery.isError && !membersQuery.data && membersQuery.error);

  if (isLoading) {
    return (
      <Screen>
        <LoadingState message={es.history.loading} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ErrorState
          title={es.history.errorTitle}
          message={getErrorDisplayMessage(error)}
          onRetry={() => {
            void handleRefresh();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      onRefresh={() => {
        void handleRefresh();
      }}
      refreshing={isRefreshing}
      contentContainerStyle={styles.screenContent}
    >
      <View style={styles.container}>
        <ScreenHeader title={es.history.title} onBack={() => router.back()} />

        <SegmentedControl
          options={PERIOD_OPTIONS}
          value={mode}
          onChange={handleModeChange}
        />

        <View style={styles.periodHeader}>
          <IconButton
            icon="chevron-back"
            accessibilityLabel={es.history.prevPeriod}
            onPress={handlePrev}
          />
          <AppText variant="label" align="center" style={styles.periodLabel}>
            {formatHistoryPeriodLabel(period)}
          </AppText>
          <IconButton
            icon="chevron-forward"
            accessibilityLabel={es.history.nextPeriod}
            onPress={handleNext}
            disabled={!canGoNext}
          />
        </View>

        {!canGoNext ? (
          <AppText variant="caption" color={colors.textTertiary} align="center">
            {es.history.periodAtCurrentNote}
          </AppText>
        ) : null}

        {complianceQuery.isError ? (
          <Banner
            tone="error"
            message={getErrorDisplayMessage(complianceQuery.error)}
          />
        ) : null}

        {detailQuery.isError ? (
          <View style={styles.errorBlock}>
            <Banner tone="error" message={es.history.memberLoadError} />
            <Button
              title={es.common.retry}
              variant="secondary"
              size="small"
              onPress={() => {
                void detailQuery.refetch();
              }}
            />
          </View>
        ) : null}

        <View style={styles.list}>
          {summaries.map((summary) => {
            const displayName = getMemberDisplayName(summary.member);
            const percentage = formatCompliancePercentage(
              summary.complianceRate,
              summary.dueCount,
            );
            const isExpanded = expandedMemberId === summary.member.user_id;
            const memberGroups = isExpanded
              ? buildMemberHistoryOccurrences(
                  detailQuery.data ?? [],
                  summary.member.user_id,
                  businessDate,
                )
              : [];
            return (
              <View key={summary.member.user_id} style={styles.memberBlock}>
                <Pressable
                  onPress={() =>
                    setExpandedMemberId(isExpanded ? null : summary.member.user_id)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={formatMessage(
                    isExpanded ? es.history.collapseA11y : es.history.expandA11y,
                    { name: displayName },
                  )}
                  accessibilityState={{ expanded: isExpanded }}
                  style={({ pressed }) => [pressed ? styles.pressed : null]}
                >
                  <Card style={styles.card}>
                    <View style={styles.memberHeader}>
                      <Avatar
                        uri={summary.member.avatar_url}
                        name={displayName}
                        size={spacing.xxxl}
                      />
                      <View style={styles.memberText}>
                        <AppText variant="body" style={styles.memberName}>
                          {displayName}
                        </AppText>
                        {summary.member.role === 'admin' ? (
                          <Badge
                            label={getRoleLabel(summary.member.role)}
                            tone="info"
                            icon="shield-checkmark-outline"
                          />
                        ) : null}
                      </View>
                      <AppText variant="subtitle">{percentage}</AppText>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={iconSizes.md}
                        color={colors.textTertiary}
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                      />
                    </View>

                    <ProgressBar
                      value={summary.dueCount === 0 ? 0 : summary.complianceRate}
                      tone="success"
                      accessibilityLabel={formatMessage(es.history.complianceA11y, {
                        name: displayName,
                        percentage,
                      })}
                    />
                    <View style={styles.statsRow}>
                      <AppText variant="caption" color={colors.textSecondary}>
                        {formatMessage(es.history.completedOf, {
                          completed: summary.completedCount,
                          due: summary.dueCount,
                        })}
                      </AppText>
                      <AppText variant="caption" color={colors.textSecondary}>
                        {formatMessage(es.history.missed, {
                          count: summary.missedCount,
                        })}
                      </AppText>
                    </View>
                  </Card>
                </Pressable>

                {isExpanded ? (
                  <Card style={styles.detailCard}>
                    <AppText variant="label" color={colors.textSecondary}>
                      {es.history.detailTitle}
                    </AppText>
                    <Divider />
                    {detailQuery.isLoading && !detailQuery.data ? (
                      <LoadingState message={es.common.loading} fullScreen={false} />
                    ) : memberGroups.length === 0 ? (
                      <AppText variant="body" color={colors.textSecondary}>
                        {es.history.detailEmpty}
                      </AppText>
                    ) : (
                      <View style={styles.detailGroups}>
                        {memberGroups.map((group) => (
                          <View key={group.date} style={styles.detailGroup}>
                            <AppText variant="label" color={colors.textSecondary}>
                              {capitalize(formatLongDateWithYear(group.date))}
                            </AppText>
                            {group.occurrences.map((occurrence) => (
                              <View
                                key={occurrence.id}
                                style={styles.occurrenceRow}
                              >
                                <View style={styles.occurrenceText}>
                                  <AppText variant="body">
                                    {occurrence.task.name}
                                  </AppText>
                                  {occurrence.completed_at ? (
                                    <AppText
                                      variant="caption"
                                      color={colors.textTertiary}
                                    >
                                      {formatMessage(es.history.completedAt, {
                                        time: formatTimeInHousehold(
                                          occurrence.completed_at,
                                        ),
                                      })}
                                    </AppText>
                                  ) : null}
                                </View>
                                <View style={styles.badges}>
                                  <HistoryOccurrenceBadge
                                    occurrence={occurrence}
                                    businessDate={businessDate}
                                  />
                                  {occurrence.is_from_swap ? (
                                    <Badge
                                      label={es.common.status.swapped}
                                      tone="swapped"
                                      icon="swap-horizontal-outline"
                                    />
                                  ) : null}
                                </View>
                              </View>
                            ))}
                          </View>
                        ))}
                      </View>
                    )}
                  </Card>
                ) : null}
              </View>
            );
          })}
        </View>

        {totalDue === 0 ? (
          <Card>
            <EmptyState
              icon="bar-chart-outline"
              title={es.history.emptyTitle}
              description={es.history.emptyDescription}
            />
          </Card>
        ) : null}

        <AppText variant="caption" color={colors.textTertiary}>
          {es.history.note}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingBottom: spacing.xxxl,
  },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  periodLabel: {
    flex: 1,
  },
  errorBlock: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  memberBlock: {
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberText: {
    flex: 1,
    gap: spacing.xs,
  },
  memberName: {
    fontWeight: fontWeights.semibold,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  detailCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  detailGroups: {
    gap: spacing.md,
  },
  detailGroup: {
    gap: spacing.sm,
  },
  occurrenceRow: {
    gap: spacing.xs,
  },
  occurrenceText: {
    gap: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});

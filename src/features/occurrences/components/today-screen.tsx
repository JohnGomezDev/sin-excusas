import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import {
  colors,
  fontWeights,
  iconSizes,
  layout,
  radii,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { getUserDisplayName } from '@/features/auth/utils/user-display.utils';
import { useHousehold } from '@/features/household/hooks/use-household';
import { useCompleteOccurrence } from '@/features/occurrences/hooks/use-complete-occurrence';
import { useMyDay } from '@/features/occurrences/hooks/use-my-day';
import { useMyOverdue } from '@/features/occurrences/hooks/use-my-overdue';
import { useMyUpcoming } from '@/features/occurrences/hooks/use-my-upcoming';
import { useUncompleteOccurrence } from '@/features/occurrences/hooks/use-uncomplete-occurrence';
import {
  groupUpcomingByDate,
  partitionOccurrencesByState,
} from '@/lib/occurrence-state';
import { formatDayHeading, formatTaskSwapLabel } from '@/features/occurrences/utils/date-label.utils';
import { useBusinessDate } from '@/hooks/use-business-date';
import { es, formatMessage } from '@/i18n/es';
import {
  addDays,
  formatLongDate,
  formatShortDateWithYear,
  formatTimeInHousehold,
} from '@/lib/dates';
import { getErrorDisplayMessage } from '@/lib/errors';
import type { OccurrenceWithTask } from '@/features/occurrences/types/occurrence.types';

type TaskCardProps = {
  occurrence: OccurrenceWithTask;
  isBusy: boolean;
  onComplete: () => void;
  onProposeSwap: () => void;
};

function PendingTaskCard({ occurrence, isBusy, onComplete, onProposeSwap }: TaskCardProps) {
  return (
    <Card style={styles.taskCard}>
      <View style={styles.taskRow}>
        <Pressable
          onPress={onComplete}
          disabled={isBusy}
          accessibilityRole="checkbox"
          accessibilityLabel={formatMessage(es.today.markCompleteA11y, {
            task: occurrence.task.name,
          })}
          accessibilityState={{ checked: false, disabled: isBusy, busy: isBusy }}
          style={({ pressed }) => [
            styles.checkbox,
            pressed && !isBusy ? styles.checkboxPressed : null,
          ]}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="ellipse-outline" size={iconSizes.xl} color={colors.primary} />
          )}
        </Pressable>
        <View style={styles.taskContent}>
          <AppText variant="body" style={styles.taskTitle}>
            {occurrence.task.name}
          </AppText>
          {occurrence.is_from_swap ? (
            <Badge
              label={es.common.status.swapped}
              tone="swapped"
              icon="swap-horizontal-outline"
            />
          ) : null}
        </View>
      </View>
      <Button
        title={es.today.swapAction}
        variant="ghost"
        size="small"
        icon="swap-horizontal-outline"
        accessibilityLabel={formatTaskSwapLabel(occurrence.task.name, occurrence.occurrence_date)}
        onPress={onProposeSwap}
        style={styles.swapButton}
      />
    </Card>
  );
}

type CompletedTaskCardProps = {
  occurrence: OccurrenceWithTask;
  isBusy: boolean;
  onUncomplete: () => void;
};

function CompletedTaskCard({ occurrence, isBusy, onUncomplete }: CompletedTaskCardProps) {
  return (
    <Card style={styles.taskCard}>
      <View style={styles.taskRow}>
        <View style={styles.completedIcon}>
          <Ionicons
            name="checkmark-circle"
            size={iconSizes.xl}
            color={colors.success}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </View>
        <View style={styles.taskContent}>
          <AppText variant="body" style={styles.taskTitle}>
            {occurrence.task.name}
          </AppText>
          <View style={styles.badgeRow}>
            <Badge
              label={es.common.status.completed}
              tone="completed"
              icon="checkmark-circle-outline"
            />
            {occurrence.is_from_swap ? (
              <Badge
                label={es.common.status.swapped}
                tone="swapped"
                icon="swap-horizontal-outline"
              />
            ) : null}
          </View>
          {occurrence.completed_at ? (
            <AppText variant="caption" color={colors.textSecondary}>
              {formatMessage(es.today.completedAt, {
                time: formatTimeInHousehold(occurrence.completed_at),
              })}
            </AppText>
          ) : null}
        </View>
      </View>
      <Button
        title={es.today.unmark}
        variant="secondary"
        size="small"
        icon="refresh-outline"
        loading={isBusy}
        disabled={isBusy}
        accessibilityLabel={formatMessage(es.today.unmarkA11y, {
          task: occurrence.task.name,
        })}
        onPress={onUncomplete}
      />
    </Card>
  );
}

type OverdueTaskCardProps = {
  occurrence: OccurrenceWithTask;
};

function OverdueTaskCard({ occurrence }: OverdueTaskCardProps) {
  return (
    <Card style={styles.taskCard}>
      <View style={styles.taskRow}>
        <View style={styles.overdueIcon}>
          <Ionicons
            name="alert-circle-outline"
            size={iconSizes.lg}
            color={colors.danger}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </View>
        <View style={styles.taskContent}>
          <AppText variant="body" style={styles.taskTitle}>
            {occurrence.task.name}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {formatShortDateWithYear(occurrence.occurrence_date)}
          </AppText>
          <View style={styles.badgeRow}>
            <Badge
              label={es.occurrences.statusLabels.overdue}
              tone="overdue"
              icon="alert-circle-outline"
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
      </View>
    </Card>
  );
}

export function TodayScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { household } = useHousehold();
  const { businessDate, refreshBusinessDate } = useBusinessDate();
  const householdId = household?.id ?? null;
  const userId = user?.id ?? null;

  const dayQuery = useMyDay(householdId, userId, businessDate);
  const upcomingStart = addDays(businessDate, 1);
  const upcomingQuery = useMyUpcoming(householdId, userId, upcomingStart, 7);
  const overdueQuery = useMyOverdue(householdId, userId, businessDate, 10);

  const completeAction = useCompleteOccurrence();
  const uncompleteAction = useUncompleteOccurrence();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dayOccurrences = useMemo(() => dayQuery.data ?? [], [dayQuery.data]);
  const sections = useMemo(
    () => partitionOccurrencesByState(dayOccurrences, businessDate),
    [businessDate, dayOccurrences],
  );
  const upcomingGroups = useMemo(
    () => groupUpcomingByDate(upcomingQuery.data ?? []),
    [upcomingQuery.data],
  );

  const actionError = completeAction.errorMessage ?? uncompleteAction.errorMessage;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      refreshBusinessDate();
      await Promise.all([
        dayQuery.refetch(),
        upcomingQuery.refetch(),
        overdueQuery.refetch(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [dayQuery, overdueQuery, refreshBusinessDate, upcomingQuery]);

  const retryAll = useCallback(() => {
    refreshBusinessDate();
    void dayQuery.refetch();
    void upcomingQuery.refetch();
    void overdueQuery.refetch();
  }, [dayQuery, overdueQuery, refreshBusinessDate, upcomingQuery]);

  const navigateToSwap = useCallback(
    (occurrenceId: string) => {
      router.push({ pathname: '/swaps/new', params: { occurrenceId } });
    },
    [router],
  );

  if (dayQuery.isLoading && !dayQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.common.loading} />
      </Screen>
    );
  }

  if (dayQuery.isError && !dayQuery.data) {
    return (
      <Screen>
        <ErrorState
          message={getErrorDisplayMessage(dayQuery.error)}
          onRetry={retryAll}
        />
      </Screen>
    );
  }

  const hasPending = sections.pending.length > 0;
  const hasCompleted = sections.completed.length > 0;
  const hasOverdue = sections.overdue.length > 0;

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
        <View style={styles.header}>
          <AppText variant="title" accessibilityRole="header">
            {formatLongDate(businessDate)}
          </AppText>
          <AppText variant="body" color={colors.textSecondary}>
            {formatMessage(es.today.greeting, { name: getUserDisplayName(user) })}
          </AppText>
        </View>

        {actionError ? (
          <Banner
            tone="error"
            message={actionError}
            onDismiss={() => {
              completeAction.clearError();
              uncompleteAction.clearError();
            }}
          />
        ) : null}

        {upcomingQuery.isError ? (
          <View style={styles.secondaryError}>
            <Banner tone="error" message={getErrorDisplayMessage(upcomingQuery.error)} />
            <Button
              title={es.common.retry}
              variant="secondary"
              size="small"
              onPress={() => {
                void upcomingQuery.refetch();
              }}
            />
          </View>
        ) : null}

        {overdueQuery.isError ? (
          <View style={styles.secondaryError}>
            <Banner tone="error" message={getErrorDisplayMessage(overdueQuery.error)} />
            <Button
              title={es.common.retry}
              variant="secondary"
              size="small"
              onPress={() => {
                void overdueQuery.refetch();
              }}
            />
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={es.today.pendingSection} />
          {hasPending ? (
            <View style={styles.list}>
              {sections.pending.map((occurrence) => {
                const isBusy =
                  completeAction.isPending(occurrence.id) ||
                  uncompleteAction.isPending(occurrence.id);
                return (
                  <PendingTaskCard
                    key={occurrence.id}
                    occurrence={occurrence}
                    isBusy={isBusy}
                    onComplete={() => {
                      void completeAction.complete(occurrence.id);
                    }}
                    onProposeSwap={() => navigateToSwap(occurrence.id)}
                  />
                );
              })}
            </View>
          ) : (
            <Card>
              <EmptyState
                icon="checkmark-done-outline"
                title={es.today.pendingEmptyTitle}
                description={es.today.pendingEmptyDescription}
              />
            </Card>
          )}
        </View>

        {hasCompleted ? (
          <View style={styles.section}>
            <SectionHeader title={es.today.completedSection} />
            <View style={styles.list}>
              {sections.completed.map((occurrence) => {
                const isBusy =
                  completeAction.isPending(occurrence.id) ||
                  uncompleteAction.isPending(occurrence.id);
                return (
                  <CompletedTaskCard
                    key={occurrence.id}
                    occurrence={occurrence}
                    isBusy={isBusy}
                    onUncomplete={() => {
                      void uncompleteAction.uncomplete(occurrence.id);
                    }}
                  />
                );
              })}
            </View>
          </View>
        ) : null}

        {hasOverdue ? (
          <View style={styles.section}>
            <SectionHeader
              title={es.today.overdueSection}
              subtitle={es.today.overdueDescription}
            />
            <View style={styles.list}>
              {sections.overdue.map((occurrence) => (
                <OverdueTaskCard key={occurrence.id} occurrence={occurrence} />
              ))}
            </View>
            <Button
              title={es.today.overdueLink}
              variant="ghost"
              size="small"
              icon="bar-chart-outline"
              onPress={() => router.push('/history')}
            />
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={es.today.upcomingSection} />
          {upcomingQuery.isLoading && !upcomingQuery.data ? (
            <LoadingState message={es.common.loading} fullScreen={false} />
          ) : upcomingGroups.length === 0 ? (
            <Card>
              <EmptyState
                icon="calendar-clear-outline"
                title={es.today.upcomingEmptyTitle}
                description={es.today.upcomingEmptyDescription}
              />
            </Card>
          ) : (
            <View style={styles.upcomingGroups}>
              {upcomingGroups.map((group) => (
                <View key={group.date} style={styles.upcomingGroup}>
                  <AppText variant="label" color={colors.textSecondary}>
                    {formatDayHeading(group.date, businessDate)}
                  </AppText>
                  {group.items.map((occurrence) => (
                    <Card key={occurrence.id} style={styles.upcomingCard}>
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/day/[date]',
                            params: { date: occurrence.occurrence_date },
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={formatMessage(es.today.viewDayA11y, {
                          task: occurrence.task.name,
                          date: formatDayHeading(occurrence.occurrence_date, businessDate),
                        })}
                        style={({ pressed }) => [
                          styles.upcomingRow,
                          pressed ? styles.upcomingRowPressed : null,
                        ]}
                      >
                        <View style={styles.taskContent}>
                          <AppText variant="body" style={styles.taskTitle}>
                            {occurrence.task.name}
                          </AppText>
                          {occurrence.is_from_swap ? (
                            <Badge
                              label={es.common.status.swapped}
                              tone="swapped"
                              icon="swap-horizontal-outline"
                            />
                          ) : null}
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={iconSizes.md}
                          color={colors.textTertiary}
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                        />
                      </Pressable>
                      {occurrence.status === 'pending' ? (
                        <Button
                          title={es.today.swapAction}
                          variant="ghost"
                          size="small"
                          icon="swap-horizontal-outline"
                          accessibilityLabel={formatTaskSwapLabel(
                            occurrence.task.name,
                            occurrence.occurrence_date,
                          )}
                          onPress={() => navigateToSwap(occurrence.id)}
                        />
                      ) : null}
                    </Card>
                  ))}
                </View>
              ))}
            </View>
          )}
        </View>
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
    gap: spacing.xl,
  },
  header: {
    gap: spacing.xs,
  },
  section: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  taskCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  taskContent: {
    flex: 1,
    gap: spacing.xs,
  },
  taskTitle: {
    fontWeight: fontWeights.semibold,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  checkbox: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  checkboxPressed: {
    backgroundColor: colors.primaryContainer,
  },
  completedIcon: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overdueIcon: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapButton: {
    alignSelf: 'flex-start',
  },
  secondaryError: {
    gap: spacing.sm,
  },
  upcomingGroups: {
    gap: spacing.md,
  },
  upcomingGroup: {
    gap: spacing.sm,
  },
  upcomingCard: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.button,
  },
  upcomingRowPressed: {
    backgroundColor: colors.surfacePressed,
  },
});

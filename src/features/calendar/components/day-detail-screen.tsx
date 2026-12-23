import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { colors, layout, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { OccurrenceOverrideActions } from '@/features/assignments/components/occurrence-override-actions';
import { CalendarDayAgenda } from '@/features/calendar/components/calendar-day-agenda';
import { useHouseholdOccurrences } from '@/features/calendar/hooks/use-household-occurrences';
import { useHousehold } from '@/features/household/hooks/use-household';
import { useCompleteOccurrence } from '@/features/occurrences/hooks/use-complete-occurrence';
import { useUncompleteOccurrence } from '@/features/occurrences/hooks/use-uncomplete-occurrence';
import { formatTaskSwapLabel } from '@/features/occurrences/utils/date-label.utils';
import { useBusinessDate } from '@/hooks/use-business-date';
import { es, formatMessage } from '@/i18n/es';
import { addDays, formatLongDateWithYear, isValidDateOnly } from '@/lib/dates';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import type { DateOnly } from '@/types/date.types';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';
import type { BannerTone } from '@/types/ui.types';

type DayDetailScreenProps = {
  dateParam: string;
};

type FeedbackState = {
  message: string;
  tone: BannerTone;
};

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function DayDetailScreen({ dateParam }: DayDetailScreenProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { household, isAdmin } = useHousehold();
  const householdId = household?.id ?? null;
  const userId = user?.id ?? null;
  const { businessDate } = useBusinessDate();
  const isValidDate = isValidDateOnly(dateParam);
  const date = isValidDate ? (dateParam as DateOnly) : businessDate;

  const occurrencesQuery = useHouseholdOccurrences(
    isValidDate ? householdId : null,
    isValidDate ? date : null,
    isValidDate ? date : null,
  );
  const completeAction = useCompleteOccurrence();
  const uncompleteAction = useUncompleteOccurrence();
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await occurrencesQuery.refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [occurrencesQuery]);

  if (!isValidDate) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ScreenHeader
            title={es.calendar.dayDetail.title}
            onBack={() => router.back()}
          />
          <Card>
            <EmptyState
              icon="alert-circle-outline"
              title={es.calendar.dayDetail.invalidDateTitle}
              description={es.calendar.dayDetail.invalidDateDescription}
              action={
                <Button
                  title={es.common.back}
                  variant="secondary"
                  onPress={() => router.back()}
                />
              }
            />
          </Card>
        </View>
      </Screen>
    );
  }

  const relativeLabel =
    date === businessDate
      ? es.calendar.dayDetail.today
      : date === addDays(businessDate, 1)
        ? es.calendar.dayDetail.tomorrow
        : date === addDays(businessDate, -1)
          ? es.calendar.dayDetail.yesterday
          : undefined;

  const actionError = completeAction.errorMessage ?? uncompleteAction.errorMessage;

  const renderActions = (occurrence: HouseholdOccurrence) => {
    const isOwn = occurrence.assignee_id === userId;
    const assigneeName =
      getProfileDisplayName({ full_name: occurrence.assignee.full_name }) ||
      es.settings.nameFallback;
    const isPending = occurrence.status === 'pending';
    const isCompleted = occurrence.status === 'completed';
    const isToday = occurrence.occurrence_date === businessDate;
    const isFutureOrToday = occurrence.occurrence_date >= businessDate;
    const isBusy =
      completeAction.isPending(occurrence.id) ||
      uncompleteAction.isPending(occurrence.id);

    const canComplete = isOwn && isPending && isToday;
    const canUncomplete = isCompleted && isToday && (isOwn || isAdmin);
    const canProposeSwap = isOwn && isPending && isFutureOrToday;
    const canOverride = isAdmin && isPending && isFutureOrToday;

    return (
      <>
        {canComplete ? (
          <Button
            title={
              completeAction.isPending(occurrence.id)
                ? es.calendar.dayDetail.completing
                : es.calendar.dayDetail.complete
            }
            size="small"
            icon="checkmark-outline"
            loading={completeAction.isPending(occurrence.id)}
            disabled={isBusy}
            accessibilityLabel={formatMessage(es.calendar.dayDetail.completeA11y, {
              task: occurrence.task.name,
              name: assigneeName,
            })}
            onPress={() => {
              void completeAction.complete(occurrence.id);
            }}
          />
        ) : null}
        {canUncomplete ? (
          <Button
            title={es.today.unmark}
            variant="secondary"
            size="small"
            icon="refresh-outline"
            loading={uncompleteAction.isPending(occurrence.id)}
            disabled={isBusy}
            accessibilityLabel={formatMessage(es.calendar.dayDetail.unmarkA11y, {
              task: occurrence.task.name,
              name: assigneeName,
            })}
            onPress={() => {
              void uncompleteAction.uncomplete(occurrence.id);
            }}
          />
        ) : null}
        {canProposeSwap ? (
          <Button
            title={es.today.swapAction}
            variant="ghost"
            size="small"
            icon="swap-horizontal-outline"
            accessibilityLabel={formatTaskSwapLabel(
              occurrence.task.name,
              occurrence.occurrence_date,
            )}
            onPress={() =>
              router.push({
                pathname: '/swaps/new',
                params: { occurrenceId: occurrence.id },
              })
            }
          />
        ) : null}
        {canOverride ? (
          <OccurrenceOverrideActions
            occurrence={{
              id: occurrence.id,
              occurrence_date: occurrence.occurrence_date,
              assignee_id: occurrence.assignee_id,
              task: { name: occurrence.task.name },
            }}
            assigneeName={assigneeName}
            onFeedback={(message, tone) => setFeedback({ message, tone })}
          />
        ) : null}
      </>
    );
  };

  if (occurrencesQuery.isLoading && !occurrencesQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.calendar.dayDetail.loading} />
      </Screen>
    );
  }

  if (occurrencesQuery.isError && !occurrencesQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.calendar.dayDetail.errorTitle}
          message={getErrorDisplayMessage(occurrencesQuery.error)}
          onRetry={() => {
            void occurrencesQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const occurrences = occurrencesQuery.data ?? [];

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
        <ScreenHeader
          title={capitalize(formatLongDateWithYear(date))}
          subtitle={relativeLabel}
          onBack={() => router.back()}
        />

        {feedback ? (
          <Banner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}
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
        {occurrencesQuery.isError ? (
          <Banner
            tone="error"
            message={getErrorDisplayMessage(occurrencesQuery.error)}
          />
        ) : null}

        {date !== businessDate ? (
          <AppText variant="caption" color={colors.textTertiary}>
            {es.calendar.dayDetail.readOnlyNote}
          </AppText>
        ) : null}

        {occurrences.length === 0 ? (
          <Card>
            <EmptyState
              icon="calendar-clear-outline"
              title={es.calendar.dayDetail.emptyTitle}
              description={es.calendar.dayDetail.emptyDescription}
            />
          </Card>
        ) : (
          <CalendarDayAgenda
            occurrences={occurrences}
            businessDate={businessDate}
            currentUserId={userId}
            renderActions={renderActions}
          />
        )}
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
});

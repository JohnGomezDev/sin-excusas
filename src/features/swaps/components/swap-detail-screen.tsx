import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeader } from '@/components/ui/section-header';
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import { colors, layout, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  useCancelSwap,
  useRespondToSwap,
} from '@/features/swaps/hooks/use-swap-mutations';
import { useSwapRequest } from '@/features/swaps/hooks/use-swap-request';
import {
  buildSwapDescription,
  formatSwapDate,
  getSwapDatesForUser,
  getSwapExpiredReasonMessage,
  getSwapOtherProfile,
  getSwapParty,
  getSwapStatusPresentation,
} from '@/features/swaps/utils/swap-copy.utils';
import { es, formatMessage } from '@/i18n/es';
import { formatDateTimeInHousehold } from '@/lib/dates';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import type { BannerTone } from '@/types/ui.types';
import type { SwapParty } from '@/features/swaps/types/swap.types';

type SwapDetailScreenProps = {
  requestId: string;
  showCreatedMessage?: boolean;
};

type SwapAction = 'accept' | 'reject' | 'cancel';

type FeedbackState = {
  message: string;
  tone: BannerTone;
};

export function SwapDetailScreen({
  requestId,
  showCreatedMessage = false,
}: SwapDetailScreenProps) {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const requestQuery = useSwapRequest(requestId);
  const respondMutation = useRespondToSwap();
  const cancelMutation = useCancelSwap();

  const [feedback, setFeedback] = useState<FeedbackState | null>(
    showCreatedMessage
      ? { message: es.swaps.wizard.successMessage, tone: 'success' }
      : null,
  );
  const [activeAction, setActiveAction] = useState<SwapAction | null>(null);
  const actionRef = useRef(false);
  const request = requestQuery.data ?? null;
  const party: SwapParty = request ? getSwapParty(request, userId) : 'none';

  const handleBack = () => {
    router.back();
  };

  const executeAction = async (
    action: SwapAction,
    title: string,
    message: string,
    destructive: boolean,
  ) => {
    if (actionRef.current) {
      return;
    }
    const confirmed = await showConfirmDialog({
      title,
      message,
      confirmLabel:
        action === 'accept'
          ? es.swaps.detail.accept
          : action === 'reject'
            ? es.swaps.detail.reject
            : es.swaps.detail.cancel,
      destructive,
    });
    if (!confirmed || actionRef.current) {
      return;
    }
    actionRef.current = true;
    setActiveAction(action);
    setFeedback(null);
    try {
      const result =
        action === 'cancel'
          ? await cancelMutation.mutateAsync(requestId)
          : await respondMutation.mutateAsync({
              requestId,
              accept: action === 'accept',
            });
      const wasExpired = result.status === 'expired';
      if (wasExpired) {
        const reason = getSwapExpiredReasonMessage(result.expired_reason);
        setFeedback({
          message: `${es.swaps.detail.expiredAfterResponse} ${reason}`,
          tone: 'warning',
        });
      } else if (action === 'accept') {
        setFeedback({ message: es.swaps.detail.acceptedSuccess, tone: 'success' });
      } else if (action === 'reject') {
        setFeedback({ message: es.swaps.detail.rejectedSuccess, tone: 'success' });
      } else {
        setFeedback({ message: es.swaps.detail.canceledSuccess, tone: 'success' });
      }
    } catch (error) {
      setFeedback({ message: getErrorDisplayMessage(error), tone: 'error' });
    } finally {
      actionRef.current = false;
      setActiveAction(null);
      void requestQuery.refetch();
    }
  };

  if (requestQuery.isLoading && !requestQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.swaps.detail.loading} />
      </Screen>
    );
  }

  if (requestQuery.isError && !requestQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.swaps.detail.errorTitle}
          message={getErrorDisplayMessage(requestQuery.error)}
          onRetry={() => {
            void requestQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!request || party === 'none') {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ScreenHeader title={es.swaps.detail.title} onBack={handleBack} />
          <Card>
            <EmptyState
              icon="alert-circle-outline"
              title={es.swaps.detail.notFoundTitle}
              description={es.swaps.detail.notFoundDescription}
              action={
                <Button
                  title={es.navigation.swaps}
                  variant="secondary"
                  onPress={() => router.replace('/swaps')}
                />
              }
            />
          </Card>
        </View>
      </Screen>
    );
  }

  const status = getSwapStatusPresentation(request.status);
  const isPending = request.status === 'pending';
  const otherProfile = getSwapOtherProfile(request, userId);
  const otherName = getProfileDisplayName(otherProfile) || es.settings.nameFallback;
  const requesterName =
    getProfileDisplayName(request.requester) || es.settings.nameFallback;
  const targetName = getProfileDisplayName(request.target) || es.settings.nameFallback;
  const { myDate, otherDate } = getSwapDatesForUser(request, userId);
  const description = buildSwapDescription({
    taskName: request.task.name,
    myDate,
    otherDate,
    otherName,
  });

  const isBusy = activeAction !== null;

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <ScreenHeader title={es.swaps.detail.title} onBack={handleBack} />

        {feedback ? (
          <Banner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={es.swaps.detail.summaryTitle} />
          <Card style={styles.card}>
            <View style={styles.headerRow}>
              <AppText variant="subtitle" style={styles.taskName}>
                {request.task.name}
              </AppText>
              <Badge label={status.label} tone={status.tone} icon={status.icon} />
            </View>

            <AppText variant="body" color={colors.textSecondary}>
              {description}
            </AppText>

            <Divider />

            <View style={styles.memberBlock}>
              <Avatar
                uri={request.requester.avatar_url}
                name={requesterName}
                size={spacing.xxxl}
              />
              <View style={styles.memberText}>
                <AppText variant="caption" color={colors.textTertiary}>
                  {es.swaps.detail.requesterLabel}
                </AppText>
                <AppText variant="body">{requesterName}</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {formatSwapDate(request.requester_date)}
                </AppText>
              </View>
            </View>

            <View style={styles.memberBlock}>
              <Avatar
                uri={request.target.avatar_url}
                name={targetName}
                size={spacing.xxxl}
              />
              <View style={styles.memberText}>
                <AppText variant="caption" color={colors.textTertiary}>
                  {es.swaps.detail.targetLabel}
                </AppText>
                <AppText variant="body">{targetName}</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {formatSwapDate(request.target_date)}
                </AppText>
              </View>
            </View>

            <Divider />

            <View style={styles.infoRow}>
              <AppText variant="label" color={colors.textSecondary}>
                {es.swaps.detail.createdAtLabel}
              </AppText>
              <AppText variant="body">
                {formatDateTimeInHousehold(request.created_at)}
              </AppText>
            </View>
            {request.responded_at ? (
              <View style={styles.infoRow}>
                <AppText variant="label" color={colors.textSecondary}>
                  {es.swaps.detail.respondedAtLabel}
                </AppText>
                <AppText variant="body">
                  {formatDateTimeInHousehold(request.responded_at)}
                </AppText>
              </View>
            ) : null}
          </Card>
        </View>

        {isPending && party === 'target' ? (
          <AppText variant="body" color={colors.textSecondary}>
            {es.swaps.detail.acceptExplain}
          </AppText>
        ) : null}

        {!isPending && request.status === 'expired' ? (
          <Banner
            tone="warning"
            message={getSwapExpiredReasonMessage(request.expired_reason)}
          />
        ) : null}

        {isPending && party === 'target' ? (
          <View style={styles.actions}>
            <Button
              title={
                activeAction === 'accept'
                  ? es.swaps.detail.accepting
                  : es.swaps.detail.accept
              }
              icon="checkmark-outline"
              loading={activeAction === 'accept'}
              disabled={isBusy}
              onPress={() => {
                void executeAction(
                  'accept',
                  es.swaps.detail.acceptConfirmTitle,
                  formatMessage(es.swaps.detail.acceptConfirmMessage, {
                    task: request.task.name,
                    myDate: formatSwapDate(otherDate),
                    otherName: requesterName,
                    theirDate: formatSwapDate(myDate),
                  }),
                  false,
                );
              }}
            />
            <Button
              title={
                activeAction === 'reject'
                  ? es.swaps.detail.rejecting
                  : es.swaps.detail.reject
              }
              variant="secondary"
              icon="close-outline"
              loading={activeAction === 'reject'}
              disabled={isBusy}
              onPress={() => {
                void executeAction(
                  'reject',
                  es.swaps.detail.rejectConfirmTitle,
                  formatMessage(es.swaps.detail.rejectConfirmMessage, {
                    otherName: requesterName,
                  }),
                  true,
                );
              }}
            />
          </View>
        ) : null}

        {isPending && party === 'requester' ? (
          <View style={styles.actions}>
            <Button
              title={
                activeAction === 'cancel'
                  ? es.swaps.detail.canceling
                  : es.swaps.detail.cancel
              }
              variant="destructive"
              icon="close-circle-outline"
              loading={activeAction === 'cancel'}
              disabled={isBusy}
              onPress={() => {
                void executeAction(
                  'cancel',
                  es.swaps.detail.cancelConfirmTitle,
                  formatMessage(es.swaps.detail.cancelConfirmMessage, {
                    task: request.task.name,
                  }),
                  true,
                );
              }}
            />
          </View>
        ) : null}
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
  section: {
    gap: spacing.sm,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  taskName: {
    flex: 1,
  },
  memberBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberText: {
    flex: 1,
    gap: spacing.xs,
  },
  infoRow: {
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
});

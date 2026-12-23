import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/ui/banner';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  borderWidths,
  colors,
  iconSizes,
  layout,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useSwapRequests } from '@/features/swaps/hooks/use-swap-requests';
import {
  formatRelativeCreatedAt,
  formatSwapDate,
  getSwapDatesForUser,
  getSwapOtherProfile,
  getSwapParty,
  getSwapStatusPresentation,
} from '@/features/swaps/utils/swap-copy.utils';
import { es, formatMessage } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';
import { getProfileDisplayName } from '@/utils/profile.utils';
import type { SegmentedOption } from '@/types/ui.types';
import type {
  SwapListTab,
  SwapRequestWithDetails,
} from '@/features/swaps/types/swap.types';

const TAB_OPTIONS: readonly SegmentedOption<SwapListTab>[] = [
  { label: es.swaps.receivedTab, value: 'received' },
  { label: es.swaps.sentTab, value: 'sent' },
];

function sortRequests(requests: SwapRequestWithDetails[]): SwapRequestWithDetails[] {
  return [...requests].sort((a, b) => {
    const aPending = a.status === 'pending' ? 0 : 1;
    const bPending = b.status === 'pending' ? 0 : 1;
    if (aPending !== bPending) {
      return aPending - bPending;
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export function SwapsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const requestsQuery = useSwapRequests();
  const [tab, setTab] = useState<SwapListTab>('received');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const visibleRequests = useMemo(() => {
    const filtered = requests.filter((request) =>
      tab === 'received'
        ? request.target_user_id === userId
        : request.requested_by === userId,
    );
    return sortRequests(filtered);
  }, [requests, tab, userId]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await requestsQuery.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  if (requestsQuery.isLoading && !requestsQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.swaps.loading} />
      </Screen>
    );
  }

  if (requestsQuery.isError && !requestsQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.swaps.errorTitle}
          message={getErrorDisplayMessage(requestsQuery.error)}
          onRetry={() => {
            void requestsQuery.refetch();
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
        <ScreenHeader title={es.swaps.title} />
        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={setTab} />

        {requestsQuery.isError ? (
          <Banner tone="error" message={getErrorDisplayMessage(requestsQuery.error)} />
        ) : null}

        {visibleRequests.length === 0 ? (
          <Card>
            <EmptyState
              icon="swap-horizontal-outline"
              title={
                tab === 'received'
                  ? es.swaps.receivedEmptyTitle
                  : es.swaps.sentEmptyTitle
              }
              description={
                tab === 'received'
                  ? es.swaps.receivedEmptyDescription
                  : es.swaps.sentEmptyDescription
              }
            />
          </Card>
        ) : (
          <View style={styles.list}>
            {visibleRequests.map((request) => {
              const party = getSwapParty(request, userId);
              const otherProfile = getSwapOtherProfile(request, userId);
              const otherName =
                getProfileDisplayName(otherProfile) || es.settings.nameFallback;
              const { myDate, otherDate } = getSwapDatesForUser(request, userId);
              const status = getSwapStatusPresentation(request.status);
              const isPendingReceived =
                request.status === 'pending' && party === 'target';

              return (
                <Pressable
                  key={request.id}
                  onPress={() =>
                    router.push({
                      pathname: '/swaps/[id]',
                      params: { id: request.id },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={formatMessage(es.swaps.cardA11y, {
                    task: request.task.name,
                    name: otherName,
                    status: status.label,
                  })}
                  style={({ pressed }) => [pressed ? styles.cardPressed : null]}
                >
                  <Card
                    style={[
                      styles.card,
                      isPendingReceived ? styles.pendingCard : null,
                    ]}
                  >
                    <View style={styles.cardHeader}>
                      <AppText variant="label" style={styles.taskName}>
                        {request.task.name}
                      </AppText>
                      <Badge label={status.label} tone={status.tone} icon={status.icon} />
                    </View>

                    {isPendingReceived ? (
                      <Badge
                        label={es.swaps.needsResponse}
                        tone="warning"
                        icon="alert-circle-outline"
                      />
                    ) : null}

                    <View style={styles.memberRow}>
                      <Avatar
                        uri={otherProfile.avatar_url}
                        name={otherName}
                        size={spacing.xxxl}
                      />
                      <AppText variant="body" style={styles.memberName}>
                        {otherName}
                      </AppText>
                    </View>

                    <View style={styles.datesRow}>
                      <View style={styles.dateColumn}>
                        <AppText variant="caption" color={colors.textTertiary}>
                          {es.swaps.yourDate}
                        </AppText>
                        <AppText variant="body">{formatSwapDate(myDate)}</AppText>
                      </View>
                      <Ionicons
                        name="swap-horizontal-outline"
                        size={iconSizes.md}
                        color={colors.textSecondary}
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                      />
                      <View style={styles.dateColumn}>
                        <AppText variant="caption" color={colors.textTertiary}>
                          {es.swaps.theirDate}
                        </AppText>
                        <AppText variant="body">{formatSwapDate(otherDate)}</AppText>
                      </View>
                    </View>

                    <AppText variant="caption" color={colors.textTertiary}>
                      {formatMessage(es.swaps.createdAgo, {
                        relative: formatRelativeCreatedAt(request.created_at),
                      })}
                    </AppText>
                  </Card>
                </Pressable>
              );
            })}
          </View>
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
  list: {
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  pendingCard: {
    borderColor: colors.primary,
    borderWidth: borderWidths.thick,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  taskName: {
    flex: 1,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberName: {
    flex: 1,
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dateColumn: {
    flex: 1,
    gap: spacing.xs,
  },
});

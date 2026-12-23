import { useRef, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { OptionRow } from '@/components/ui/option-row';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeader } from '@/components/ui/section-header';
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  borderWidths,
  colors,
  fontWeights,
  layout,
  radii,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useHousehold } from '@/features/household/hooks/use-household';
import {
  useExpelMember,
  useRegenerateInviteCode,
  useSetReminderHour,
} from '@/features/members/hooks/use-member-mutations';
import { useMembers } from '@/features/members/hooks/use-members';
import {
  buildInviteShareMessage,
  formatReminderHour,
  getMemberDisplayName,
  getMemberErrorMessage,
  getReminderHourOptions,
  getRoleLabel,
} from '@/features/members/utils/member-copy.utils';
import { es, formatMessage } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';
import type { MemberDetails } from '@/features/members/types/member.types';
import type { BannerTone } from '@/types/ui.types';

type FeedbackState = {
  message: string;
  tone: BannerTone;
};

export function HouseholdAdminScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { household, refresh } = useHousehold();
  const membersQuery = useMembers();
  const regenerateMutation = useRegenerateInviteCode();
  const expelMutation = useExpelMember();
  const reminderMutation = useSetReminderHour();

  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSavingHour, setIsSavingHour] = useState(false);
  const [isHourModalVisible, setIsHourModalVisible] = useState(false);
  const [draftHour, setDraftHour] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isConfirmingRef = useRef(false);

  const selectedHour = draftHour ?? household?.reminder_hour ?? 12;
  const setSelectedHour = setDraftHour;

  const members = membersQuery.data ?? [];
  const inviteCode = household?.invite_code ?? null;
  const hourOptions = getReminderHourOptions();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([membersQuery.refetch(), refresh()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCopyCode = async () => {
    if (!inviteCode) {
      return;
    }
    try {
      await Clipboard.setStringAsync(inviteCode);
      setFeedback({ message: es.members.codeCopied, tone: 'success' });
    } catch (error) {
      setFeedback({ message: getErrorDisplayMessage(error), tone: 'error' });
    }
  };

  const handleShareCode = async () => {
    if (!inviteCode) {
      return;
    }
    try {
      await Share.share({ message: buildInviteShareMessage(inviteCode) });
    } catch (error) {
      setFeedback({ message: getErrorDisplayMessage(error), tone: 'error' });
    }
  };

  const handleRegenerate = async () => {
    if (isConfirmingRef.current || isRegenerating) {
      return;
    }
    isConfirmingRef.current = true;
    try {
      const confirmed = await showConfirmDialog({
        title: es.members.regenerateConfirmTitle,
        message: es.members.regenerateConfirmMessage,
        confirmLabel: es.members.regenerateConfirm,
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
      setIsRegenerating(true);
      setFeedback(null);
      try {
        await regenerateMutation.mutateAsync();
        setFeedback({ message: es.members.regenerateSuccess, tone: 'success' });
      } catch (error) {
        setFeedback({ message: getMemberErrorMessage(error), tone: 'error' });
      } finally {
        setIsRegenerating(false);
      }
    } finally {
      isConfirmingRef.current = false;
    }
  };

  const handleExpel = async (member: MemberDetails) => {
    if (isConfirmingRef.current || deletingId) {
      return;
    }
    isConfirmingRef.current = true;
    const displayName = getMemberDisplayName(member);
    try {
      const confirmed = await showConfirmDialog({
        title: es.members.expelConfirmTitle,
        message: formatMessage(es.members.expelConfirmMessage, { name: displayName }),
        confirmLabel: es.members.expelConfirm,
        destructive: true,
      });
      if (!confirmed) {
        return;
      }
      setDeletingId(member.user_id);
      setFeedback(null);
      try {
        await expelMutation.mutateAsync(member.user_id);
        setFeedback({
          message: formatMessage(es.members.expelSuccess, { name: displayName }),
          tone: 'success',
        });
      } catch (error) {
        setFeedback({ message: getMemberErrorMessage(error), tone: 'error' });
      } finally {
        setDeletingId(null);
      }
    } finally {
      isConfirmingRef.current = false;
    }
  };

  const handleSaveHour = async () => {
    if (isSavingHour) {
      return;
    }
    setIsSavingHour(true);
    setFeedback(null);
    try {
      await reminderMutation.mutateAsync(selectedHour);
      setDraftHour(null);
      setFeedback({ message: es.members.hourSaved, tone: 'success' });
    } catch (error) {
      setFeedback({ message: getMemberErrorMessage(error), tone: 'error' });
    } finally {
      setIsSavingHour(false);
    }
  };

  if (membersQuery.isLoading && !membersQuery.data) {
    return (
      <Screen>
        <LoadingState message={es.members.loading} />
      </Screen>
    );
  }

  if (membersQuery.isError && !membersQuery.data) {
    return (
      <Screen>
        <ErrorState
          title={es.members.errorTitle}
          message={getErrorDisplayMessage(membersQuery.error)}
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
        <ScreenHeader title={es.members.title} onBack={() => router.back()} />

        {feedback ? (
          <Banner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <View style={styles.section}>
          <SectionHeader title={es.members.membersSection} />
          {members.length === 0 ? (
            <Card>
              <EmptyState
                icon="people-outline"
                title={es.settings.membersEmpty}
              />
            </Card>
          ) : (
            <View style={styles.list}>
              {members.map((member) => {
                const displayName = getMemberDisplayName(member);
                const roleLabel = getRoleLabel(member.role);
                const isSelfAdmin = member.role === 'admin';
                const isDeleting = deletingId === member.user_id;
                return (
                  <Card key={member.user_id} style={styles.card}>
                    <View style={styles.memberRow}>
                      <Avatar
                        uri={member.avatar_url}
                        name={displayName}
                        size={spacing.xxxl}
                      />
                      <View style={styles.memberText}>
                        <AppText variant="body" style={styles.memberName}>
                          {displayName}
                        </AppText>
                        {member.email ? (
                          <AppText
                            variant="caption"
                            color={colors.textSecondary}
                            numberOfLines={1}
                          >
                            {member.email}
                          </AppText>
                        ) : null}
                        <Badge
                          label={roleLabel}
                          tone={member.role === 'admin' ? 'info' : 'neutral'}
                          icon={
                            member.role === 'admin'
                              ? 'shield-checkmark-outline'
                              : 'person-outline'
                          }
                        />
                      </View>
                    </View>
                    {!isSelfAdmin && member.user_id !== user?.id ? (
                      <Button
                        title={isDeleting ? es.members.expelling : es.members.expel}
                        variant="destructive"
                        size="small"
                        icon="person-remove-outline"
                        loading={isDeleting}
                        disabled={deletingId !== null}
                        accessibilityLabel={formatMessage(es.members.expelA11y, {
                          name: displayName,
                        })}
                        onPress={() => {
                          void handleExpel(member);
                        }}
                      />
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader title={es.members.inviteSection} />
          <Card style={styles.card}>
            {inviteCode ? (
              <>
                <View style={styles.codeBlock}>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {es.members.inviteCodeLabel}
                  </AppText>
                  <AppText
                    variant="title"
                    align="center"
                    accessibilityLabel={`${es.members.inviteCodeLabel}: ${inviteCode}`}
                    style={styles.codeText}
                  >
                    {inviteCode}
                  </AppText>
                </View>
                <View style={styles.buttonRow}>
                  <Button
                    title={es.members.copyCode}
                    variant="secondary"
                    size="small"
                    icon="copy-outline"
                    onPress={() => {
                      void handleCopyCode();
                    }}
                    style={styles.flexButton}
                  />
                  <Button
                    title={es.members.shareCode}
                    variant="secondary"
                    size="small"
                    icon="share-social-outline"
                    onPress={() => {
                      void handleShareCode();
                    }}
                    style={styles.flexButton}
                  />
                </View>
                <Button
                  title={
                    isRegenerating
                      ? es.members.regenerating
                      : es.members.regenerateCode
                  }
                  variant="secondary"
                  size="small"
                  icon="refresh-outline"
                  loading={isRegenerating}
                  disabled={isRegenerating}
                  onPress={() => {
                    void handleRegenerate();
                  }}
                />
              </>
            ) : (
              <AppText variant="body" color={colors.textSecondary}>
                {es.members.inviteUnavailable}
              </AppText>
            )}
          </Card>
        </View>

        <View style={styles.section}>
          <SectionHeader title={es.members.reminderSection} />
          <Card style={styles.card}>
            <View style={styles.hourRow}>
              <View style={styles.hourText}>
                <AppText variant="caption" color={colors.textSecondary}>
                  {es.members.reminderHourLabel}
                </AppText>
                <AppText variant="subtitle">{formatReminderHour(selectedHour)}</AppText>
              </View>
              <Button
                title={es.members.changeHour}
                variant="secondary"
                size="small"
                icon="time-outline"
                onPress={() => setIsHourModalVisible(true)}
                disabled={isSavingHour}
              />
            </View>
            <AppText variant="caption" color={colors.textSecondary}>
              {es.members.reminderHelper}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {es.members.reminderHelperChange}
            </AppText>
            <Button
              title={isSavingHour ? es.members.savingHour : es.members.saveHour}
              icon="save-outline"
              loading={isSavingHour}
              disabled={isSavingHour}
              onPress={() => {
                void handleSaveHour();
              }}
            />
          </Card>
        </View>

        <ModalSheet
          visible={isHourModalVisible}
          title={es.members.selectHourTitle}
          onClose={() => setIsHourModalVisible(false)}
        >
          <View style={styles.hourOptions}>
            {hourOptions.map((option) => (
              <OptionRow
                key={option.hour}
                label={option.label}
                selected={selectedHour === option.hour}
                onPress={() => {
                  setSelectedHour(option.hour);
                  setIsHourModalVisible(false);
                }}
              />
            ))}
          </View>
        </ModalSheet>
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
  section: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  memberRow: {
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
  codeBlock: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
    borderWidth: borderWidths.thin,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryContainer,
  },
  codeText: {
    letterSpacing: spacing.xs,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  hourRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  hourText: {
    flex: 1,
    gap: spacing.xs,
  },
  hourOptions: {
    gap: spacing.xs,
  },
});

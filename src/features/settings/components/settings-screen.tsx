import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import { Divider } from '@/components/ui/divider';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { colors, layout, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  getUserAvatarUrl,
  getUserDisplayName,
  getUserEmail,
} from '@/features/auth/utils/user-display.utils';
import { useHousehold } from '@/features/household/hooks/use-household';
import { useMembers } from '@/features/members/hooks/use-members';
import {
  getMemberDisplayName,
  getRoleLabel,
} from '@/features/members/utils/member-copy.utils';
import { NotificationSettingsCard } from '@/features/notifications/components/notification-settings-card';
import { es } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';

export function SettingsScreen() {
  const router = useRouter();
  const { user, signOut, isSigningOut } = useAuth();
  const { status, household, role, errorMessage, refresh } = useHousehold();
  const membersQuery = useMembers();
  const isConfirmingSignOutRef = useRef(false);

  const displayName = getUserDisplayName(user);
  const email = getUserEmail(user);
  const avatarUrl = getUserAvatarUrl(user);
  const roleLabel =
    role === 'admin'
      ? es.common.role.admin
      : role === 'member'
        ? es.common.role.member
        : es.settings.nameFallback;

  const handleSignOutPress = async () => {
    if (isSigningOut || isConfirmingSignOutRef.current) {
      return;
    }
    isConfirmingSignOutRef.current = true;
    try {
      const confirmed = await showConfirmDialog({
        title: es.settings.signOutConfirmTitle,
        message: es.settings.signOutConfirmMessage,
        confirmLabel: es.settings.signOutConfirm,
        cancelLabel: es.settings.signOutCancel,
        destructive: true,
      });
      if (confirmed) {
        await signOut();
      }
    } finally {
      isConfirmingSignOutRef.current = false;
    }
  };

  if (status === 'loading') {
    return (
      <Screen>
        <LoadingState message={es.settings.loading} />
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen>
        <ErrorState
          title={es.settings.householdError}
          message={errorMessage ?? es.common.genericError}
          onRetry={() => {
            void refresh();
          }}
        />
      </Screen>
    );
  }

  const members = membersQuery.data ?? [];

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <AppText variant="title" accessibilityRole="header">
          {es.settings.title}
        </AppText>

        <View style={styles.section}>
          <SectionHeader title={es.settings.profileSection} />
          <Card>
            <View style={styles.profileRow}>
              <Avatar
                uri={avatarUrl}
                name={displayName}
                size={spacing.huge}
                accessibilityLabel={es.settings.profileSection}
              />
              <View style={styles.profileText}>
                <AppText variant="subtitle" numberOfLines={2}>
                  {displayName}
                </AppText>
                {email ? (
                  <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {email}
                  </AppText>
                ) : null}
              </View>
            </View>
            <Divider />
            <View style={styles.infoRow}>
              <AppText variant="label" color={colors.textSecondary}>
                {es.settings.emailLabel}
              </AppText>
              <AppText variant="body" numberOfLines={1}>
                {email}
              </AppText>
            </View>
            <View style={styles.infoRow}>
              <AppText variant="label" color={colors.textSecondary}>
                {es.settings.roleLabel}
              </AppText>
              <AppText variant="body">{roleLabel}</AppText>
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <SectionHeader title={es.settings.householdSection} />
          <Card>
            <View style={styles.infoRow}>
              <AppText variant="label" color={colors.textSecondary}>
                {es.settings.householdNameLabel}
              </AppText>
              <AppText variant="body">{household?.name ?? ''}</AppText>
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <SectionHeader title={es.settings.membersSection} />
          {membersQuery.isLoading && !membersQuery.data ? (
            <LoadingState message={es.common.loading} fullScreen={false} />
          ) : membersQuery.isError && !membersQuery.data ? (
            <View style={styles.errorBlock}>
              <Banner
                tone="error"
                message={
                  getErrorDisplayMessage(membersQuery.error) || es.settings.membersError
                }
              />
              <Button
                title={es.common.retry}
                variant="secondary"
                size="small"
                onPress={() => {
                  void membersQuery.refetch();
                }}
              />
            </View>
          ) : members.length === 0 ? (
            <Card>
              <AppText variant="body" color={colors.textSecondary}>
                {es.settings.membersEmpty}
              </AppText>
            </Card>
          ) : (
            <Card style={styles.membersCard}>
              {members.map((member, index) => {
                const memberName = getMemberDisplayName(member);
                return (
                  <View key={member.user_id} style={styles.memberBlock}>
                    {index > 0 ? <Divider /> : null}
                    <View style={styles.memberRow}>
                      <Avatar
                        uri={member.avatar_url}
                        name={memberName}
                        size={spacing.xxxl}
                      />
                      <AppText variant="body" style={styles.memberName} numberOfLines={2}>
                        {memberName}
                      </AppText>
                      <Badge
                        label={getRoleLabel(member.role)}
                        tone={member.role === 'admin' ? 'info' : 'neutral'}
                        icon={
                          member.role === 'admin'
                            ? 'shield-checkmark-outline'
                            : 'person-outline'
                        }
                      />
                    </View>
                  </View>
                );
              })}
            </Card>
          )}
        </View>

        <Button
          title={es.settings.historyLink}
          variant="secondary"
          icon="bar-chart-outline"
          onPress={() => router.push('/history')}
        />

        <NotificationSettingsCard />

        <Button
          title={isSigningOut ? es.settings.signingOut : es.settings.signOut}
          variant="destructive"
          icon="log-out-outline"
          loading={isSigningOut}
          disabled={isSigningOut}
          onPress={() => {
            void handleSignOutPress();
          }}
        />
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
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profileText: {
    flex: 1,
    gap: spacing.xs,
  },
  infoRow: {
    gap: spacing.xs,
  },
  errorBlock: {
    gap: spacing.sm,
  },
  membersCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  memberBlock: {
    gap: spacing.md,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberName: {
    flex: 1,
  },
});

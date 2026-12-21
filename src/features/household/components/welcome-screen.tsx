import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { showConfirmDialog } from '@/components/ui/confirm-dialog';
import { colors, layout, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  getUserAvatarUrl,
  getUserDisplayName,
  getUserEmail,
} from '@/features/auth/utils/user-display.utils';
import { es } from '@/i18n/es';

export function WelcomeScreen() {
  const { user, signOut, isSigningOut } = useAuth();
  const { push } = useRouter();
  const isSigningOutRef = useRef(false);

  const displayName = getUserDisplayName(user);
  const email = getUserEmail(user);
  const avatarUrl = getUserAvatarUrl(user);

  const handleCreatePress = () => {
    push('/create-household');
  };

  const handleJoinPress = () => {
    push('/join-household');
  };

  const handleSignOutPress = async () => {
    if (isSigningOutRef.current) {
      return;
    }
    isSigningOutRef.current = true;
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
      isSigningOutRef.current = false;
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.header}>
          <AppText variant="title" accessibilityRole="header">
            {es.appName}
          </AppText>
          <AppText variant="subtitle">{es.onboarding.welcome.title}</AppText>
          <AppText variant="body" color={colors.textSecondary}>
            {es.onboarding.welcome.subtitle}
          </AppText>
        </View>

        <Card>
          <AppText variant="label" color={colors.textSecondary}>
            {es.onboarding.welcome.accountLabel}
          </AppText>
          <View style={styles.accountRow}>
            <Avatar
              uri={avatarUrl}
              name={displayName}
              accessibilityLabel={es.onboarding.welcome.accountLabel}
            />
            <View style={styles.accountText}>
              <AppText variant="body" numberOfLines={1}>
                {displayName}
              </AppText>
              {email ? (
                <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {email}
                </AppText>
              ) : null}
            </View>
          </View>
        </Card>

        <View style={styles.actions}>
          <Button
            title={es.onboarding.welcome.createButton}
            icon="add-circle-outline"
            onPress={handleCreatePress}
          />
          <Button
            title={es.onboarding.welcome.joinButton}
            variant="secondary"
            icon="key-outline"
            onPress={handleJoinPress}
          />
        </View>

        <Button
          title={isSigningOut ? es.settings.signingOut : es.onboarding.welcome.signOut}
          variant="ghost"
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
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xl,
  },
  header: {
    gap: spacing.sm,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  accountText: {
    flex: 1,
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.md,
  },
});

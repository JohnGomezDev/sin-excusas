import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { colors, spacing } from '@/constants/theme';
import { useNotifications } from '@/features/notifications/hooks/use-notifications';
import { es } from '@/i18n/es';

export function NotificationSettingsCard() {
  const {
    permissionState,
    canAskAgain,
    registrationState,
    requestPermission,
    openSystemSettings,
    retryRegistration,
  } = useNotifications();

  const isGranted = permissionState === 'granted';
  const isUnavailable = registrationState === 'unavailable';
  const isRegistered = isGranted && registrationState === 'registered';
  const isDenied = permissionState === 'denied';
  const canRequestPermission =
    (permissionState === 'undetermined' || isDenied) && canAskAgain && !isUnavailable;

  const statusLabel = isRegistered
    ? es.notifications.statusActive
    : isUnavailable
      ? es.notifications.statusUnavailable
      : isGranted
        ? es.notifications.statusUnregistered
        : es.notifications.statusDisabled;

  return (
    <View style={styles.section}>
      <SectionHeader title={es.notifications.settingsSection} />
      <Card style={styles.card}>
        <Badge
          label={statusLabel}
          tone={isRegistered ? 'success' : isUnavailable ? 'neutral' : 'warning'}
          icon={
            isRegistered
              ? 'notifications-outline'
              : isUnavailable
                ? 'phone-portrait-outline'
                : 'notifications-off-outline'
          }
        />
        <AppText variant="body" color={colors.textSecondary}>
          {es.notifications.explanation}
        </AppText>

        {isGranted && registrationState === 'error' ? (
          <Banner tone="error" message={es.notifications.registrationError} />
        ) : null}

        {isGranted && !isRegistered && !isUnavailable ? (
          <Button
            title={
              registrationState === 'registering'
                ? es.notifications.registering
                : es.notifications.retryRegistration
            }
            variant="secondary"
            icon="refresh-outline"
            loading={registrationState === 'registering'}
            disabled={registrationState === 'registering'}
            onPress={() => {
              void retryRegistration();
            }}
          />
        ) : null}

        {canRequestPermission ? (
          <Button
            title={es.notifications.enable}
            icon="notifications-outline"
            onPress={() => {
              void requestPermission();
            }}
          />
        ) : null}

        {isDenied && !isUnavailable ? (
          <Button
            title={es.notifications.openSettings}
            variant="secondary"
            icon="settings-outline"
            onPress={() => {
              void openSystemSettings();
            }}
          />
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});

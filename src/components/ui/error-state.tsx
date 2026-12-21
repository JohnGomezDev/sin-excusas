import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { colors, iconSizes, spacing } from '@/constants/theme';
import { es } from '@/i18n/es';

type ErrorStateProps = {
  message?: string;
  title?: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export function ErrorState({
  message,
  title = es.common.genericErrorTitle,
  onRetry,
  retryLabel = es.common.retry,
}: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <Ionicons name="alert-circle-outline" size={iconSizes.xl} color={colors.danger} />
      <AppText variant="subtitle" align="center" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="body" color={colors.textSecondary} align="center">
        {message ?? es.common.genericError}
      </AppText>
      {onRetry ? (
        <Button
          title={retryLabel}
          variant="secondary"
          icon="refresh-outline"
          onPress={onRetry}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xxl,
  },
  action: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
  },
});

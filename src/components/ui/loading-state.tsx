import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { colors, spacing } from '@/constants/theme';
import { es } from '@/i18n/es';

type LoadingStateProps = {
  message?: string;
  fullScreen?: boolean;
};

export function LoadingState({ message = es.common.loading, fullScreen = true }: LoadingStateProps) {
  return (
    <View
      style={[styles.container, fullScreen ? styles.fullScreen : null]}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <ActivityIndicator size="large" color={colors.link} />
      <AppText variant="body" color={colors.textSecondary} align="center">
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xxl,
  },
  fullScreen: {
    flex: 1,
  },
});

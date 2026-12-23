import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/app-text';
import { colors, iconSizes, radii, spacing } from '@/constants/theme';
import { es } from '@/i18n/es';
import type { BannerTone } from '@/types/ui.types';

type IconName = ComponentProps<typeof Ionicons>['name'];

type BannerProps = {
  message: string;
  tone?: BannerTone;
  onDismiss?: () => void;
  dismissLabel?: string;
};

type BannerTheme = {
  backgroundColor: string;
  foregroundColor: string;
  icon: IconName;
};

const TONE_THEMES: Record<BannerTone, BannerTheme> = {
  info: {
    backgroundColor: colors.infoContainer,
    foregroundColor: colors.info,
    icon: 'information-circle-outline',
  },
  success: {
    backgroundColor: colors.successContainer,
    foregroundColor: colors.successText,
    icon: 'checkmark-circle-outline',
  },
  warning: {
    backgroundColor: colors.warningContainer,
    foregroundColor: colors.warningText,
    icon: 'warning-outline',
  },
  error: {
    backgroundColor: colors.dangerContainer,
    foregroundColor: colors.danger,
    icon: 'alert-circle-outline',
  },
};

export function Banner({
  message,
  tone = 'info',
  onDismiss,
  dismissLabel = es.common.close,
}: BannerProps) {
  const theme = TONE_THEMES[tone];

  return (
    <View
      style={[styles.container, { backgroundColor: theme.backgroundColor }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Ionicons name={theme.icon} size={iconSizes.md} color={theme.foregroundColor} />
      <AppText variant="body" color={theme.foregroundColor} style={styles.message}>
        {message}
      </AppText>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          hitSlop={spacing.sm}
        >
          <Ionicons name="close" size={iconSizes.md} color={theme.foregroundColor} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    borderCurve: 'continuous',
  },
  message: {
    flex: 1,
  },
});

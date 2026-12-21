import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/app-text';
import {
  borderWidths,
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  iconSizes,
  layout,
  lineHeights,
  radii,
  spacing,
} from '@/constants/theme';
import type { BadgeTone } from '@/types/ui.types';

type IconName = ComponentProps<typeof Ionicons>['name'];

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
};

type ToneTheme = {
  backgroundColor: string;
  foregroundColor: string;
  borderColor: string;
};

function mapTone(tone: BadgeTone): ToneTheme {
  switch (tone) {
    case 'neutral':
      return {
        backgroundColor: colors.surfaceVariant,
        foregroundColor: colors.textTertiary,
        borderColor: colors.inputBorder,
      };
    case 'info':
      return {
        backgroundColor: colors.infoContainer,
        foregroundColor: colors.info,
        borderColor: colors.info,
      };
    case 'success':
      return {
        backgroundColor: colors.successContainer,
        foregroundColor: colors.successText,
        borderColor: colors.success,
      };
    case 'warning':
      return {
        backgroundColor: colors.warningContainer,
        foregroundColor: colors.warningText,
        borderColor: colors.warning,
      };
    case 'danger':
      return {
        backgroundColor: colors.dangerContainer,
        foregroundColor: colors.danger,
        borderColor: colors.danger,
      };
    default: {
      const status = colors.status[tone];
      return {
        backgroundColor: status.background,
        foregroundColor: status.foreground,
        borderColor: status.border,
      };
    }
  }
}

export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  const theme = mapTone(tone);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.backgroundColor,
          borderColor: theme.borderColor,
        },
      ]}
      accessibilityLabel={label}
      accessibilityRole="text"
    >
      {icon ? <Ionicons name={icon} size={iconSizes.sm} color={theme.foregroundColor} /> : null}
      <AppText variant="caption" color={theme.foregroundColor} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: layout.badgePaddingVertical,
    borderRadius: radii.badge,
    borderWidth: borderWidths.thin,
  },
  label: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.xs,
    lineHeight: lineHeights.xs,
    fontWeight: fontWeights.semibold,
  },
});

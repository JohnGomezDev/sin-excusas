import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/app-text';
import {
  borderWidths,
  colors,
  iconSizes,
  layout,
  radii,
  spacing,
} from '@/constants/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type ButtonSize = 'default' | 'small';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
};

type VariantTheme = {
  backgroundColor: string;
  pressedBackgroundColor: string;
  labelColor: string;
  pressedLabelColor: string;
  borderColor?: string;
  pressedBorderColor?: string;
  disabledBackgroundColor: string;
  disabledLabelColor: string;
  disabledBorderColor?: string;
  disabledOpacity: number;
};

const VARIANT_THEMES: Record<ButtonVariant, VariantTheme> = {
  primary: {
    backgroundColor: colors.primary,
    pressedBackgroundColor: colors.primaryPressed,
    labelColor: colors.onPrimary,
    pressedLabelColor: colors.onPrimary,
    disabledBackgroundColor: colors.textTertiary,
    disabledLabelColor: colors.onPrimary,
    disabledOpacity: 0.6,
  },
  secondary: {
    backgroundColor: colors.transparent,
    pressedBackgroundColor: colors.primaryContainer,
    labelColor: colors.textSecondary,
    pressedLabelColor: colors.textSecondary,
    borderColor: colors.textSecondary,
    pressedBorderColor: colors.primary,
    disabledBackgroundColor: colors.transparent,
    disabledLabelColor: colors.textTertiary,
    disabledBorderColor: colors.textTertiary,
    disabledOpacity: 0.55,
  },
  ghost: {
    backgroundColor: colors.transparent,
    pressedBackgroundColor: colors.infoContainer,
    labelColor: colors.link,
    pressedLabelColor: colors.linkPressed,
    disabledBackgroundColor: colors.transparent,
    disabledLabelColor: colors.link,
    disabledOpacity: 0.55,
  },
  destructive: {
    backgroundColor: colors.danger,
    pressedBackgroundColor: colors.dangerPressed,
    labelColor: colors.white,
    pressedLabelColor: colors.white,
    disabledBackgroundColor: colors.textTertiary,
    disabledLabelColor: colors.white,
    disabledOpacity: 0.6,
  },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled = false,
  icon,
  style,
  testID,
  accessibilityLabel,
}: ButtonProps) {
  const theme = VARIANT_THEMES[variant];
  const isInteractionDisabled = disabled || loading;

  const handlePress = () => {
    if (isInteractionDisabled) {
      return;
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={isInteractionDisabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isInteractionDisabled, busy: loading }}
      style={({ pressed }) => {
        const hasBorder = Boolean(
          disabled ? theme.disabledBorderColor ?? theme.borderColor : theme.borderColor,
        );
        return [
          styles.base,
          size === 'small' ? styles.small : styles.default,
          variant === 'ghost' ? styles.ghost : null,
          {
            backgroundColor: disabled
              ? theme.disabledBackgroundColor
              : pressed
                ? theme.pressedBackgroundColor
                : theme.backgroundColor,
            borderColor: disabled
              ? theme.disabledBorderColor ?? colors.transparent
              : theme.borderColor
                ? pressed && theme.pressedBorderColor
                  ? theme.pressedBorderColor
                  : theme.borderColor
                : colors.transparent,
            borderWidth: hasBorder ? borderWidths.thin : 0,
            opacity: disabled ? theme.disabledOpacity : 1,
          },
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const labelColor = disabled
          ? theme.disabledLabelColor
          : pressed
            ? theme.pressedLabelColor
            : theme.labelColor;
        return (
          <>
            {loading ? (
              <ActivityIndicator size="small" color={labelColor} />
            ) : icon ? (
              <Ionicons name={icon} size={iconSizes.md} color={labelColor} />
            ) : null}
            <AppText variant="button" color={labelColor} numberOfLines={1}>
              {title}
            </AppText>
          </>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.button,
    borderCurve: 'continuous',
  },
  default: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  ghost: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  small: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});

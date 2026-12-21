import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  borderWidths,
  colors,
  iconSizes,
  layout,
  radii,
} from '@/constants/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
type IconButtonVariant = 'ghost' | 'primary' | 'secondary' | 'danger';

type IconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  variant?: IconButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type IconButtonTheme = {
  backgroundColor: string;
  pressedBackgroundColor: string;
  iconColor: string;
  borderColor?: string;
};

const VARIANT_THEMES: Record<IconButtonVariant, IconButtonTheme> = {
  ghost: {
    backgroundColor: colors.transparent,
    pressedBackgroundColor: colors.primaryContainer,
    iconColor: colors.textSecondary,
  },
  primary: {
    backgroundColor: colors.primary,
    pressedBackgroundColor: colors.primaryPressed,
    iconColor: colors.onPrimary,
  },
  secondary: {
    backgroundColor: colors.transparent,
    pressedBackgroundColor: colors.primaryContainer,
    iconColor: colors.textSecondary,
    borderColor: colors.textSecondary,
  },
  danger: {
    backgroundColor: colors.danger,
    pressedBackgroundColor: colors.dangerPressed,
    iconColor: colors.white,
  },
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'ghost',
  disabled = false,
  style,
  testID,
}: IconButtonProps) {
  const theme = VARIANT_THEMES[variant];

  const handlePress = () => {
    if (disabled) {
      return;
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: disabled
            ? colors.transparent
            : pressed
              ? theme.pressedBackgroundColor
              : theme.backgroundColor,
          borderColor: theme.borderColor ?? colors.transparent,
          borderWidth: theme.borderColor ? borderWidths.thin : 0,
        },
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      <Ionicons
        name={icon}
        size={iconSizes.lg}
        color={disabled ? colors.textDisabled : theme.iconColor}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
  },
  disabled: {
    opacity: 0.55,
  },
});

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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

type OptionRowProps = {
  label: string;
  description?: string;
  selected?: boolean;
  onPress: () => void;
  left?: ReactNode;
  right?: ReactNode;
  accessibilityLabel?: string;
  accessibilityRole?: 'radio' | 'button' | 'checkbox';
  disabled?: boolean;
};

export function OptionRow({
  label,
  description,
  selected = false,
  onPress,
  left,
  right,
  accessibilityLabel,
  accessibilityRole = 'radio',
  disabled = false,
}: OptionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={
        accessibilityRole === 'button' ? { disabled } : { checked: selected, disabled }
      }
      style={({ pressed }) => [
        styles.container,
        selected ? styles.selected : null,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      {left ? <View>{left}</View> : null}
      <View style={styles.texts}>
        <AppText variant="body" numberOfLines={2}>
          {label}
        </AppText>
        {description ? (
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
            {description}
          </AppText>
        ) : null}
      </View>
      {right ? (
        <View>{right}</View>
      ) : (
        <Ionicons
          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
          size={iconSizes.lg}
          color={selected ? colors.primary : colors.textTertiary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    borderWidth: borderWidths.thin,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  disabled: {
    opacity: 0.55,
  },
  texts: {
    flex: 1,
    gap: spacing.xs,
  },
});

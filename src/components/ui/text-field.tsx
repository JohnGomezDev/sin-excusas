import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { AppText } from '@/components/ui/app-text';
import {
  borderWidths,
  colors,
  layout,
  radii,
  shadows,
  spacing,
  typography,
} from '@/constants/theme';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  helperText?: string;
  error?: string | null;
  multiline?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function TextField({
  label,
  helperText,
  error,
  multiline = false,
  containerStyle,
  onFocus,
  onBlur,
  editable = true,
  ...rest
}: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus: TextInputProps['onFocus'] = (event) => {
    setIsFocused(true);
    onFocus?.(event);
  };

  const handleBlur: TextInputProps['onBlur'] = (event) => {
    setIsFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      <AppText variant="label" color={colors.textPrimary}>
        {label}
      </AppText>
      <TextInput
        {...rest}
        editable={editable}
        multiline={multiline}
        onFocus={handleFocus}
        onBlur={handleBlur}
        accessibilityLabel={rest.accessibilityLabel ?? label}
        accessibilityHint={error ?? helperText}
        placeholderTextColor={colors.placeholder}
        style={[
          styles.input,
          multiline ? styles.multiline : null,
          isFocused ? styles.focused : null,
          error ? styles.error : null,
          !editable ? styles.disabled : null,
        ]}
      />
      {error ? (
        <AppText variant="caption" color={colors.danger} accessibilityRole="alert">
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color={colors.textTertiary}>
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  input: {
    minHeight: layout.inputMinHeight,
    borderWidth: borderWidths.thin,
    borderColor: colors.inputBorder,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    ...typography.body,
  },
  multiline: {
    minHeight: layout.multilineMinHeight,
    textAlignVertical: 'top',
  },
  focused: {
    borderColor: colors.link,
    borderWidth: borderWidths.thick,
    ...shadows.focus,
  },
  error: {
    borderColor: colors.danger,
    borderWidth: borderWidths.thin,
    backgroundColor: colors.inputErrorBackground,
  },
  disabled: {
    backgroundColor: colors.surfaceVariant,
    color: colors.textDisabled,
    opacity: 0.6,
  },
});

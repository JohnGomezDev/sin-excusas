import { StyleSheet, View, type ViewProps } from 'react-native';
import { borderWidths, colors, radii, shadows, spacing } from '@/constants/theme';

type CardProps = ViewProps;

export function Card({ style, children, ...rest }: CardProps) {
  return (
    <View {...rest} style={[styles.card, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    borderWidth: borderWidths.thin,
    borderColor: colors.border,
    padding: spacing.xxl,
    gap: spacing.lg,
    ...shadows.sm,
  },
});

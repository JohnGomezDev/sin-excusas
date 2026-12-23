import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { borderWidths, colors } from '@/constants/theme';

type DividerProps = {
  style?: StyleProp<ViewStyle>;
};

export function Divider({ style }: DividerProps) {
  return <View style={[styles.divider, style]} accessibilityRole="none" />;
}

const styles = StyleSheet.create({
  divider: {
    height: borderWidths.thin,
    backgroundColor: colors.divider,
    alignSelf: 'stretch',
  },
});

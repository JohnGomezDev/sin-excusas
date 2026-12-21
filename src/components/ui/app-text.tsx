import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, typography } from '@/constants/theme';

type AppTextVariant = keyof typeof typography;

type AppTextProps = Omit<TextProps, 'style'> & {
  variant?: AppTextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: TextProps['style'];
};

export function AppText({
  variant = 'body',
  color = colors.textPrimary,
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[
        typography[variant],
        { color },
        align ? { textAlign: align } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

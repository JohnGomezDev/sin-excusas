import { Stack } from 'expo-router';
import { colors, fontFamilies, fontSizes, fontWeights } from '@/constants/theme';
import { es } from '@/i18n/es';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          color: colors.textPrimary,
          fontFamily: fontFamilies.heading,
          fontSize: fontSizes.lg,
          fontWeight: fontWeights.bold,
        },
        headerTitleAlign: 'center',
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="create-household" options={{ title: es.onboarding.create.title }} />
      <Stack.Screen name="join-household" options={{ title: es.onboarding.join.title }} />
    </Stack>
  );
}

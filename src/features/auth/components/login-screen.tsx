import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Screen } from '@/components/ui/screen';
import { colors, iconSizes, layout, radii, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { es } from '@/i18n/es';

export function LoginScreen() {
  const { signInWithGoogle, isSigningIn, authError, clearAuthError } = useAuth();

  const handleGooglePress = () => {
    clearAuthError();
    void signInWithGoogle();
  };

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Ionicons name="home-outline" size={iconSizes.xl} color={colors.gold} />
          </View>
          <AppText variant="title" align="center" accessibilityRole="header">
            {es.auth.login.title}
          </AppText>
          <AppText variant="body" color={colors.textSecondary} align="center">
            {es.auth.login.tagline}
          </AppText>
        </View>

        <Card style={styles.card}>
          <FormError message={authError} />
          <Button
            title={isSigningIn ? es.auth.login.googleLoading : es.auth.login.googleButton}
            variant="primary"
            icon="logo-google"
            loading={isSigningIn}
            onPress={handleGooglePress}
          />
          <AppText variant="caption" color={colors.textTertiary} align="center">
            {es.auth.login.googleOnlyNote}
          </AppText>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.md,
  },
  logo: {
    width: layout.brandMarkSize,
    height: layout.brandMarkSize,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    gap: spacing.lg,
  },
});

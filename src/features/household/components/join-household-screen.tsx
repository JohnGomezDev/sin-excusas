import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, layout, spacing } from '@/constants/theme';
import { useJoinHousehold } from '@/features/household/hooks/use-join-household';
import {
  isValidInviteCode,
  normalizeInviteCode,
} from '@/features/household/lib/invite-code';
import { getErrorDisplayMessage } from '@/lib/errors';
import { es } from '@/i18n/es';

export function JoinHouseholdScreen() {
  const { mutateAsync, isPending } = useJoinHousehold();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const handleChangeText = (value: string) => {
    setCode(normalizeInviteCode(value));
    if (codeError) {
      setCodeError(null);
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const handleSubmit = async () => {
    if (isPending || isSubmittingRef.current) {
      return;
    }
    const normalized = normalizeInviteCode(code);
    if (!isValidInviteCode(normalized)) {
      setCodeError(es.onboarding.join.invalidCode);
      return;
    }

    setCodeError(null);
    setServerError(null);
    isSubmittingRef.current = true;
    try {
      await mutateAsync(normalized);
    } catch (error) {
      setServerError(getErrorDisplayMessage(error));
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <AppText variant="body" color={colors.textSecondary}>
          {es.onboarding.join.subtitle}
        </AppText>

        <FormError message={serverError} />

        <TextField
          label={es.onboarding.join.codeLabel}
          placeholder={es.onboarding.join.codePlaceholder}
          helperText={es.onboarding.join.codeHelper}
          error={codeError}
          value={code}
          onChangeText={handleChangeText}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          textContentType="oneTimeCode"
          returnKeyType="done"
          onSubmitEditing={() => {
            void handleSubmit();
          }}
          editable={!isPending}
        />

        <Button
          title={isPending ? es.onboarding.join.submitting : es.onboarding.join.submit}
          loading={isPending}
          onPress={() => {
            void handleSubmit();
          }}
        />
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
    gap: spacing.lg,
  },
});

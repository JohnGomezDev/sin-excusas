import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, layout, spacing } from '@/constants/theme';
import { useCreateHousehold } from '@/features/household/hooks/use-create-household';
import {
  normalizeHouseholdName,
  validateHouseholdName,
} from '@/features/household/lib/invite-code';
import { getErrorDisplayMessage } from '@/lib/errors';
import { es } from '@/i18n/es';

export function CreateHouseholdScreen() {
  const { mutateAsync, isPending } = useCreateHousehold();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const handleChangeText = (value: string) => {
    setName(value);
    if (nameError) {
      setNameError(null);
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const handleSubmit = async () => {
    if (isPending || isSubmittingRef.current) {
      return;
    }
    const normalized = normalizeHouseholdName(name);
    const validationError = validateHouseholdName(normalized);
    if (validationError) {
      setNameError(
        validationError === 'required'
          ? es.onboarding.create.nameRequired
          : es.onboarding.create.nameTooLong,
      );
      return;
    }

    setNameError(null);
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
          {es.onboarding.create.subtitle}
        </AppText>

        <FormError message={serverError} />

        <TextField
          label={es.onboarding.create.nameLabel}
          placeholder={es.onboarding.create.namePlaceholder}
          helperText={es.onboarding.create.nameHelper}
          error={nameError}
          value={name}
          onChangeText={handleChangeText}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => {
            void handleSubmit();
          }}
          editable={!isPending}
        />

        <Button
          title={isPending ? es.onboarding.create.submitting : es.onboarding.create.submit}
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

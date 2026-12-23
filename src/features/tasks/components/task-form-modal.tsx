import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { ModalSheet } from '@/components/ui/modal-sheet';
import { TextField } from '@/components/ui/text-field';
import { colors, spacing } from '@/constants/theme';
import {
  normalizeTaskName,
  validateTaskName,
} from '@/features/tasks/lib/task-validation';
import { es, formatMessage } from '@/i18n/es';
import { getErrorDisplayMessage } from '@/lib/errors';

type TaskFormModalProps = {
  visible: boolean;
  mode: 'create' | 'rename';
  initialName?: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
};

export function TaskFormModal({
  visible,
  mode,
  initialName = '',
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const [name, setName] = useState(initialName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const handleChange = (value: string) => {
    setName(value);
    if (nameError) {
      setNameError(null);
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const handleSubmit = async () => {
    if (isSubmittingRef.current) {
      return;
    }
    const normalized = normalizeTaskName(name);
    const validationError = validateTaskName(normalized);
    if (validationError) {
      setNameError(
        validationError === 'required'
          ? es.tasks.nameRequired
          : es.tasks.nameTooLong,
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setNameError(null);
    setServerError(null);
    try {
      await onSubmit(normalized);
      onClose();
    } catch (error) {
      setServerError(getErrorDisplayMessage(error));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title={mode === 'create' ? es.tasks.createTitle : es.tasks.editTitle}
      onClose={onClose}
      footer={
        <View style={styles.actions}>
          <Button
            title={es.common.cancel}
            variant="secondary"
            onPress={onClose}
            disabled={isSubmitting}
            style={styles.action}
          />
          <Button
            title={
              isSubmitting
                ? mode === 'create'
                  ? es.tasks.creating
                  : es.tasks.renaming
                : mode === 'create'
                  ? es.tasks.createSubmit
                  : es.tasks.renameSubmit
            }
            loading={isSubmitting}
            disabled={isSubmitting}
            onPress={() => {
              void handleSubmit();
            }}
            style={styles.action}
          />
        </View>
      }
    >
      <FormError message={serverError} />
      <TextField
        label={es.tasks.nameLabel}
        placeholder={es.tasks.namePlaceholder}
        value={name}
        onChangeText={handleChange}
        autoCapitalize="sentences"
        autoCorrect={false}
        returnKeyType="done"
        editable={!isSubmitting}
        error={nameError}
        helperText={formatMessage(es.tasks.characterCount, { count: name.length })}
        onSubmitEditing={() => {
          void handleSubmit();
        }}
      />
      <AppText variant="caption" color={colors.textTertiary}>
        {es.tasks.nameHelper}
      </AppText>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
});

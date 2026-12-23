import { Alert } from 'react-native';
import { es } from '@/i18n/es';
import type { ConfirmDialogOptions } from '@/types/ui.types';

export function showConfirmDialog({
  title,
  message,
  confirmLabel = es.common.confirm,
  cancelLabel = es.common.cancel,
  destructive = false,
}: ConfirmDialogOptions): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        {
          text: cancelLabel,
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: confirmLabel,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      {
        cancelable: true,
        onDismiss: () => resolve(false),
      },
    );
  });
}

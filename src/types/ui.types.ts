export type ConfirmDialogOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

export type BadgeTone =
  | 'pending'
  | 'completed'
  | 'overdue'
  | 'swapped'
  | 'canceled'
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger';

export type BannerTone = 'info' | 'success' | 'warning' | 'error';

export type SegmentedOption<T extends string> = {
  label: string;
  value: T;
  accessibilityLabel?: string;
};

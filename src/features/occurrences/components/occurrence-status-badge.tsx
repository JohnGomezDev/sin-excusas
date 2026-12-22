import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/badge';
import { spacing } from '@/constants/theme';
import { deriveOccurrenceState } from '@/lib/occurrence-state';
import { es } from '@/i18n/es';
import type { BadgeTone } from '@/types/ui.types';

type IconName = ComponentProps<typeof Ionicons>['name'];

type OccurrenceStatusBadgeProps = {
  status: string;
  occurrenceDate: string;
  businessDate: string;
  isFromSwap?: boolean;
  showSwapped?: boolean;
};

type StatusTheme = {
  tone: BadgeTone;
  label: string;
  icon: IconName;
};

function getStatusTheme(
  status: string,
  occurrenceDate: string,
  businessDate: string,
): StatusTheme {
  const state = deriveOccurrenceState(status, occurrenceDate, businessDate);
  if (state === 'completed') {
    return {
      tone: 'completed',
      label: es.occurrences.statusLabels.completed,
      icon: 'checkmark-circle-outline',
    };
  }
  if (state === 'overdue') {
    return {
      tone: 'overdue',
      label: es.occurrences.statusLabels.overdue,
      icon: 'alert-circle-outline',
    };
  }
  return {
    tone: 'pending',
    label: es.occurrences.statusLabels.pending,
    icon: 'time-outline',
  };
}

export function OccurrenceStatusBadge({
  status,
  occurrenceDate,
  businessDate,
  isFromSwap = false,
  showSwapped = true,
}: OccurrenceStatusBadgeProps) {
  const theme = getStatusTheme(status, occurrenceDate, businessDate);

  return (
    <View style={styles.row}>
      <Badge label={theme.label} tone={theme.tone} icon={theme.icon} />
      {showSwapped && isFromSwap ? (
        <Badge
          label={es.common.status.swapped}
          tone="swapped"
          icon="swap-horizontal-outline"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
});

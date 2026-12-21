import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';
import { es } from '@/i18n/es';

type IconName = ComponentProps<typeof Ionicons>['name'];

type PlaceholderScreenProps = {
  icon: IconName;
  description: string;
};

export function PlaceholderScreen({ icon, description }: PlaceholderScreenProps) {
  return (
    <Screen>
      <EmptyState icon={icon} title={es.common.comingSoon} description={description} />
    </Screen>
  );
}

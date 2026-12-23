import type { PropsWithChildren } from 'react';
import { Redirect } from 'expo-router';
import { useHousehold } from '@/features/household/hooks/use-household';

export function RequireAdmin({ children }: PropsWithChildren) {
  const { isAdmin } = useHousehold();

  if (!isAdmin) {
    return <Redirect href="/today" />;
  }

  return children;
}

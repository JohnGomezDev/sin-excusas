import { useContext } from 'react';
import { HouseholdContext } from '@/providers/household-provider';
import type { HouseholdContextValue } from '@/types/household.types';

export function useHousehold(): HouseholdContextValue {
  const context = useContext(HouseholdContext);
  if (!context) {
    throw new Error('useHousehold must be used within a HouseholdProvider');
  }
  return context;
}

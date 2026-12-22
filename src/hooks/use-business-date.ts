import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { getBusinessDate } from '@/lib/dates';
import type { DateOnly } from '@/types/date.types';

const BUSINESS_DATE_CHECK_MS = 30_000;

export function useBusinessDate(): {
  businessDate: DateOnly;
  refreshBusinessDate: () => DateOnly;
} {
  const [businessDate, setBusinessDate] = useState<DateOnly>(() => getBusinessDate());

  const refreshBusinessDate = useCallback(() => {
    const next = getBusinessDate();
    setBusinessDate((previous) => (previous === next ? previous : next));
    return next;
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        refreshBusinessDate();
      }
    });
    const interval = setInterval(refreshBusinessDate, BUSINESS_DATE_CHECK_MS);
    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [refreshBusinessDate]);

  return { businessDate, refreshBusinessDate };
}

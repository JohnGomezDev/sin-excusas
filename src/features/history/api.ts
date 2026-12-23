import { supabase } from '@/lib/supabase';
import { fetchHouseholdOccurrences } from '@/features/calendar/api';
import type { ComplianceMetric } from '@/types/compliance.types';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

export async function fetchCompliance(
  fromDate: string,
  toDate: string,
): Promise<ComplianceMetric[]> {
  const { data, error } = await supabase.rpc('get_household_compliance', {
    p_from: fromDate,
    p_to: toDate,
  });
  if (error) {
    throw error;
  }
  return data ?? [];
}

export async function fetchHistoryOccurrences(
  fromDate: string,
  toDate: string,
): Promise<HouseholdOccurrence[]> {
  return fetchHouseholdOccurrences(fromDate, toDate);
}

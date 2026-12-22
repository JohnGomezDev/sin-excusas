import { supabase } from '@/lib/supabase';
import type { HouseholdOccurrence } from '@/features/calendar/types/calendar.types';

const HOUSEHOLD_OCCURRENCE_SELECT =
  '*, task:tasks(id, name), assignee:profiles!occurrences_assignee_id_fkey(id, full_name, avatar_url)';

export async function fetchHouseholdOccurrences(
  fromDate: string,
  toDate: string,
): Promise<HouseholdOccurrence[]> {
  const { data, error } = await supabase
    .from('occurrences')
    .select(HOUSEHOLD_OCCURRENCE_SELECT)
    .gte('occurrence_date', fromDate)
    .lte('occurrence_date', toDate)
    .order('occurrence_date', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }
  return (data ?? []) as unknown as HouseholdOccurrence[];
}

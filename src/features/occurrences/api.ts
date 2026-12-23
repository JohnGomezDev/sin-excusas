import { addDays } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Occurrence } from '@/types/occurrence.types';
import type {
  OccurrenceDetail,
  OccurrenceWithTask,
} from '@/features/occurrences/types/occurrence.types';

const OCCURRENCE_WITH_TASK_SELECT = '*, task:tasks(id, name)';
const OCCURRENCE_DETAIL_SELECT =
  '*, task:tasks(id, name), assignee:profiles!occurrences_assignee_id_fkey(id, full_name, avatar_url)';

export async function fetchMyOccurrencesForDate(
  householdId: string,
  userId: string,
  date: string,
): Promise<OccurrenceWithTask[]> {
  const { data, error } = await supabase
    .from('occurrences')
    .select(OCCURRENCE_WITH_TASK_SELECT)
    .eq('household_id', householdId)
    .eq('assignee_id', userId)
    .eq('occurrence_date', date)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }
  return (data ?? []) as unknown as OccurrenceWithTask[];
}

export async function fetchMyUpcomingOccurrences(
  householdId: string,
  userId: string,
  fromDate: string,
  days = 7,
): Promise<OccurrenceWithTask[]> {
  const toDate = addDays(fromDate, days - 1);
  const { data, error } = await supabase
    .from('occurrences')
    .select(OCCURRENCE_WITH_TASK_SELECT)
    .eq('household_id', householdId)
    .eq('assignee_id', userId)
    .gte('occurrence_date', fromDate)
    .lte('occurrence_date', toDate)
    .order('occurrence_date', { ascending: true });

  if (error) {
    throw error;
  }
  return (data ?? []) as unknown as OccurrenceWithTask[];
}

export async function fetchMyOverdueOccurrences(
  householdId: string,
  userId: string,
  beforeDate: string,
  limit = 10,
): Promise<OccurrenceWithTask[]> {
  const { data, error } = await supabase
    .from('occurrences')
    .select(OCCURRENCE_WITH_TASK_SELECT)
    .eq('household_id', householdId)
    .eq('assignee_id', userId)
    .eq('status', 'pending')
    .lt('occurrence_date', beforeDate)
    .order('occurrence_date', { ascending: false })
    .limit(limit);

  if (error) {
    throw error;
  }
  return (data ?? []) as unknown as OccurrenceWithTask[];
}

export async function fetchOccurrenceById(occurrenceId: string): Promise<OccurrenceDetail | null> {
  const { data, error } = await supabase
    .from('occurrences')
    .select(OCCURRENCE_DETAIL_SELECT)
    .eq('id', occurrenceId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return (data as unknown as OccurrenceDetail | null) ?? null;
}

export async function completeOccurrence(occurrenceId: string): Promise<Occurrence> {
  const { data, error } = await supabase.rpc('complete_occurrence', {
    p_occurrence_id: occurrenceId,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function uncompleteOccurrence(occurrenceId: string): Promise<Occurrence> {
  const { data, error } = await supabase.rpc('uncomplete_occurrence', {
    p_occurrence_id: occurrenceId,
  });
  if (error) {
    throw error;
  }
  return data;
}

import { supabase } from '@/lib/supabase';
import type { Occurrence } from '@/types/occurrence.types';
import type { SwapRequest } from '@/types/swap.types';
import type {
  SwapCandidate,
  SwapProfileSummary,
  SwapRequestWithDetails,
} from '@/features/swaps/types/swap.types';

const SWAP_REQUEST_SELECT = '*, task:tasks(id, name)';
const SWAP_REQUEST_BASE_SELECT = '*, task:tasks(id, name)';

type SwapRequestRow = SwapRequest & {
  task: { id: string; name: string } | null;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

function fallbackProfile(id: string): SwapProfileSummary {
  return { id, full_name: null, avatar_url: null };
}

async function fetchProfilesByIds(ids: string[]): Promise<Map<string, SwapProfileSummary>> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return new Map();
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', uniqueIds);
  if (error) {
    throw error;
  }
  const profiles = (data ?? []) as ProfileRow[];
  return new Map(profiles.map((profile) => [profile.id, profile]));
}

function mapSwapRequest(
  row: SwapRequestRow,
  profiles: Map<string, SwapProfileSummary>,
): SwapRequestWithDetails {
  return {
    ...row,
    task: row.task ?? { id: row.task_id, name: '' },
    requester: profiles.get(row.requested_by) ?? fallbackProfile(row.requested_by),
    target: profiles.get(row.target_user_id) ?? fallbackProfile(row.target_user_id),
  };
}

export async function fetchSwapRequests(): Promise<SwapRequestWithDetails[]> {
  const { data, error } = await supabase
    .from('swap_requests')
    .select(SWAP_REQUEST_SELECT)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }
  const rows = (data ?? []) as unknown as SwapRequestRow[];
  const profiles = await fetchProfilesByIds(
    rows.flatMap((row) => [row.requested_by, row.target_user_id]),
  );
  return rows.map((row) => mapSwapRequest(row, profiles));
}

export async function fetchSwapRequest(
  requestId: string,
): Promise<SwapRequestWithDetails | null> {
  const { data, error } = await supabase
    .from('swap_requests')
    .select(SWAP_REQUEST_BASE_SELECT)
    .eq('id', requestId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    return null;
  }
  const row = data as unknown as SwapRequestRow;
  const profiles = await fetchProfilesByIds([row.requested_by, row.target_user_id]);
  return mapSwapRequest(row, profiles);
}

export async function listSwapCandidates(
  myOccurrenceId: string,
  targetUserId: string,
): Promise<SwapCandidate[]> {
  const { data, error } = await supabase.rpc('list_swap_candidates', {
    p_my_occurrence_id: myOccurrenceId,
    p_target_user_id: targetUserId,
  });
  if (error) {
    throw error;
  }
  return (data ?? []) as Occurrence[];
}

export async function proposeSwap(
  myOccurrenceId: string,
  targetOccurrenceId: string,
): Promise<string> {
  const { data, error } = await supabase.rpc('propose_swap', {
    p_my_occurrence_id: myOccurrenceId,
    p_target_occurrence_id: targetOccurrenceId,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function respondToSwap(
  requestId: string,
  accept: boolean,
): Promise<SwapRequest> {
  const { data, error } = await supabase.rpc('respond_to_swap', {
    p_request_id: requestId,
    p_accept: accept,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function cancelSwap(requestId: string): Promise<SwapRequest> {
  const { data, error } = await supabase.rpc('cancel_swap', {
    p_request_id: requestId,
  });
  if (error) {
    throw error;
  }
  return data;
}

import { supabase } from '@/lib/supabase';
import type {
  HouseholdMemberWithProfile,
  MemberRole,
  MyHousehold,
} from '@/types/household.types';

function toMemberRole(role: string): MemberRole {
  return role === 'admin' ? 'admin' : 'member';
}

async function countHouseholdMembers(householdId: string): Promise<number> {
  const { count, error } = await supabase
    .from('household_members')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', householdId);

  if (error) {
    throw error;
  }
  return count ?? 0;
}

export async function fetchMyHousehold(): Promise<MyHousehold | null> {
  const { data, error } = await supabase.rpc('get_my_household');
  if (error) {
    throw error;
  }
  const row = data && data.length > 0 ? data[0] : null;
  if (!row) {
    return null;
  }
  const memberCount = await countHouseholdMembers(row.id);
  return { ...row, role: toMemberRole(row.role), member_count: memberCount };
}

export async function createHousehold(name: string): Promise<MyHousehold> {
  const { data, error } = await supabase.rpc('create_household', { p_name: name });
  if (error) {
    throw error;
  }
  return { ...data, role: 'admin' as const, member_count: 1 };
}

export async function joinHousehold(code: string): Promise<MyHousehold> {
  const { data, error } = await supabase.rpc('join_household', { p_invite_code: code });
  if (error) {
    throw error;
  }
  let memberCount = 1;
  try {
    memberCount = await countHouseholdMembers(data.id);
  } catch {
    // The household context refetch will refresh the exact member count.
  }
  return { ...data, invite_code: null, role: 'member' as const, member_count: memberCount };
}

export async function fetchHouseholdMembers(
  householdId: string,
): Promise<HouseholdMemberWithProfile[]> {
  const { data: members, error: membersError } = await supabase
    .from('household_members')
    .select('*')
    .eq('household_id', householdId)
    .order('joined_at', { ascending: true });

  if (membersError) {
    throw membersError;
  }
  if (!members || members.length === 0) {
    return [];
  }

  const userIds = members.map((member) => member.user_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .in('id', userIds);

  if (profilesError) {
    throw profilesError;
  }

  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return members.map((membership) => ({
    membership,
    profile: profilesById.get(membership.user_id) ?? {
      id: membership.user_id,
      full_name: null,
      email: null,
      avatar_url: null,
      created_at: membership.joined_at,
      updated_at: membership.joined_at,
    },
  }));
}

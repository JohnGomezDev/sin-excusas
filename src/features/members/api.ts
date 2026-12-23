import { supabase } from '@/lib/supabase';
import type { MemberRole } from '@/types/household.types';
import type {
  ExpelMemberResult,
  MemberDetails,
} from '@/features/members/types/member.types';

type MemberRow = {
  role: string;
  joined_at: string;
  user_id: string;
  profile: {
    id: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  } | null;
};

const MEMBER_SELECT =
  'role, joined_at, user_id, profile:profiles(id, full_name, email, avatar_url)';

function toMemberRole(role: string): MemberRole {
  return role === 'admin' ? 'admin' : 'member';
}

export async function fetchMembers(): Promise<MemberDetails[]> {
  const { data, error } = await supabase
    .from('household_members')
    .select(MEMBER_SELECT)
    .order('joined_at', { ascending: true });

  if (error) {
    throw error;
  }
  const rows = (data ?? []) as unknown as MemberRow[];
  return rows.map((row) => ({
    user_id: row.user_id,
    role: toMemberRole(row.role),
    joined_at: row.joined_at,
    full_name: row.profile?.full_name ?? null,
    email: row.profile?.email ?? null,
    avatar_url: row.profile?.avatar_url ?? null,
  }));
}

export async function regenerateInviteCode(): Promise<string> {
  const { data, error } = await supabase.rpc('regenerate_invite_code');
  if (error) {
    throw error;
  }
  return data;
}

export async function expelMember(userId: string): Promise<ExpelMemberResult> {
  const { data, error } = await supabase.rpc('expel_member', {
    p_user_id: userId,
  });
  if (error) {
    throw error;
  }
  return data as unknown as ExpelMemberResult;
}

export async function setReminderHour(hour: number): Promise<number> {
  const { data, error } = await supabase.rpc('set_reminder_hour', {
    p_hour: hour,
  });
  if (error) {
    throw error;
  }
  return data;
}

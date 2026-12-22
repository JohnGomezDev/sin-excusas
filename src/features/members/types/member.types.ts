import type { MemberRole } from '@/types/household.types';

export type MemberDetails = {
  user_id: string;
  role: MemberRole;
  joined_at: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

export type ReminderHourOption = {
  hour: number;
  label: string;
};

export type ExpelMemberResult = {
  deleted_assignments: number;
  deleted_occurrences: number;
  reverted_occurrences: number;
  expired_swap_requests: number;
};

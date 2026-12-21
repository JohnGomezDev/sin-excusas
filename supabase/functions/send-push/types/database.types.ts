// Row shapes returned by Supabase queries in the send-push Edge Function.

export interface HouseholdRow {
  id: string;
  timezone: string;
  reminder_hour: number;
}

export interface MembershipRow {
  household_id: string;
  user_id: string;
}

export interface OccurrenceRow {
  id: string;
  household_id: string;
  assignee_id: string;
  task_id: string;
  occurrence_date: string;
  created_at: string;
}

export interface TaskRow {
  id: string;
  name: string;
}

export interface PushTokenRow {
  expo_token: string;
  user_id: string;
}

export interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
}

export interface SwapRequestRow {
  id: string;
  household_id: string;
  task_id: string;
  requested_by: string;
  target_user_id: string;
  requester_date: string;
  target_date: string;
  status: string;
  expired_reason: string | null;
}

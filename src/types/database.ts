export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      assignment_exclusions: {
        Row: {
          assignment_id: string
          created_at: string
          household_id: string
          id: string
          occurrence_date: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          household_id: string
          id?: string
          occurrence_date: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          household_id?: string
          id?: string
          occurrence_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_exclusions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_exclusions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          assignee_id: string
          created_at: string
          household_id: string
          id: string
          kind: string
          occurrence_date: string | null
          start_date: string | null
          task_id: string
          updated_at: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          assignee_id: string
          created_at?: string
          household_id: string
          id?: string
          kind: string
          occurrence_date?: string | null
          start_date?: string | null
          task_id: string
          updated_at?: string
          weekday?: number | null
        }
        Update: {
          assignee_id?: string
          created_at?: string
          household_id?: string
          id?: string
          kind?: string
          occurrence_date?: string | null
          start_date?: string | null
          task_id?: string
          updated_at?: string
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assignments_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          household_id: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          household_id: string
          id?: string
          joined_at?: string
          role: string
          user_id: string
        }
        Update: {
          household_id?: string
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
          reminder_hour: number
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          invite_code: string
          name: string
          reminder_hour?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          invite_code?: string
          name?: string
          reminder_hour?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "households_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          business_date: string
          household_id: string | null
          id: string
          sent_at: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_date: string
          household_id?: string | null
          id?: string
          sent_at?: string
          type: string
          user_id: string
        }
        Update: {
          business_date?: string
          household_id?: string | null
          id?: string
          sent_at?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      occurrences: {
        Row: {
          assignee_id: string
          assignment_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          household_id: string
          id: string
          is_from_swap: boolean
          occurrence_date: string
          status: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id: string
          assignment_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          household_id: string
          id?: string
          is_from_swap?: boolean
          occurrence_date: string
          status?: string
          task_id: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string
          assignment_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          household_id?: string
          id?: string
          is_from_swap?: boolean
          occurrence_date?: string
          status?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "occurrences_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          device_name: string | null
          expo_token: string
          id: string
          is_active: boolean
          platform: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_name?: string | null
          expo_token: string
          id?: string
          is_active?: boolean
          platform?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_name?: string | null
          expo_token?: string
          id?: string
          is_active?: boolean
          platform?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      swap_requests: {
        Row: {
          created_at: string
          expired_reason: string | null
          household_id: string
          id: string
          requested_by: string
          requester_date: string
          requester_occurrence_id: string | null
          resolved_by: string | null
          responded_at: string | null
          status: string
          target_date: string
          target_occurrence_id: string | null
          target_user_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expired_reason?: string | null
          household_id: string
          id?: string
          requested_by: string
          requester_date: string
          requester_occurrence_id?: string | null
          resolved_by?: string | null
          responded_at?: string | null
          status?: string
          target_date: string
          target_occurrence_id?: string | null
          target_user_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          expired_reason?: string | null
          household_id?: string
          id?: string
          requested_by?: string
          requester_date?: string
          requester_occurrence_id?: string | null
          resolved_by?: string | null
          responded_at?: string | null
          status?: string
          target_date?: string
          target_occurrence_id?: string | null
          target_user_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "swap_requests_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_requests_requester_occurrence_id_fkey"
            columns: ["requester_occurrence_id"]
            isOneToOne: false
            referencedRelation: "occurrences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_requests_target_occurrence_id_fkey"
            columns: ["target_occurrence_id"]
            isOneToOne: false
            referencedRelation: "occurrences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_requests_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swap_requests_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          created_at: string
          household_id: string
          id: string
          is_archived: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id: string
          id?: string
          is_archived?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          is_archived?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_swap: {
        Args: { p_request_id: string }
        Returns: {
          created_at: string
          expired_reason: string | null
          household_id: string
          id: string
          requested_by: string
          requester_date: string
          requester_occurrence_id: string | null
          resolved_by: string | null
          responded_at: string | null
          status: string
          target_date: string
          target_occurrence_id: string | null
          target_user_id: string
          task_id: string
        }
        SetofOptions: {
          from: "*"
          to: "swap_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_occurrence: {
        Args: { p_occurrence_id: string }
        Returns: {
          assignee_id: string
          assignment_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          household_id: string
          id: string
          is_from_swap: boolean
          occurrence_date: string
          status: string
          task_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "occurrences"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_household: {
        Args: { p_name: string }
        Returns: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
          reminder_hour: number
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_one_off_assignment: {
        Args: {
          p_assignee_id: string
          p_occurrence_date: string
          p_task_id: string
        }
        Returns: {
          assignee_id: string
          created_at: string
          household_id: string
          id: string
          kind: string
          occurrence_date: string | null
          start_date: string | null
          task_id: string
          updated_at: string
          weekday: number | null
        }
        SetofOptions: {
          from: "*"
          to: "assignments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_recurring_assignment: {
        Args: {
          p_assignee_id: string
          p_start_date?: string
          p_task_id: string
          p_weekday: number
        }
        Returns: {
          assignee_id: string
          created_at: string
          household_id: string
          id: string
          kind: string
          occurrence_date: string | null
          start_date: string | null
          task_id: string
          updated_at: string
          weekday: number | null
        }
        SetofOptions: {
          from: "*"
          to: "assignments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_task: {
        Args: { p_name: string }
        Returns: {
          created_at: string
          household_id: string
          id: string
          is_archived: boolean
          name: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_household_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      delete_assignment: {
        Args: { p_assignment_id: string }
        Returns: undefined
      }
      delete_occurrence: {
        Args: { p_occurrence_id: string }
        Returns: undefined
      }
      delete_task: { Args: { p_task_id: string }; Returns: undefined }
      expel_member: { Args: { p_user_id: string }; Returns: Json }
      expire_stale_swap_requests: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      expire_swap_requests_for_assignment: {
        Args: { p_assignment_id: string; p_reason: string; p_today: string }
        Returns: number
      }
      expire_swap_requests_for_occurrence: {
        Args: { p_occurrence_id: string; p_reason: string }
        Returns: number
      }
      expire_swap_requests_for_task: {
        Args: { p_household_id: string; p_reason: string; p_task_id: string }
        Returns: number
      }
      find_conflicting_dates: {
        Args: {
          p_assignee_id: string
          p_dates: string[]
          p_exclude_assignment_id?: string
          p_exclude_occurrence_id?: string
          p_household_id: string
          p_task_id: string
        }
        Returns: string[]
      }
      generate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_occurrences_for_all_households: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      generate_occurrences_for_window: {
        Args: { p_household_id: string }
        Returns: number
      }
      get_household_compliance: {
        Args: { p_from: string; p_to: string }
        Returns: {
          completed_count: number
          compliance_rate: number
          due_count: number
          missed_count: number
          user_id: string
        }[]
      }
      get_my_household: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
          reminder_hour: number
          role: string
          timezone: string
          updated_at: string
        }[]
      }
      household_business_date: {
        Args: { p_household_id: string }
        Returns: string
      }
      household_window_end: {
        Args: { p_household_id: string }
        Returns: string
      }
      household_window_start: {
        Args: { p_household_id: string }
        Returns: string
      }
      is_household_admin: { Args: { p_household_id: string }; Returns: boolean }
      is_household_member: {
        Args: { p_household_id: string }
        Returns: boolean
      }
      join_household: {
        Args: { p_invite_code: string }
        Returns: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
          reminder_hour: number
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "households"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      list_swap_candidates: {
        Args: { p_my_occurrence_id: string; p_target_user_id: string }
        Returns: {
          assignee_id: string
          assignment_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          household_id: string
          id: string
          is_from_swap: boolean
          occurrence_date: string
          status: string
          task_id: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "occurrences"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      notify_swap_event: {
        Args: { p_event: string; p_request_id: string }
        Returns: undefined
      }
      occurrence_state: {
        Args: {
          p_business_date: string
          p_occurrence_date: string
          p_status: string
        }
        Returns: string
      }
      post_to_send_push: { Args: { p_body: Json }; Returns: number }
      propose_swap: {
        Args: { p_my_occurrence_id: string; p_target_occurrence_id: string }
        Returns: string
      }
      reassign_occurrence: {
        Args: { p_new_assignee_id: string; p_occurrence_id: string }
        Returns: {
          assignee_id: string
          assignment_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          household_id: string
          id: string
          is_from_swap: boolean
          occurrence_date: string
          status: string
          task_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "occurrences"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      recurring_occurrence_dates: {
        Args: {
          p_from: string
          p_start_date: string
          p_to: string
          p_weekday: number
        }
        Returns: string[]
      }
      regenerate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      register_push_token: {
        Args: { p_device_name?: string; p_expo_token: string }
        Returns: {
          created_at: string
          device_name: string | null
          expo_token: string
          id: string
          is_active: boolean
          platform: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "push_tokens"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      rename_task: {
        Args: { p_name: string; p_task_id: string }
        Returns: {
          created_at: string
          household_id: string
          id: string
          is_archived: boolean
          name: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_admin_household: { Args: { p_user_id: string }; Returns: string }
      require_member_household: { Args: { p_user_id: string }; Returns: string }
      respond_to_swap: {
        Args: { p_accept: boolean; p_request_id: string }
        Returns: {
          created_at: string
          expired_reason: string | null
          household_id: string
          id: string
          requested_by: string
          requester_date: string
          requester_occurrence_id: string | null
          resolved_by: string | null
          responded_at: string | null
          status: string
          target_date: string
          target_occurrence_id: string | null
          target_user_id: string
          task_id: string
        }
        SetofOptions: {
          from: "*"
          to: "swap_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      run_daily_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_hourly_reminder: { Args: Record<PropertyKey, never>; Returns: number }
      set_reminder_hour: { Args: { p_hour: number }; Returns: number }
      shares_household_with: { Args: { p_user_id: string }; Returns: boolean }
      swap_request_invalid_reason: {
        Args: { p_request_id: string }
        Returns: string
      }
      uncomplete_occurrence: {
        Args: { p_occurrence_id: string }
        Returns: {
          assignee_id: string
          assignment_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          household_id: string
          id: string
          is_from_swap: boolean
          occurrence_date: string
          status: string
          task_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "occurrences"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unregister_push_token: {
        Args: { p_expo_token: string }
        Returns: undefined
      }
      update_assignment: {
        Args: {
          p_assignee_id?: string
          p_assignment_id: string
          p_occurrence_date?: string
          p_start_date?: string
          p_task_id?: string
          p_weekday?: number
        }
        Returns: {
          assignee_id: string
          created_at: string
          household_id: string
          id: string
          kind: string
          occurrence_date: string | null
          start_date: string | null
          task_id: string
          updated_at: string
          weekday: number | null
        }
        SetofOptions: {
          from: "*"
          to: "assignments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

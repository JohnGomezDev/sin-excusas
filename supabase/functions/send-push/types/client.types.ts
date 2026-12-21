import { createClient } from "npm:@supabase/supabase-js@2";

export type SupabaseClient = ReturnType<typeof createClient>;

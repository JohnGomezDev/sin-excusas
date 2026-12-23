import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { secureSessionStorage } from '@/lib/secure-session-storage';

function resolveSupabaseConfig(): { url: string; publishableKey: string } {
  const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  if (!rawUrl || !rawUrl.trim()) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_URL. Configure it in .env before starting the app.',
    );
  }

  if (!publishableKey || !publishableKey.trim()) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_ANON_KEY. Configure it in .env before starting the app.',
    );
  }

  const url = rawUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^/\s]+/i.test(url) || url.endsWith('/rest/v1') || url.includes('/rest/v1/')) {
    throw new Error(
      'Malformed EXPO_PUBLIC_SUPABASE_URL. Use the project base URL (https://<ref>.supabase.co), without /rest/v1/.',
    );
  }

  return { url, publishableKey: publishableKey.trim() };
}

const { url: supabaseUrl, publishableKey: supabaseAnonKey } = resolveSupabaseConfig();

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureSessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

if (AppState.currentState === 'active') {
  supabase.auth.startAutoRefresh();
}

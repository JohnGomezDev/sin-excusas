import { supabase } from '@/lib/supabase';
import type { PushToken } from '@/types/notification.types';

export async function registerPushToken(
  expoToken: string,
  deviceName: string | null,
): Promise<PushToken> {
  const { data, error } = await supabase.rpc('register_push_token', {
    p_expo_token: expoToken,
    p_device_name: deviceName ?? undefined,
  });
  if (error) {
    throw error;
  }
  return data;
}

export async function unregisterPushToken(expoToken: string): Promise<void> {
  const { error } = await supabase.rpc('unregister_push_token', {
    p_expo_token: expoToken,
  });
  if (error) {
    throw error;
  }
}

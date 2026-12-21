import type { User } from '@supabase/supabase-js';
import { es } from '@/i18n/es';

type UserMetadata = {
  full_name?: unknown;
  name?: unknown;
  avatar_url?: unknown;
  picture?: unknown;
};

function readMetadataString(metadata: unknown, keys: (keyof UserMetadata)[]): string | null {
  if (!metadata || typeof metadata !== 'object') {
    return null;
  }
  const record = metadata as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

export function getUserDisplayName(user: User | null): string {
  if (!user) {
    return es.settings.nameFallback;
  }
  return (
    readMetadataString(user.user_metadata, ['full_name', 'name']) ??
    user.email ??
    es.settings.nameFallback
  );
}

export function getUserEmail(user: User | null): string {
  return user?.email ?? '';
}

export function getUserAvatarUrl(user: User | null): string | null {
  if (!user) {
    return null;
  }
  return readMetadataString(user.user_metadata, ['avatar_url', 'picture']);
}

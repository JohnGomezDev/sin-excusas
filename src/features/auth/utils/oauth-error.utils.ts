import type { OAuthCallbackResult } from '@/features/auth/types/auth.types';
import { normalizeError } from '@/lib/errors';
import { es } from '@/i18n/es';

function classifyMessage(descriptor: string): string | null {
  const normalized = descriptor.toLowerCase();
  if (
    /test user|not allowed|access_denied.*developer|app.*not.*verified|oauth.*policy/.test(
      normalized,
    )
  ) {
    return es.auth.errors.testUser;
  }
  if (/redirect/.test(normalized)) {
    return es.auth.errors.redirect;
  }
  if (/network|fetch|timeout/.test(normalized)) {
    return es.auth.errors.network;
  }
  return null;
}

export function getOAuthCallbackErrorMessage(
  result: Extract<OAuthCallbackResult, { type: 'error' }>,
): string {
  const descriptor = `${result.code ?? ''} ${result.description ?? ''}`.trim();
  return classifyMessage(descriptor) ?? es.auth.errors.generic;
}

export function getAuthFailureMessage(error: unknown): string {
  const normalized = normalizeError(error);
  if (normalized.code === 'NETWORK_ERROR') {
    return es.auth.errors.network;
  }
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : '';
  return classifyMessage(rawMessage) ?? es.auth.errors.generic;
}

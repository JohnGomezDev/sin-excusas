import type { OAuthCallbackResult } from '@/features/auth/types/auth.types';

function decode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

function parseParams(part: string): Record<string, string> {
  const params: Record<string, string> = {};
  for (const pair of part.split('&')) {
    if (!pair) {
      continue;
    }
    const separatorIndex = pair.indexOf('=');
    const rawKey = separatorIndex >= 0 ? pair.slice(0, separatorIndex) : pair;
    const rawValue = separatorIndex >= 0 ? pair.slice(separatorIndex + 1) : '';
    const key = decode(rawKey);
    if (key) {
      params[key] = decode(rawValue);
    }
  }
  return params;
}

export function parseOAuthCallbackUrl(callbackUrl: string): OAuthCallbackResult {
  if (!callbackUrl || typeof callbackUrl !== 'string') {
    return { type: 'invalid' };
  }

  const hashIndex = callbackUrl.indexOf('#');
  const queryIndex = callbackUrl.indexOf('?');

  const hashPart = hashIndex >= 0 ? callbackUrl.slice(hashIndex + 1) : '';
  let queryPart = '';
  if (queryIndex >= 0) {
    const endIndex = hashIndex > queryIndex ? hashIndex : callbackUrl.length;
    queryPart = callbackUrl.slice(queryIndex + 1, endIndex);
  }

  const params = { ...parseParams(queryPart), ...parseParams(hashPart) };
  const error = params.error;
  if (error) {
    return {
      type: 'error',
      code: error,
      description: params.error_description ?? params.error_code,
    };
  }

  if (params.code) {
    return { type: 'pkce', code: params.code };
  }

  if (params.access_token && params.refresh_token) {
    return {
      type: 'tokens',
      accessToken: params.access_token,
      refreshToken: params.refresh_token,
    };
  }

  return { type: 'invalid' };
}

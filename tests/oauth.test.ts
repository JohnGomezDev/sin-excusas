import { parseOAuthCallbackUrl } from '@/features/auth/lib/oauth-callback';
import {
  getAuthFailureMessage,
  getOAuthCallbackErrorMessage,
} from '@/features/auth/utils/oauth-error.utils';
import { es } from '@/i18n/es';

describe('OAuth callback parsing', () => {
  it('extracts the PKCE code from the query string', () => {
    expect(parseOAuthCallbackUrl('sinexcusas://auth-callback?code=abc%20123')).toEqual({
      type: 'pkce',
      code: 'abc 123',
    });
  });

  it('extracts error and description parameters', () => {
    expect(
      parseOAuthCallbackUrl(
        'sinexcusas://auth-callback?error=access_denied&error_description=User+denied+access',
      ),
    ).toEqual({
      type: 'error',
      code: 'access_denied',
      description: 'User denied access',
    });
  });

  it('extracts implicit tokens from the fragment', () => {
    expect(
      parseOAuthCallbackUrl(
        'sinexcusas://auth-callback#access_token=token-1&refresh_token=refresh-1&expires_in=3600',
      ),
    ).toEqual({
      type: 'tokens',
      accessToken: 'token-1',
      refreshToken: 'refresh-1',
    });
  });

  it('rejects empty or incomplete callbacks', () => {
    expect(parseOAuthCallbackUrl('')).toEqual({ type: 'invalid' });
    expect(parseOAuthCallbackUrl('sinexcusas://auth-callback')).toEqual({ type: 'invalid' });
    expect(parseOAuthCallbackUrl('sinexcusas://auth-callback#access_token=only')).toEqual({
      type: 'invalid',
    });
  });
});

describe('auth error messages', () => {
  it('maps test user and redirect failures', () => {
    expect(
      getOAuthCallbackErrorMessage({
        type: 'error',
        code: 'access_denied',
        description: 'User is not a test user for this app',
      }),
    ).toBe(es.auth.errors.testUser);
    expect(
      getOAuthCallbackErrorMessage({
        type: 'error',
        code: 'redirect_uri_mismatch',
        description: 'mismatch',
      }),
    ).toBe(es.auth.errors.redirect);
    expect(
      getOAuthCallbackErrorMessage({
        type: 'error',
        code: 'access_denied',
        description: 'User denied access',
      }),
    ).toBe(es.auth.errors.generic);
  });

  it('maps network failures and falls back to generic copy', () => {
    expect(getAuthFailureMessage(new TypeError('Network request failed'))).toBe(
      es.auth.errors.network,
    );
    expect(getAuthFailureMessage(new Error('unexpected'))).toBe(es.auth.errors.generic);
  });
});

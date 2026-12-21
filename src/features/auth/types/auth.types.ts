import type { Session, User } from '@supabase/supabase-js';

export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated';

export type OAuthCallbackResult =
  | { type: 'cancelled' }
  | { type: 'error'; code?: string; description?: string }
  | { type: 'pkce'; code: string }
  | { type: 'tokens'; accessToken: string; refreshToken: string }
  | { type: 'invalid' };

export type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  isSigningIn: boolean;
  isSigningOut: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
};

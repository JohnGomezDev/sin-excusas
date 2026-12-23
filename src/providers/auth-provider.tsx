import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { createURL } from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useQueryClient } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { parseOAuthCallbackUrl } from '@/features/auth/lib/oauth-callback';
import { runSignOutHooks } from '@/features/auth/lib/sign-out-hooks';
import {
  getAuthFailureMessage,
  getOAuthCallbackErrorMessage,
} from '@/features/auth/utils/oauth-error.utils';
import { es } from '@/i18n/es';
import type { AuthContextValue, AuthStatus } from '@/features/auth/types/auth.types';

export const AuthContext = createContext<AuthContextValue | null>(null);

type AuthState = {
  status: AuthStatus;
  session: Session | null;
};

const INITIAL_STATE: AuthState = {
  status: 'loading',
  session: null,
};

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>(INITIAL_STATE);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSigningInRef = useRef(false);
  const isSigningOutRef = useRef(false);
  const previousUserIdRef = useRef<string | null>(null);

  const updateSession = useCallback(
    (session: Session | null) => {
      const nextUserId = session?.user.id ?? null;
      if (previousUserIdRef.current && previousUserIdRef.current !== nextUserId) {
        queryClient.clear();
      }
      previousUserIdRef.current = nextUserId;
      setState({
        status: session ? 'authenticated' : 'unauthenticated',
        session,
      });
    },
    [queryClient],
  );

  useEffect(() => {
    isMountedRef.current = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMountedRef.current) {
        return;
      }
      updateSession(session);
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isMountedRef.current) {
          updateSession(data.session);
        }
      })
      .catch(() => {
        if (isMountedRef.current) {
          updateSession(null);
        }
      });

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [updateSession]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (isSigningInRef.current) {
      return;
    }
    isSigningInRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);

    try {
      const redirectTo = createURL('auth-callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (error || !data.url) {
        if (isMountedRef.current) {
          setAuthError(error ? getAuthFailureMessage(error) : es.auth.errors.generic);
        }
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (!isMountedRef.current) {
        return;
      }

      if (result.type === 'cancel' || result.type === 'dismiss') {
        return;
      }

      if (result.type !== 'success') {
        setAuthError(es.auth.errors.generic);
        return;
      }

      const callback = parseOAuthCallbackUrl(result.url);
      switch (callback.type) {
        case 'error':
          setAuthError(getOAuthCallbackErrorMessage(callback));
          return;
        case 'pkce': {
          const { data: exchanged, error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(callback.code);
          if (!isMountedRef.current) {
            return;
          }
          if (exchangeError) {
            setAuthError(getAuthFailureMessage(exchangeError));
            return;
          }
          if (exchanged.session) {
            updateSession(exchanged.session);
          }
          return;
        }
        case 'tokens': {
          const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
            access_token: callback.accessToken,
            refresh_token: callback.refreshToken,
          });
          if (!isMountedRef.current) {
            return;
          }
          if (sessionError) {
            setAuthError(getAuthFailureMessage(sessionError));
            return;
          }
          if (sessionData.session) {
            updateSession(sessionData.session);
          }
          return;
        }
        case 'cancelled':
          return;
        default:
          setAuthError(es.auth.errors.invalidCallback);
      }
    } catch (error) {
      if (isMountedRef.current) {
        setAuthError(getAuthFailureMessage(error));
      }
    } finally {
      isSigningInRef.current = false;
      if (isMountedRef.current) {
        setIsSigningIn(false);
      }
    }
  }, [updateSession]);

  const signOut = useCallback(async () => {
    if (isSigningOutRef.current) {
      return;
    }
    isSigningOutRef.current = true;
    setIsSigningOut(true);
    setAuthError(null);

    try {
      await runSignOutHooks();
      const { error } = await supabase.auth.signOut();
      if (error) {
        await supabase.auth.signOut({ scope: 'local' });
      }
    } catch {
      // The local session is still cleared below through the auth listener.
    } finally {
      queryClient.clear();
      previousUserIdRef.current = null;
      if (isMountedRef.current) {
        updateSession(null);
        setAuthError(null);
        setIsSigningOut(false);
      }
      isSigningOutRef.current = false;
    }
  }, [queryClient, updateSession]);

  const value: AuthContextValue = {
    status: state.status,
    session: state.session,
    user: state.session?.user ?? null,
    isSigningIn,
    isSigningOut,
    authError,
    signInWithGoogle,
    signOut,
    clearAuthError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

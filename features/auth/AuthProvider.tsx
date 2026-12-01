import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../../services/supabase';
import { Credentials, authMessage, normalizeEmail } from './auth';

type AuthResult = { error: string | null };

type AuthContextValue = {
  status: 'loading' | 'ready';
  session: Session | null;
  email: string | null;
  signIn: (c: Credentials) => Promise<AuthResult>;
  signUp: (c: Credentials) => Promise<AuthResult>;
  // `clearLocal` vide mise.db ; il est passé par l'écran, qui a accès à la base (voir useAccount).
  signOut: (clearLocal: () => Promise<void>) => Promise<void>;
  deleteAccount: (clearLocal: () => Promise<void>) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Session Supabase : lue au lancement dans le stockage du téléphone, puis suivie à chaque changement.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => active && setSession(data.session))
      .finally(() => active && setStatus('ready'));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      email: session?.user.email ?? null,
      signIn: async ({ email, password }) => {
        const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
        return { error: error ? authMessage(error) : null };
      },
      signUp: async ({ email, password }) => {
        const { data, error } = await supabase.auth.signUp({ email: normalizeEmail(email), password });
        if (error) return { error: authMessage(error) };
        // Sans session, Supabase attend une confirmation par e-mail : elle est désactivée pour Mise.
        return { error: data.session ? null : authMessage({ code: 'email_not_confirmed' }) };
      },
      signOut: async (clearLocal) => {
        await clearLocal();
        await supabase.auth.signOut({ scope: 'local' });
      },
      deleteAccount: async (clearLocal) => {
        const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
        if (error) {
          const offline = error.name === 'FunctionsFetchError';
          return { error: offline ? authMessage({ name: 'AuthRetryableFetchError' }) : 'Ton compte n’a pas pu être supprimé. Réessaie dans un instant.' };
        }
        await clearLocal();
        await supabase.auth.signOut({ scope: 'local' });
        return { error: null };
      },
    }),
    [status, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>.');
  return ctx;
}

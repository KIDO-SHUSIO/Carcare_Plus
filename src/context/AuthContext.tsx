import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { carcareService } from '../services/carcareService';
import type { Profile } from '../types/database';

interface AuthContextValue {
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUp: (input: {
    email: string;
    password: string;
    full_name: string;
    phone: string;
  }) => Promise<{ profile: Profile | null; requiresEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const current = await carcareService.getCurrentProfile();
      setProfile(current);
    } catch (err) {
      console.error('Failed to load profile:', err);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(() => {
        refreshProfile();
      });
      return () => subscription.unsubscribe();
    }
    return undefined;
  }, [refreshProfile]);

  const signIn = async (email: string, password: string) => {
    const loggedIn = await carcareService.signIn(email, password);
    setProfile(loggedIn);
    return loggedIn;
  };

  const signUp = async (input: {
    email: string;
    password: string;
    full_name: string;
    phone: string;
  }) => {
    const result = await carcareService.signUp(input);
    if (result.profile) {
      setProfile(result.profile);
    }
    return result;
  };

  const signOut = async () => {
    await carcareService.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        isAdmin: profile?.role === 'admin',
        refreshProfile,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

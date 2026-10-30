import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEMO_CAFE_ID } from '../lib/mockData';

export interface OwnerUser {
  email: string;
  cafe_id: string;
  name?: string;
}

interface AuthContextType {
  ownerUser: OwnerUser | null;
  loading: boolean;
  loginWithEmail: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemoOwner: () => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const OWNER_STORAGE_KEY = 'cafeloop_owner_session_v1';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [ownerUser, setOwnerUser] = useState<OwnerUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user?.email) {
            setOwnerUser({
              email: session.user.email,
              cafe_id: DEMO_CAFE_ID,
              name: session.user.user_metadata?.full_name || 'Cafe Owner',
            });
            setLoading(false);
            return;
          }
        }

        // Check local storage for owner session
        const stored = localStorage.getItem(OWNER_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setOwnerUser(parsed);
        }
      } catch (err) {
        console.warn('Session check error:', err);
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user?.email) {
          setOwnerUser({
            email: session.user.email,
            cafe_id: DEMO_CAFE_ID,
            name: session.user.user_metadata?.full_name || 'Cafe Owner',
          });
        } else {
          setOwnerUser(null);
        }
      });
      return () => subscription.unsubscribe();
    }
  }, []);

  const loginWithEmail = async (email: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Please enter a valid email address' };
    }

    if (isSupabaseConfigured && supabase && password) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        return { success: false, error: error.message };
      }
      if (data.user?.email) {
        const userObj: OwnerUser = {
          email: data.user.email,
          cafe_id: DEMO_CAFE_ID,
          name: data.user.user_metadata?.full_name || 'Cafe Owner',
        };
        setOwnerUser(userObj);
        localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(userObj));
        return { success: true };
      }
    }

    // Local / Demo mode fallback email login
    const userObj: OwnerUser = {
      email: cleanEmail,
      cafe_id: DEMO_CAFE_ID,
      name: cleanEmail.split('@')[0].replace(/[._]/g, ' '),
    };
    setOwnerUser(userObj);
    localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(userObj));
    return { success: true };
  };

  const loginAsDemoOwner = () => {
    const demoOwner: OwnerUser = {
      email: 'owner@artisanroast.co.uk',
      cafe_id: DEMO_CAFE_ID,
      name: 'Oliver Croft (Owner)',
    };
    setOwnerUser(demoOwner);
    localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(demoOwner));
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setOwnerUser(null);
    localStorage.removeItem(OWNER_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        ownerUser,
        loading,
        loginWithEmail,
        loginAsDemoOwner,
        logout,
        isAuthenticated: Boolean(ownerUser),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

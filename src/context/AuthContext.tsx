import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEMO_CAFE_ID } from '../lib/mockData';
import { db } from '../lib/db';

export interface OwnerUser {
  email: string;
  cafe_id: string;
  name?: string;
}

export interface SuperAdminUser {
  email: string;
  role: 'super_admin';
  name: string;
}

interface AuthContextType {
  ownerUser: OwnerUser | null;
  loading: boolean;
  loginWithEmail: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemoOwner: () => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  // Super Admin session
  superAdminUser: SuperAdminUser | null;
  isSuperAdminAuthenticated: boolean;
  loginSuperAdmin: (email: string, passcode: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemoSuperAdmin: () => void;
  logoutSuperAdmin: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const OWNER_STORAGE_KEY = 'cafeloop_owner_session_v1';
const SUPER_ADMIN_STORAGE_KEY = 'globe_super_admin_session_v1';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [ownerUser, setOwnerUser] = useState<OwnerUser | null>(null);
  const [superAdminUser, setSuperAdminUser] = useState<SuperAdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        // Restore Super Admin session
        const storedSA = localStorage.getItem(SUPER_ADMIN_STORAGE_KEY);
        if (storedSA) {
          setSuperAdminUser(JSON.parse(storedSA));
        }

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
          name: data.user.user_metadata?.full_name || 'Globe Cafe Owner',
        };
        setOwnerUser(userObj);
        localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(userObj));
        return { success: true };
      }
    }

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
      email: 'owner@globebakers.in',
      cafe_id: DEMO_CAFE_ID,
      name: 'Globe Cafe Owner (BKT)',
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

  // Super Admin Auth
  const loginSuperAdmin = async (
    email: string,
    passcode: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase() || 'superadmin@globebakers.in';
    const expectedPin = db.getSuperAdminPasscode();

    if (passcode.trim() !== expectedPin) {
      return {
        success: false,
        error: `Invalid Super Admin passcode (Default is ${expectedPin}).`,
      };
    }

    const saUser: SuperAdminUser = {
      email: cleanEmail,
      role: 'super_admin',
      name: 'Super Admin • Globe Bakers & Cafe',
    };
    setSuperAdminUser(saUser);
    localStorage.setItem(SUPER_ADMIN_STORAGE_KEY, JSON.stringify(saUser));
    return { success: true };
  };

  const loginAsDemoSuperAdmin = () => {
    const saUser: SuperAdminUser = {
      email: 'superadmin@globebakers.in',
      role: 'super_admin',
      name: 'Super Admin • Globe Bakers & Cafe',
    };
    setSuperAdminUser(saUser);
    localStorage.setItem(SUPER_ADMIN_STORAGE_KEY, JSON.stringify(saUser));
  };

  const logoutSuperAdmin = () => {
    setSuperAdminUser(null);
    localStorage.removeItem(SUPER_ADMIN_STORAGE_KEY);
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
        superAdminUser,
        isSuperAdminAuthenticated: Boolean(superAdminUser),
        loginSuperAdmin,
        loginAsDemoSuperAdmin,
        logoutSuperAdmin,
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

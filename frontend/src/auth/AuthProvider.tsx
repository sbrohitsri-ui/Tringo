import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, setToken, getToken } from "../lib/api";

export type User = {
  id: string;
  phone: string;
  name: string;
  role: string;
  email?: string;
  phone_visible?: boolean;
  building_name?: string;
  flat_number?: string;
  family_members?: any[];
  vehicles?: any[];
  lease_start?: string | null;
  lease_end?: string | null;
  documents?: any[];
  onboarded: boolean;
};

type Ctx = {
  user: User | null;
  loading: boolean;
  signIn: (phone: string, otp: string) => Promise<{ is_new: boolean; user: User }>;
  requestOtp: (phone: string) => Promise<string | undefined>;
  completeOnboarding: (name: string, role: string) => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const t = await getToken();
    if (!t) {
      setUser(null);
      return;
    }
    try {
      const r = await api.me();
      setUser(r.user);
    } catch {
      await setToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const requestOtp = async (phone: string) => {
    const r = await api.requestOtp(phone);
    return r.dev_otp as string | undefined;
  };

  const signIn = async (phone: string, otp: string) => {
    const r = await api.verifyOtp(phone, otp);
    await setToken(r.token);
    setUser(r.user);
    return { is_new: r.is_new, user: r.user };
  };

  const completeOnboarding = async (name: string, role: string) => {
    const r = await api.onboarding(name, role);
    setUser(r.user);
  };

  const updateProfile = async (data: Partial<User>) => {
    const r = await api.updateProfile(data);
    setUser(r.user);
  };

  const signOut = async () => {
    await setToken(null);
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, signIn, requestOtp, completeOnboarding, updateProfile, signOut, refresh }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("AuthProvider missing");
  return ctx;
}

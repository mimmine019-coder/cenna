import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { getMyWallet, getProfile } from "../lib/api";
import type { Profile, Wallet } from "../lib/types";

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  wallet: Wallet | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string) => Promise<"session" | "confirm-email">;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  updateUsername: (username: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAccount = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setProfile(null);
      setWallet(null);
      return;
    }
    try {
      const [nextProfile, nextWallet] = await Promise.all([
        getProfile(nextUser.id),
        getMyWallet(nextUser.id),
      ]);
      setProfile(nextProfile);
      setWallet(nextWallet);
    } catch (err) {
      console.error("Không tải được hồ sơ", err);
    }
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      await loadAccount(nextUser);
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      await loadAccount(nextUser);
      setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadAccount]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await loadAccount(data.user ?? null);
  }, [loadAccount]);

  const refreshWallet = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const nextWallet = await getMyWallet(data.user.id);
    setWallet(nextWallet);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, username: string) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      return data.session ? ("session" as const) : ("confirm-email" as const);
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setWallet(null);
  }, []);

  const updateUsername = useCallback(
    async (username: string) => {
      if (!user) throw new Error("Vui lòng đăng nhập.");
      const clean = username.trim();
      if (clean.length < 3) throw new Error("Tên hiển thị cần ít nhất 3 ký tự.");
      const { error } = await supabase.from("profiles").update({ username: clean }).eq("id", user.id);
      if (error) throw error;
      await refreshProfile();
    },
    [user, refreshProfile]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      wallet,
      loading,
      isAdmin: profile?.role === "admin",
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      refreshProfile,
      refreshWallet,
      updateUsername,
    }),
    [
      user,
      profile,
      wallet,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      refreshProfile,
      refreshWallet,
      updateUsername,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải dùng trong AuthProvider");
  return ctx;
}

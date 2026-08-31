"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getSupabaseBrowserClient } from "../lib/supabase/client";

export interface AuthUser {
  id: string;
  email?: string;
  username: string;
  avatarUrl?: string;
  isGuest: boolean;
}

export interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, username: string) => Promise<{ error: Error | null }>;
  signInAsGuest: (customUsername?: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUsername: (name: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const GUEST_ID_KEY = "shkeba_guest_id";
const GUEST_NAME_KEY = "shkeba_guest_name";

export function extractAuthUserFromSupabase(sessionUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
  is_anonymous?: boolean;
}): AuthUser {
  const meta = (sessionUser.user_metadata || {}) as Record<string, unknown>;
  const username =
    typeof meta.username === "string" && meta.username.trim().length > 0
      ? meta.username.trim()
      : typeof meta.full_name === "string" && meta.full_name.trim().length > 0
        ? meta.full_name.trim()
        : typeof meta.name === "string" && meta.name.trim().length > 0
          ? meta.name.trim()
          : sessionUser.email?.split("@")[0] || `لاعب_${sessionUser.id.slice(0, 4)}`;

  const avatarUrl =
    typeof meta.avatar_url === "string" && meta.avatar_url.trim().length > 0
      ? meta.avatar_url.trim()
      : typeof meta.picture === "string" && meta.picture.trim().length > 0
        ? meta.picture.trim()
        : undefined;

  return {
    id: sessionUser.id,
    email: sessionUser.email,
    username,
    avatarUrl,
    isGuest: false,
  };
}

async function syncUserProfile(supabase: any, user: AuthUser) {
  if (user.isGuest || !user.id || !supabase) return;
  try {
    const { data: existing } = await supabase
      .from("profiles")
      .select("id, username, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (!existing) {
      await supabase.from("profiles").insert({
        id: user.id,
        username: user.username,
        avatar_url: user.avatarUrl || null,
      });
    } else if (!existing.avatar_url && user.avatarUrl) {
      await supabase
        .from("profiles")
        .update({ avatar_url: user.avatarUrl, updated_at: new Date().toISOString() })
        .eq("id", user.id);
    }
  } catch {
    // Non-blocking profile synchronization
  }
}

function getOrCreateGuestIdentity(customName?: string): { id: string; username: string } {
  if (typeof window === "undefined") {
    return { id: "guest_default", username: "لاعب الشكبة" };
  }

  let queryName: string | null = null;
  let queryGuestId: string | null = null;
  try {
    const params = new URLSearchParams(window.location.search);
    queryName = params.get("name") || params.get("player");
    queryGuestId = params.get("guestId");
  } catch {
    // Ignore URL parsing errors
  }

  let guestId =
    queryGuestId ||
    sessionStorage.getItem(GUEST_ID_KEY) ||
    localStorage.getItem(GUEST_ID_KEY);

  if (!guestId) {
    guestId = "guest_" + Math.random().toString(36).substring(2, 11);
  } else {
    guestId = "guest_" + guestId.replace(/^(guest_)+/, "");
  }
  sessionStorage.setItem(GUEST_ID_KEY, guestId);
  localStorage.setItem(GUEST_ID_KEY, guestId);

  let username =
    customName ||
    queryName ||
    sessionStorage.getItem(GUEST_NAME_KEY) ||
    localStorage.getItem(GUEST_NAME_KEY);

  if (!username || username.trim().length === 0) {
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    username = `لاعب_${randomSuffix}`;
  } else {
    username = username.trim();
  }
  sessionStorage.setItem(GUEST_NAME_KEY, username);
  localStorage.setItem(GUEST_NAME_KEY, username);

  return { id: guestId, username };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize Auth State from Supabase or localStorage Guest
  useEffect(() => {
    let isMounted = true;
    const supabase = getSupabaseBrowserClient();

    if (supabase) {
      // 1. Check existing Supabase session
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!isMounted) return;
        if (session && session.user && !session.user.is_anonymous) {
          const authenticatedUser = extractAuthUserFromSupabase(session.user);
          setUser(authenticatedUser);
          setToken(session.access_token);
          syncUserProfile(supabase, authenticatedUser);
        } else {
          // Initialize guest fallback
          const guest = getOrCreateGuestIdentity();
          setUser({
            id: guest.id,
            username: guest.username,
            isGuest: true,
          });
          // Guest token matches guest.id directly (e.g. guest_abc123)
          setToken(guest.id);
        }
        setIsLoading(false);
      }).catch(() => {
        if (!isMounted) return;
        const guest = getOrCreateGuestIdentity();
        setUser({
          id: guest.id,
          username: guest.username,
          isGuest: true,
        });
        setToken(guest.id);
        setIsLoading(false);
      });

      // 2. Subscribe to auth changes
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!isMounted) return;
        if (session && session.user && !session.user.is_anonymous) {
          const authenticatedUser = extractAuthUserFromSupabase(session.user);
          setUser(authenticatedUser);
          setToken(session.access_token);
          syncUserProfile(supabase, authenticatedUser);
        } else {
          const guest = getOrCreateGuestIdentity();
          setUser({
            id: guest.id,
            username: guest.username,
            isGuest: true,
          });
          setToken(guest.id);
        }
        setIsLoading(false);
      });

      return () => {
        isMounted = false;
        subscription.unsubscribe();
      };
    } else {
      // No Supabase client configured: use Guest session
      const guest = getOrCreateGuestIdentity();
      setUser({
        id: guest.id,
        username: guest.username,
        isGuest: true,
      });
      setToken(guest.id);
      setIsLoading(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { error: new Error("خدمة Supabase غير مهيأة حالياً.") };
    }
    try {
      const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });
      if (error) {
        return { error: new Error(error.message || "فشل الاتصال بخدمة Google.") };
      }
      return { error: null };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "حدث خطأ غير متوقع أثناء تسجيل الدخول بواسطة Google.";
      return { error: new Error(msg) };
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { error: new Error("خدمة Supabase غير مهيأة حالياً.") };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? new Error(error.message) : null };
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string, username: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { error: new Error("خدمة Supabase غير مهيأة حالياً.") };
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
      },
    });
    return { error: error ? new Error(error.message) : null };
  }, []);

  const signInAsGuest = useCallback(async (customUsername?: string) => {
    const guest = getOrCreateGuestIdentity(customUsername);
    setUser({
      id: guest.id,
      username: guest.username,
      isGuest: true,
    });
    setToken(guest.id);
    setIsLoading(false);
  }, []);

  const setUsername = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (typeof window !== "undefined") {
      sessionStorage.setItem(GUEST_NAME_KEY, trimmed);
      localStorage.setItem(GUEST_NAME_KEY, trimmed);
    }
    setUser((prev) => (prev ? { ...prev, username: trimmed } : null));
  }, []);

  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(GUEST_ID_KEY);
      sessionStorage.removeItem(GUEST_NAME_KEY);
      localStorage.removeItem(GUEST_ID_KEY);
      localStorage.removeItem(GUEST_NAME_KEY);
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore supabase signout errors
      }
    }
    setUser(null);
    setToken(null);
    setIsLoading(false);
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInAsGuest,
        signOut,
        setUsername,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}


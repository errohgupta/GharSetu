"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useSession, signIn as nextAuthSignIn, signOut as nextAuthSignOut, SessionProvider } from "next-auth/react";
import { User } from "@/types";
import { registerUser, logDeviceAction } from "./api-client";
import { collectDeviceInfo } from "./device-collector";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  language: "en" | "hi";
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: { name: string; email: string; phone: string; password: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  setLanguage: (lang: "en" | "hi") => void;
  updateProfile: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function AuthContextInner({ children }: { children: ReactNode }) {
  const { data: session, status, update: updateSession } = useSession();
  const [language, setLang] = useState<"en" | "hi">("en");
  const [avatar, setAvatar] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const lang = localStorage.getItem("gharsetu_lang") as "en" | "hi";
      if (lang) setLang(lang);
    }
  }, []);

  // Fetch avatar from DB (kept out of JWT to prevent cookie bloat)
  useEffect(() => {
    if (!session?.user?.id) {
      setAvatar(undefined);
      return;
    }
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    fetch(`${basePath}/api/users/${session.user.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.data?.avatar) setAvatar(data.data.avatar);
      })
      .catch(() => {});
  }, [session?.user?.id]);

  const user: User | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name || "",
        email: session.user.email || "",
        phone: (session.user as any).phone || "",
        avatar,
        role: (session.user as any).role || "user",
        language: (session.user as any).language || "en",
        isVerified: (session.user as any).isVerified || false,
        createdAt: (session.user as any).createdAt || "",
      }
    : null;

  const loading = status === "loading";

  // Guest activity logging — log page_visit once per session for anonymous users
  useEffect(() => {
    if (status === "loading") return; // Wait for session check
    const sessionKey = "gharsetu-guest-session";
    let guestSessionId = sessionStorage.getItem(sessionKey);
    if (!guestSessionId) {
      guestSessionId = (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(sessionKey, guestSessionId);
    }
    // Log a page_visit for both guests and logged-in users (first visit of session)
    const visitKey = `gharsetu-visit-logged-${guestSessionId}`;
    if (!sessionStorage.getItem(visitKey)) {
      sessionStorage.setItem(visitKey, "1");
      collectDeviceInfo().then(info => {
        // Try to get geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              logDeviceAction("page_visit", info, {
                sessionId: guestSessionId!,
                userId: user?.id,
                geoLocation: {
                  latitude: pos.coords.latitude,
                  longitude: pos.coords.longitude,
                  accuracy: pos.coords.accuracy,
                },
              });
            },
            () => {
              // Geolocation denied — log without it
              logDeviceAction("page_visit", info, {
                sessionId: guestSessionId!,
                userId: user?.id,
              });
            },
            { timeout: 5000 }
          );
        } else {
          logDeviceAction("page_visit", info, {
            sessionId: guestSessionId!,
            userId: user?.id,
          });
        }
      }).catch(() => {});
    }
  }, [status, user?.id]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const result = await nextAuthSignIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        return {
          success: false,
          error: result.error === "CredentialsSignin"
            ? "Invalid email or password"
            : result.error,
        };
      }

      // Refresh session so all components see the new auth state
      await updateSession();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || "Login failed. Please try again." };
    }
  }, [updateSession]);

  const signup = useCallback(async (data: { name: string; email: string; phone: string; password: string }) => {
    const result = await registerUser(data);
    if (typeof result === "string") {
      return { success: false, error: result };
    }
    // Auto-login after successful registration
    const loginResult = await nextAuthSignIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });
    if (loginResult?.error) {
      return { success: false, error: "Registration succeeded but auto-login failed. Please log in manually." };
    }
    return { success: true };
  }, []);

  const logout = useCallback(async () => {
    collectDeviceInfo().then(info => logDeviceAction("logout", info)).catch((err) => console.error("[GharSetu] Device log failed:", err?.message));
    await nextAuthSignOut({ redirect: false });
  }, []);

  const setLanguage = useCallback((lang: "en" | "hi") => {
    setLang(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("gharsetu_lang", lang);
    }
    if (session) {
      updateSession({ language: lang }).catch(() => {});
    }
  }, [session, updateSession]);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    if (!session?.user?.id) return;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    try {
      const res = await fetch(`${basePath}/api/users/${session.user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const result = await res.json();
        // Update avatar in local state (avatar is not in JWT to keep cookies small)
        if (data.avatar !== undefined && result?.data?.avatar !== undefined) {
          setAvatar(result.data.avatar);
        }
        // Update JWT session for non-avatar fields
        await updateSession({
          name: data.name,
          phone: data.phone,
          language: data.language,
        });
        // Log profile update (fire-and-forget)
        collectDeviceInfo().then(info => logDeviceAction("profile_update", info)).catch((err) => console.error("[GharSetu] Device log failed:", err?.message));
      }
    } catch (err) {
      console.error("Failed to update profile:", err);
    }
  }, [session, updateSession]);

  return (
    <AuthContext.Provider value={{ user, loading, language, login, signup, logout, setLanguage, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

const authBasePath = process.env.NEXT_PUBLIC_BASE_PATH
  ? `${process.env.NEXT_PUBLIC_BASE_PATH}/api/auth`
  : "/api/auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider basePath={authBasePath}>
      <AuthContextInner>{children}</AuthContextInner>
    </SessionProvider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

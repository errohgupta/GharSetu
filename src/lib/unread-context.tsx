"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { useAuth } from "./auth-context";

interface UnreadState {
  totalUnread: number;
  perConversation: Record<string, number>;
  markConversationRead: (conversationId: string) => void;
  incrementConversation: (conversationId: string, by?: number) => void;
  refreshUnreadCounts: () => Promise<void>;
}

const UnreadContext = createContext<UnreadState | null>(null);

export function UnreadProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [perConversation, setPerConversation] = useState<Record<string, number>>({});
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  const totalUnread = Object.values(perConversation).reduce((sum, count) => sum + count, 0);

  const refreshUnreadCounts = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`${basePath}/api/conversations/unread-counts`, {
        credentials: "include",
      });
      if (res.ok) {
        const body = await res.json();
        const counts = body.data?.counts || body.counts || {};
        setPerConversation(counts);
      }
    } catch {
      // Silent fail
    }
  }, [user, basePath]);

  const markConversationRead = useCallback(
    (conversationId: string) => {
      // Immediately update local state
      setPerConversation((prev) => {
        if (!prev[conversationId] || prev[conversationId] === 0) return prev;
        const next = { ...prev };
        next[conversationId] = 0;
        return next;
      });

      // Tell the server (fire and forget)
      fetch(`${basePath}/api/conversations/${conversationId}/read`, {
        method: "POST",
        credentials: "include",
      }).catch(() => {});
    },
    [basePath]
  );

  const incrementConversation = useCallback(
    (conversationId: string, by: number = 1) => {
      setPerConversation((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] || 0) + by,
      }));
    },
    []
  );

  // Initial fetch + polling
  useEffect(() => {
    if (!user) {
      setPerConversation({});
      return;
    }

    refreshUnreadCounts();

    pollIntervalRef.current = setInterval(refreshUnreadCounts, 15000);

    const handleVisibility = () => {
      if (document.hidden) {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      } else {
        refreshUnreadCounts();
        pollIntervalRef.current = setInterval(refreshUnreadCounts, 15000);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user, refreshUnreadCounts]);

  // Update browser tab title
  useEffect(() => {
    const baseTitle = "GharSetu";
    if (totalUnread > 0) {
      document.title = `(${totalUnread}) ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }
  }, [totalUnread]);

  return (
    <UnreadContext.Provider
      value={{
        totalUnread,
        perConversation,
        markConversationRead,
        incrementConversation,
        refreshUnreadCounts,
      }}
    >
      {children}
    </UnreadContext.Provider>
  );
}

export function useUnread() {
  const context = useContext(UnreadContext);
  if (!context) throw new Error("useUnread must be used within UnreadProvider");
  return context;
}

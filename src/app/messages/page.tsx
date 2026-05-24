"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Send,
  ArrowLeft,
  ShieldAlert,
  X,
  Camera,
  Search,
  Package,
  MoreVertical,
  Trash2,
  Copy,
  ChevronDown,
  ExternalLink,
  ArrowDown,
  Phone,
} from "lucide-react";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import Button from "@/components/ui/Button";
import { StoriesRow } from "@/components/stories";
import StoryViewer from "@/components/stories/StoryViewer";
import StoryCreator from "@/components/stories/StoryCreator";
import { useAuth } from "@/lib/auth-context";
import { useUnread } from "@/lib/unread-context";
import { t } from "@/lib/translations";
import {
  getConversations,
  getConversationMessages,
  sendMessage,
  sendImageMessage,
  deleteConversation,
  deleteMessage,
  getStories,
  getMyStories,
  viewStory,
} from "@/lib/api-client";
import toast from "react-hot-toast";
import { cn, buildWhatsAppLink } from "@/lib/utils";
import type { Conversation, ConversationDetail, ChatMessage, StoryGroup, Story } from "@/types";

/* ── Helpers ─────────────────────────────────────────────── */

function formatChatDate(dateStr: string, lang: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return t("msg.today", lang);
  if (days === 1) return t("msg.yesterday", lang);
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function shouldShowDateDivider(
  msgs: { createdAt: string }[],
  idx: number,
  lang: string
): string | null {
  if (idx === 0) return formatChatDate(msgs[0].createdAt, lang);
  const prev = new Date(msgs[idx - 1].createdAt).toDateString();
  const curr = new Date(msgs[idx].createdAt).toDateString();
  if (prev !== curr) return formatChatDate(msgs[idx].createdAt, lang);
  return null;
}

function formatRelativeTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function getAvatarGradient(name: string): string {
  const gradients = [
    "from-violet-500 to-indigo-600",
    "from-blue-500 to-cyan-500",
    "from-emerald-500 to-teal-600",
    "from-amber-500 to-orange-500",
    "from-rose-500 to-pink-500",
    "from-[#c9954c] to-[#9e3a3a]",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return gradients[Math.abs(hash) % gradients.length];
}

function isOnline(lastActiveAt?: string | null): boolean {
  if (!lastActiveAt) return false;
  return Date.now() - new Date(lastActiveAt).getTime() < 300000; // 5 minutes
}

function formatLastSeen(lastActiveAt: string | null | undefined, lang: string): string {
  if (!lastActiveAt) return "";
  const diff = Date.now() - new Date(lastActiveAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${t("msg.lastSeen", lang)} ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${t("msg.lastSeen", lang)} ${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${t("msg.lastSeen", lang)} ${days}d`;
}

/* ── WhatsApp Icon ─────────────────────────────────────── */

function WhatsAppIcon({ size = 19, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

/* ── Confirm Modal ──────────────────────────────────────── */

function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = false,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
}) {
  if (!open) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        onClick={onCancel}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-[#1a1714] rounded-2xl p-6 max-w-sm w-full shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">{body}</p>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 active:scale-[0.97] transition-transform touch-manipulation"
            >
              {cancelLabel}
            </button>
            <button
              onClick={onConfirm}
              className={cn(
                "flex-1 py-2.5 rounded-xl text-sm font-semibold active:scale-[0.97] transition-transform touch-manipulation",
                destructive
                  ? "bg-red-500 text-white"
                  : "bg-[#c9954c] text-white"
              )}
            >
              {confirmLabel}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ── Message Action Menu ────────────────────────────────── */

function MessageActionMenu({
  open,
  onClose,
  onDelete,
  onCopy,
  canCopy,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  onDelete: () => void;
  onCopy?: () => void;
  canCopy: boolean;
  lang: string;
}) {
  if (!open) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[55] flex items-end justify-center bg-black/30 backdrop-blur-sm sm:items-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="bg-white dark:bg-[#1a1714] rounded-t-2xl sm:rounded-2xl w-full max-w-sm p-2 pb-6 sm:pb-2 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {canCopy && onCopy && (
            <button
              onClick={() => { onCopy(); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors touch-manipulation"
            >
              <Copy className="w-5 h-5 text-gray-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t("msg.copy", lang)}</span>
            </button>
          )}
          <button
            onClick={() => { onDelete(); onClose(); }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors touch-manipulation"
          >
            <Trash2 className="w-5 h-5 text-red-500" />
            <span className="text-sm font-medium text-red-500">{t("common.delete", lang)}</span>
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ── Image Lightbox with Zoom ───────────────────────────── */

function ImageLightbox({ src, onClose }: { src: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const lastTap = useRef(0);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement>(null);

  // Double-tap to zoom
  const handleDoubleTap = useCallback((clientX: number, clientY: number) => {
    if (scale > 1) {
      setScale(1);
      setPosition({ x: 0, y: 0 });
    } else {
      setScale(2.5);
      // Zoom toward tap point
      if (imgRef.current) {
        const rect = imgRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        setPosition({ x: (cx - clientX) * 1.5, y: (cy - clientY) * 1.5 });
      }
    }
  }, [scale]);

  const handleClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTap.current < 300) {
      const clientX = "touches" in e ? e.changedTouches?.[0]?.clientX ?? 0 : (e as React.MouseEvent).clientX;
      const clientY = "touches" in e ? e.changedTouches?.[0]?.clientY ?? 0 : (e as React.MouseEvent).clientY;
      handleDoubleTap(clientX, clientY);
    }
    lastTap.current = now;
  }, [handleDoubleTap]);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.stopPropagation();
    const newScale = Math.max(0.5, Math.min(5, scale - e.deltaY * 0.002));
    setScale(newScale);
    if (newScale <= 1) setPosition({ x: 0, y: 0 });
  }, [scale]);

  // Drag to pan when zoomed
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (scale <= 1) return;
    e.stopPropagation();
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...position };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [scale, position]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return;
    setPosition({
      x: posStart.current.x + (e.clientX - dragStart.current.x),
      y: posStart.current.y + (e.clientY - dragStart.current.y),
    });
  }, [dragging]);

  const handlePointerUp = useCallback(() => setDragging(false), []);

  // Swipe down to close (when not zoomed)
  const touchStartY = useRef(0);
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (scale > 1) return;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;
    if (deltaY > 80) onClose();
  }, [scale, onClose]);

  // Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2.5 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors touch-manipulation"
        aria-label="Close"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Loading spinner */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-10 h-10 border-3 border-white/20 border-t-white rounded-full animate-spin" />
        </div>
      )}

      <motion.img
        ref={imgRef}
        src={src}
        alt="Full size"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{
          scale: scale,
          opacity: loaded ? 1 : 0,
          x: position.x,
          y: position.y,
        }}
        exit={{ scale: 0.85, opacity: 0 }}
        transition={dragging ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 25 }}
        className="max-w-[95vw] max-h-[90vh] object-contain rounded-lg select-none"
        style={{ touchAction: scale > 1 ? "none" : "pinch-zoom", cursor: scale > 1 ? "grab" : "zoom-in" }}
        onClick={handleClick}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onLoad={() => setLoaded(true)}
        draggable={false}
      />
    </motion.div>
  );
}

/* ── Main Component ──────────────────────────────────────── */

export default function MessagesPage() {
  const { user, language } = useAuth();
  const { perConversation, markConversationRead: markRead, refreshUnreadCounts } = useUnread();
  const lang = language || "en";
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [sendingImage, setSendingImage] = useState(false);
  const [dismissedBanners, setDismissedBanners] = useState<Set<string>>(new Set());

  // Stories
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [ownStories, setOwnStories] = useState<Story[]>([]);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [storyViewerIndex, setStoryViewerIndex] = useState(0);
  const [showStoryCreator, setShowStoryCreator] = useState(false);

  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Typing indicator
  const [otherTyping, setOtherTyping] = useState(false);
  const typingDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSignalRef = useRef(0);

  const signalTyping = useCallback(async () => {
    if (!activeConv?.id) return;
    const now = Date.now();
    if (now - lastTypingSignalRef.current < 2000) return; // Debounce: max once per 2s
    lastTypingSignalRef.current = now;
    try {
      await fetch(`/api/conversations/${activeConv.id}/typing`, {
        method: "POST",
        credentials: "include",
      });
    } catch {}
  }, [activeConv?.id]);

  // Modals
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void;
    destructive?: boolean;
  }>({ open: false, title: "", body: "", confirmLabel: "", onConfirm: () => {} });

  const [actionMenu, setActionMenu] = useState<{
    open: boolean;
    message: ChatMessage | null;
  }>({ open: false, message: null });

  // Chat header options menu
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);

  // New message pill
  const [showNewMsgPill, setShowNewMsgPill] = useState(false);

  // Load dismissed banners
  useEffect(() => {
    try {
      const stored = localStorage.getItem("gharsetu-dismissed-banners");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.expiry && Date.now() > parsed.expiry) {
          localStorage.removeItem("gharsetu-dismissed-banners");
        } else {
          setDismissedBanners(new Set(parsed.ids || parsed));
        }
      }
    } catch {}
  }, []);

  const dismissBanner = (convId: string) => {
    setDismissedBanners((prev) => {
      const next = new Set(prev);
      next.add(convId);
      try {
        localStorage.setItem(
          "gharsetu-dismissed-banners",
          JSON.stringify({ ids: Array.from(next), expiry: Date.now() + 7 * 86400000 })
        );
      } catch {}
      return next;
    });
  };

  const loadStories = useCallback(async () => {
    if (!user) return;
    try {
      const [groups, mine] = await Promise.all([getStories(), getMyStories()]);
      setStoryGroups(groups);
      setOwnStories(mine);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (user) {
      getConversations()
        .then(setConversations)
        .finally(() => setLoading(false));
      loadStories();
    } else {
      setLoading(false);
    }
  }, [user, loadStories]);

  // Polling
  const activeConvIdRef = useRef<string | null>(null);
  activeConvIdRef.current = activeConv?.id || null;

  useEffect(() => {
    if (!activeConv?.id) return;
    const convId = activeConv.id;

    let interval = 3000;
    let timeoutId: ReturnType<typeof setTimeout>;
    let paused = document.hidden;

    const poll = async () => {
      if (paused || activeConvIdRef.current !== convId) return;

      try {
        const updated = await getConversationMessages(convId);
        if (updated && activeConvIdRef.current === convId) {
          setActiveConv((prev) => {
            if (!prev || prev.id !== convId) return prev;
            if (updated.messages.length !== prev.messages.length) {
              lastActivityRef.current = Date.now();
              interval = 3000;
              markConversationReadLocal(convId);

              // Check if user is scrolled up
              const container = messagesContainerRef.current;
              if (container) {
                const isNearBottom =
                  container.scrollHeight - container.scrollTop - container.clientHeight < 150;
                if (!isNearBottom) {
                  setShowNewMsgPill(true);
                }
              }
              return updated;
            }
            return prev;
          });
        }
      } catch {}

      const idle = Date.now() - lastActivityRef.current;
      if (idle > 120000) interval = 30000;
      else if (idle > 30000) interval = 10000;
      else interval = 3000;

      if (!paused && activeConvIdRef.current === convId) {
        timeoutId = setTimeout(poll, interval);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        paused = true;
        clearTimeout(timeoutId);
      } else {
        paused = false;
        interval = 3000;
        timeoutId = setTimeout(poll, 500);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    timeoutId = setTimeout(poll, interval);

    // Typing indicator poll (every 2s)
    let typingInterval: ReturnType<typeof setInterval> | null = null;
    typingInterval = setInterval(async () => {
      if (paused || activeConvIdRef.current !== convId) return;
      try {
        const res = await fetch(`/api/conversations/${convId}/typing`, { credentials: "include" });
        if (res.ok) {
          const body = await res.json();
          const typing = (body.data?.typingUserIds || []).length > 0;
          setOtherTyping(typing);
        }
      } catch {}
    }, 2000);

    return () => {
      clearTimeout(timeoutId);
      if (typingInterval) clearInterval(typingInterval);
      document.removeEventListener("visibilitychange", handleVisibility);
      setOtherTyping(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv?.id]);

  // Auto-scroll on new messages (only if already near bottom)
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < 150;
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setShowNewMsgPill(false);
    }
  }, [activeConv?.messages?.length]);

  // Scroll to bottom when chat finishes loading
  useEffect(() => {
    if (activeConv && !chatLoading) {
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
      });
    }
  }, [activeConv?.id, chatLoading]);

  const markConversationReadLocal = useCallback((convId: string) => {
    // Use UnreadContext for instant global update
    markRead(convId);
    // Also update local conversation list state
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
    );
  }, [markRead]);

  const openConversation = async (convId: string) => {
    setChatLoading(true);
    try {
      const detail = await getConversationMessages(convId);
      setActiveConv(detail);
      lastActivityRef.current = Date.now();
      window.history.pushState({ chat: convId }, "");
      markConversationReadLocal(convId);
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
      });
    } catch {
      toast.error(lang === "hi" ? "संदेश लोड नहीं हो सके" : "Failed to load messages");
    } finally {
      setChatLoading(false);
    }
  };

  // Browser back button
  useEffect(() => {
    const handlePopState = () => {
      if (activeConv) setActiveConv(null);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [activeConv]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim() || !activeConv || sending) return;
    setSending(true);
    lastActivityRef.current = Date.now();

    const optimisticMsg: ChatMessage = {
      _id: `optimistic-${Date.now()}`,
      senderId: user!.id,
      senderName: user!.name,
      text: newMsg.trim(),
      type: "text",
      status: "sent",
      createdAt: new Date().toISOString(),
    };
    const sentText = newMsg.trim();
    setNewMsg("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    setActiveConv((prev) =>
      prev ? { ...prev, messages: [...prev.messages, optimisticMsg] } : prev
    );

    try {
      const msg = await sendMessage(activeConv.id, sentText);
      if (msg) {
        setActiveConv((prev) => {
          if (!prev) return prev;
          const msgs = [...prev.messages];
          msgs[msgs.length - 1] = msg;
          return { ...prev, messages: msgs };
        });
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, lastMessage: msg.text, lastMessageAt: msg.createdAt }
              : c
          )
        );
      } else {
        setActiveConv((prev) => {
          if (!prev) return prev;
          return { ...prev, messages: prev.messages.slice(0, -1) };
        });
      }
    } catch {
      setActiveConv((prev) => {
        if (!prev) return prev;
        return { ...prev, messages: prev.messages.slice(0, -1) };
      });
      toast.error(lang === "hi" ? "संदेश भेजने में विफल" : "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const compressImageClient = useCallback((dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1200;
        let w = img.width;
        let h = img.height;
        if (w > MAX_WIDTH) {
          h = (h * MAX_WIDTH) / w;
          w = MAX_WIDTH;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error(lang === "hi" ? "छवि 10MB से छोटी होनी चाहिए" : "Image must be under 10MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const raw = reader.result as string;
      // Client-side compression before preview
      const compressed = await compressImageClient(raw);
      setImagePreview(compressed);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSendImage = async () => {
    if (!imagePreview || !activeConv || sendingImage) return;
    setSendingImage(true);
    lastActivityRef.current = Date.now();
    try {
      const msg = await sendImageMessage(activeConv.id, imagePreview);
      if (msg) {
        setActiveConv((prev) =>
          prev ? { ...prev, messages: [...prev.messages, msg] } : prev
        );
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, lastMessage: "📷 Photo", lastMessageAt: msg.createdAt }
              : c
          )
        );
      }
    } catch {
      toast.error(lang === "hi" ? "छवि भेजने में विफल" : "Failed to send image");
    } finally {
      setImagePreview(null);
      setSendingImage(false);
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMsg(e.target.value);
    lastActivityRef.current = Date.now();
    signalTyping();
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  };

  const getOtherName = (conv: Conversation | ConversationDetail) => {
    if (!user) return "User";
    const names = conv.participantNames || {};
    const otherId = conv.participants.find((p) => p !== user.id);
    return (otherId && names[otherId]) || "User";
  };

  const getOtherUser = (conv: Conversation) => {
    return conv.otherUser || null;
  };

  const handleViewStory = (targetId: string) => {
    // "me" → match by current user's actual ID
    const lookupId = targetId === "me" ? user?.id : targetId;
    const idx = storyGroups.findIndex((g) => g.userId === lookupId);
    if (idx >= 0) {
      setStoryViewerIndex(idx);
      setShowStoryViewer(true);
    }
  };

  const handleStoryViewed = async (storyId: string) => {
    try {
      await viewStory(storyId);
    } catch {}
  };

  const handleDeleteConversation = (convId: string) => {
    setConfirmModal({
      open: true,
      title: t("msg.deleteConversation", lang),
      body: t("msg.deleteConversationBody", lang),
      confirmLabel: t("common.delete", lang),
      destructive: true,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, open: false }));
        const success = await deleteConversation(convId);
        if (success) {
          setConversations((prev) => prev.filter((c) => c.id !== convId));
          if (activeConv?.id === convId) setActiveConv(null);
        }
      },
    });
  };

  const handleDeleteMessage = (msg: ChatMessage) => {
    if (!msg._id || !activeConv) return;
    setConfirmModal({
      open: true,
      title: t("msg.deleteMessage", lang),
      body: t("msg.deleteMessageBody", lang),
      confirmLabel: t("common.delete", lang),
      destructive: true,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, open: false }));
        const success = await deleteMessage(activeConv.id, msg._id!);
        if (success) {
          setActiveConv((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              messages: prev.messages.filter((m) => m._id !== msg._id),
            };
          });
        }
      },
    });
  };

  const handleCopyMessage = (msg: ChatMessage) => {
    if (msg.text) {
      navigator.clipboard.writeText(msg.text).then(() => {
        toast.success(t("msg.copied", lang));
      });
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowNewMsgPill(false);
  };

  const filteredConversations = searchQuery
    ? conversations.filter((c) => {
        const name = getOtherName(c).toLowerCase();
        const title = (c.listingTitle || "").toLowerCase();
        const q = searchQuery.toLowerCase();
        return name.includes(q) || title.includes(q);
      })
    : conversations;

  /* ── Not logged in ─── */
  if (!user) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-24 md:pb-12 min-h-screen bg-white dark:bg-[#0d0a06]">
          <div className="max-w-3xl mx-auto px-4 py-20 flex flex-col items-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#c9954c]/10 to-[#9e3a3a]/10 dark:from-[#c9954c]/5 dark:to-[#9e3a3a]/5 flex items-center justify-center mb-5">
              <MessageSquare size={42} className="text-[#c9954c]/40" />
            </div>
            <p className="text-[17px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {t("nav.messages", lang)}
            </p>
            <p className="text-[13px] text-gray-400 dark:text-gray-500 text-center max-w-[280px] mb-5">
              {t("msg.login", lang)}
            </p>
            <Link href="/login">
              <Button variant="primary" size="lg">
                {lang === "hi" ? "लॉगिन करें" : "Login"}
              </Button>
            </Link>
          </div>
        </main>
        <MobileNav />
      </>
    );
  }

  /* ── Main layout ─── */

  return (
    <>
      <Header />
      <main className="bg-white dark:bg-[#0d0a06] fixed top-16 bottom-16 md:bottom-0 left-0 right-0 overflow-hidden">
        <div className="flex h-full">
          {/* ═══════ Conversation list ═══════ */}
          <div
            className={cn(
              "w-full md:w-[350px] md:border-r border-gray-200 dark:border-gray-800 flex flex-col min-h-0",
              activeConv ? "hidden md:flex" : "flex"
            )}
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-2 shrink-0">
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                {t("msg.messages", lang)}
              </h1>
            </div>

            {/* Search */}
            <div className="px-4 py-2 shrink-0">
              <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800/60 rounded-xl px-3 py-2.5">
                <Search className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("msg.searchConversations", lang)}
                  className="flex-1 bg-transparent outline-none text-[16px] text-gray-900 dark:text-white placeholder:text-gray-400 touch-manipulation"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="text-gray-400 hover:text-gray-600 touch-manipulation"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Stories */}
            <div className="border-b border-gray-100 dark:border-gray-800 py-1 shrink-0">
              <StoriesRow
                storyGroups={storyGroups}
                ownStories={ownStories}
                onViewStory={handleViewStory}
                onCreateStory={() => setShowStoryCreator(true)}
              />
            </div>

            {/* Conversation items */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {loading ? (
                <div>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="animate-pulse flex gap-3 px-4 py-3.5 border-b border-gray-50 dark:border-gray-800/30"
                    >
                      <div className="w-[52px] h-[52px] rounded-full bg-gray-200 dark:bg-gray-800 shrink-0" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 rounded" />
                        <div className="h-3 w-36 bg-gray-100 dark:bg-gray-800/40 rounded" />
                        <div className="h-3 w-full bg-gray-100 dark:bg-gray-800/40 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800/50 dark:to-gray-700/30 flex items-center justify-center mb-4">
                    <MessageSquare size={36} className="text-gray-300 dark:text-gray-600" />
                  </div>
                  <p className="text-[16px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    {searchQuery ? t("msg.noResults", lang) : t("msg.noMessagesYet", lang)}
                  </p>
                  <p className="text-[13px] text-gray-400 dark:text-gray-500 text-center max-w-[240px] mb-4">
                    {searchQuery ? t("msg.tryDifferent", lang) : t("msg.startConversation", lang)}
                  </p>
                  {!searchQuery && (
                    <Link href="/search">
                      <Button variant="primary" size="md">
                        {t("msg.browseListings", lang)}
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const otherName = getOtherName(conv);
                  const otherUser = getOtherUser(conv);
                  const isActive = activeConv?.id === conv.id;
                  const unreadCount = perConversation[conv.id] ?? conv.unreadCount ?? 0;
                  const hasUnread = unreadCount > 0;
                  const gradient = getAvatarGradient(otherName);
                  const isSentByMe = conv.lastMessageSenderId === user?.id;
                  const isOtherOnline = isOnline(otherUser?.lastActiveAt);
                  const isImageMsg = conv.lastMessageType === "image";

                  return (
                    <motion.button
                      key={conv.id}
                      onClick={() => openConversation(conv.id)}
                      whileTap={{ scale: 0.99 }}
                      className={cn(
                        "w-full text-left px-4 py-3 transition-colors touch-manipulation",
                        "border-b border-gray-100 dark:border-gray-800/50",
                        hasUnread
                          ? "bg-[#c9954c]/5 dark:bg-[#c9954c]/[0.08]"
                          : isActive
                          ? "bg-[#c9954c]/10 dark:bg-[#c9954c]/10"
                          : "hover:bg-gray-50 dark:hover:bg-white/5 active:bg-gray-100 dark:active:bg-white/10"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {/* Avatar */}
                        <div className="relative shrink-0">
                          <div
                            className={cn(
                              "w-[52px] h-[52px] rounded-full bg-gradient-to-br flex items-center justify-center text-[15px] font-bold text-white",
                              "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#0d0a06]",
                              hasUnread ? "ring-[#c9954c]" : "ring-transparent",
                              gradient
                            )}
                          >
                            {otherUser?.avatar ? (
                              <img
                                src={otherUser.avatar}
                                alt=""
                                className="w-full h-full rounded-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              otherName.charAt(0).toUpperCase()
                            )}
                          </div>
                          {isOtherOnline && (
                            <div className="absolute bottom-0 right-0 w-[14px] h-[14px] rounded-full bg-green-500 border-2 border-white dark:border-[#0d0a06]" />
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={cn(
                                "text-[15px] truncate",
                                hasUnread
                                  ? "font-bold text-gray-900 dark:text-white"
                                  : "font-semibold text-gray-700 dark:text-gray-200"
                              )}
                            >
                              {otherName}
                            </p>
                            <span className={cn(
                              "text-[11px] shrink-0",
                              hasUnread
                                ? "text-[#c9954c] font-semibold"
                                : "text-gray-400 dark:text-gray-500"
                            )}>
                              {conv.lastMessageAt && formatRelativeTime(conv.lastMessageAt)}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#c9954c] dark:text-[#e5b87a] truncate mt-0.5 flex items-center gap-1">
                            <Package className="w-3 h-3 shrink-0 opacity-60" />
                            <span className="truncate">{conv.listingTitle}</span>
                          </p>
                          <div className="flex items-center justify-between mt-0.5">
                            <p
                              className={cn(
                                "text-[13px] truncate flex-1",
                                hasUnread
                                  ? "text-gray-600 dark:text-gray-300 font-medium"
                                  : "text-gray-400 dark:text-gray-500"
                              )}
                            >
                              {isSentByMe && (
                                <span className="text-gray-400 dark:text-gray-500">
                                  {t("msg.you", lang)}:{" "}
                                </span>
                              )}
                              {isImageMsg
                                ? `📷 ${t("msg.photo", lang)}`
                                : conv.lastMessage ||
                                  t("msg.newConversation", lang)}
                            </p>
                            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                              {/* Read ticks for sent messages */}
                              {isSentByMe && !hasUnread && conv.lastMessage && (
                                <span className="text-[10px] text-[#c9954c]">{"\u2713\u2713"}</span>
                              )}
                              {/* Unread badge */}
                              {hasUnread && (
                                <div className="min-w-[20px] h-5 rounded-full bg-[#c9954c] flex items-center justify-center px-1.5">
                                  <span className="text-[10px] font-bold text-white">
                                    {unreadCount > 99 ? "99+" : unreadCount}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>

          {/* ═══════ Chat area ═══════ */}
          <div
            className={cn(
              "flex-1 flex flex-col min-h-0 overflow-hidden",
              activeConv ? "flex" : "hidden md:flex"
            )}
          >
            {activeConv ? (
              <>
                {/* Chat header */}
                <div className="shrink-0 z-30 h-14 px-3 sm:px-4 border-b border-gray-200/80 dark:border-gray-800/80 flex items-center gap-3 bg-white dark:bg-[#0d0a06]">
                  <button
                    onClick={() => {
                      setActiveConv(null);
                      loadStories(); // re-fetch stories (new connections may exist)
                      window.history.back();
                    }}
                    aria-label="Back"
                    className="md:hidden p-2 -ml-1 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors touch-manipulation"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-700 dark:text-gray-200" />
                  </button>

                  {/* Avatar + Info */}
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full bg-gradient-to-br flex items-center justify-center text-xs font-bold text-white shrink-0",
                      getAvatarGradient(getOtherName(activeConv))
                    )}
                  >
                    {getOtherName(activeConv).charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                      {getOtherName(activeConv)}
                    </p>
                    {/* Online status - find other user from conversation list */}
                    {(() => {
                      const convInfo = conversations.find(
                        (c) => c.id === activeConv.id
                      );
                      const otherUser = convInfo?.otherUser;
                      const online = isOnline(otherUser?.lastActiveAt);
                      return online ? (
                        <p className="text-xs text-green-500 font-medium">
                          🟢 {t("msg.online", lang)}
                        </p>
                      ) : otherUser?.lastActiveAt ? (
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          {formatLastSeen(otherUser.lastActiveAt, lang)}
                        </p>
                      ) : null;
                    })()}
                  </div>

                  {/* Call + WhatsApp + Options */}
                  <div className="flex items-center gap-0.5">
                    {(() => {
                      const convInfo = conversations.find((c) => c.id === activeConv.id);
                      const contactPhone = convInfo?.showPhoneInChat !== false ? (convInfo?.listingContactPhone || convInfo?.otherUser?.phone) : null;
                      const contactWA = convInfo?.showPhoneInChat !== false ? (convInfo?.listingContactWhatsApp || contactPhone) : null;
                      return contactPhone ? (
                        <>
                          <motion.a
                            href={`tel:${contactPhone}`}
                            whileTap={{ scale: 0.85 }}
                            className="p-2 rounded-full text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 active:bg-emerald-100 dark:active:bg-emerald-900/30 transition-colors touch-manipulation"
                            title={t("msg.call", lang)}
                          >
                            <Phone size={19} />
                          </motion.a>
                          {contactWA && (
                            <motion.a
                              href={buildWhatsAppLink(contactWA, activeConv.listingTitle, lang)}
                              target="_blank"
                              rel="noopener noreferrer"
                              whileTap={{ scale: 0.85 }}
                              className="p-2 rounded-full text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 active:bg-green-100 dark:active:bg-green-900/30 transition-colors touch-manipulation"
                              title={t("msg.whatsapp", lang)}
                            >
                              <WhatsAppIcon size={19} />
                            </motion.a>
                          )}
                        </>
                      ) : null;
                    })()}
                  <div className="relative">
                    <button
                      onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors touch-manipulation"
                      aria-label="Options"
                    >
                      <MoreVertical className="w-5 h-5 text-gray-500" />
                    </button>
                    <AnimatePresence>
                      {showOptionsMenu && (
                        <>
                          <div
                            className="fixed inset-0 z-10"
                            onClick={() => setShowOptionsMenu(false)}
                          />
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="absolute right-0 top-10 z-20 bg-white dark:bg-[#1a1714] rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 py-1 min-w-[180px]"
                          >
                            <Link
                              href={`/listing/${activeConv.listingId}`}
                              onClick={() => setShowOptionsMenu(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                              <ExternalLink className="w-4 h-4" />
                              {t("msg.viewListing", lang)}
                            </Link>
                            <button
                              onClick={() => {
                                setShowOptionsMenu(false);
                                handleDeleteConversation(activeConv.id);
                              }}
                              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                            >
                              <Trash2 className="w-4 h-4" />
                              {t("common.delete", lang)}
                            </button>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                  </div>
                </div>

                {/* Safety banner */}
                {!dismissedBanners.has(activeConv.id) && (
                  <div className="shrink-0 mx-3 sm:mx-4 mt-2 p-2.5 bg-amber-50 dark:bg-amber-900/30 rounded-xl border border-amber-200/50 dark:border-amber-500/20 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-200 leading-snug flex-1">
                      🛡 {t("msg.meetInPublic", lang)}
                    </p>
                    <button
                      onClick={() => dismissBanner(activeConv.id)}
                      className="p-1 rounded-lg hover:bg-amber-200/50 transition-colors touch-manipulation"
                      aria-label="Dismiss"
                    >
                      <X className="w-3.5 h-3.5 text-amber-500" />
                    </button>
                  </div>
                )}

                {/* Listing context card */}
                {activeConv.listingTitle && (
                  <Link
                    href={`/listing/${activeConv.listingId}`}
                    className="shrink-0 mx-3 sm:mx-4 mt-2 p-2.5 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex items-center gap-3 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors touch-manipulation"
                  >
                    {activeConv.listingImage && (
                      <img
                        src={activeConv.listingImage}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                        loading="lazy"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-[#c9954c] shrink-0" />
                        {activeConv.listingTitle}
                      </p>
                      {activeConv.listingPrice && (
                        <p className="text-xs text-[#c9954c]">
                          ₹{activeConv.listingPrice.toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>
                    <ChevronDown className="w-4 h-4 text-gray-400 -rotate-90 shrink-0" />
                  </Link>
                )}

                {/* Messages area */}
                <div
                  ref={messagesContainerRef}
                  className="flex-1 overflow-y-auto overscroll-contain min-h-0 bg-gray-50 dark:bg-[#0d0a06]"
                >
                  <div className="min-h-full flex flex-col justify-end px-3 sm:px-4 py-3">
                  {chatLoading ? (
                    <div className="space-y-3 py-4">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={cn(
                            "flex gap-2",
                            i % 2 === 0 ? "justify-end" : "justify-start"
                          )}
                        >
                          {i % 2 !== 0 && (
                            <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-800 shrink-0 animate-pulse" />
                          )}
                          <div
                            className={cn(
                              "animate-pulse rounded-2xl",
                              i % 2 === 0
                                ? "bg-[#c9954c]/20 rounded-br-md"
                                : "bg-gray-200 dark:bg-gray-800 rounded-bl-md"
                            )}
                            style={{
                              width: `${120 + i * 30}px`,
                              height: "48px",
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : activeConv.messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#c9954c]/10 to-[#9e3a3a]/10 dark:from-[#c9954c]/5 dark:to-[#9e3a3a]/5 flex items-center justify-center mb-3">
                        <Send size={24} className="text-[#c9954c]/40" />
                      </div>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        {t("msg.sendFirst", lang)}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                    {activeConv.messages.map((msg, i) => {
                      const isMe = msg.senderId === user.id;
                      const dateDivider = shouldShowDateDivider(
                        activeConv.messages,
                        i,
                        lang
                      );
                      const showAvatar =
                        !isMe &&
                        (i === 0 ||
                          activeConv.messages[i - 1].senderId !==
                            msg.senderId);
                      const isSystem = msg.type === "system";

                      return (
                        <React.Fragment key={msg._id || i}>
                          {dateDivider && (
                            <div className="flex items-center gap-3 py-3">
                              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                              <span className="text-[11px] text-gray-400 dark:text-gray-500 font-medium">
                                {dateDivider}
                              </span>
                              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                            </div>
                          )}
                          {isSystem ? (
                            <div className="flex justify-center py-2">
                              <p className="text-xs italic text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-full">
                                {msg.text}
                              </p>
                            </div>
                          ) : (
                            <motion.div
                              initial={
                                i === activeConv.messages.length - 1
                                  ? isMe
                                    ? { opacity: 0, y: 10 }
                                    : { opacity: 0, x: -10 }
                                  : false
                              }
                              animate={{ opacity: 1, y: 0, x: 0 }}
                              transition={{ duration: 0.2 }}
                              className={cn(
                                "flex gap-2 mb-1",
                                isMe ? "justify-end" : "justify-start"
                              )}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                setActionMenu({ open: true, message: msg });
                              }}
                            >
                              {!isMe && (
                                <div
                                  className={cn(
                                    "w-7 h-7 shrink-0 self-end",
                                    showAvatar ? "" : "invisible"
                                  )}
                                >
                                  <div
                                    className={cn(
                                      "w-7 h-7 rounded-full bg-gradient-to-br flex items-center justify-center text-[10px] font-bold text-white",
                                      getAvatarGradient(
                                        getOtherName(activeConv)
                                      )
                                    )}
                                  >
                                    {getOtherName(activeConv)
                                      .charAt(0)
                                      .toUpperCase()}
                                  </div>
                                </div>
                              )}
                              <div
                                className={cn(
                                  "max-w-[75%] sm:max-w-[65%] px-3.5 py-2 rounded-2xl",
                                  isMe
                                    ? "bg-[#c9954c] dark:bg-[#a07a3a] text-white rounded-br-md shadow-sm shadow-[#c9954c]/20"
                                    : "bg-gray-100 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 rounded-bl-md"
                                )}
                              >
                                {msg.type === "image" && msg.image && (
                                  <button
                                    onClick={() => setLightboxImage(msg.fullImage || msg.image!)}
                                    className="block mb-1 rounded-lg overflow-hidden max-w-[240px] touch-manipulation"
                                  >
                                    <img
                                      src={msg.image}
                                      alt="Shared"
                                      className="w-full h-auto rounded-lg"
                                      loading="lazy"
                                    />
                                  </button>
                                )}
                                {!(
                                  msg.type === "image" &&
                                  (msg.text === "📷 Photo" || !msg.text)
                                ) && (
                                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                                    {msg.text}
                                  </p>
                                )}
                                <p
                                  className={cn(
                                    "text-[11px] mt-0.5 text-right flex items-center justify-end gap-0.5",
                                    isMe
                                      ? "text-white/50"
                                      : "text-gray-400 dark:text-gray-500"
                                  )}
                                >
                                  {new Date(msg.createdAt).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" }
                                  )}
                                  {isMe && (
                                    <span className="ml-0.5">
                                      {msg.status === "read" ? (
                                        <span className="text-white/70">
                                          {"\u2713\u2713"}
                                        </span>
                                      ) : msg.status === "delivered" ? (
                                        "\u2713\u2713"
                                      ) : (
                                        "\u2713"
                                      )}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </React.Fragment>
                      );
                    })}
                    </div>
                  )}
                  {/* Typing indicator */}
                  {otherTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex gap-2 items-end px-1 py-1"
                    >
                      <div className={cn("w-7 h-7 rounded-full bg-gradient-to-br flex items-center justify-center text-[10px] font-bold text-white", getAvatarGradient(getOtherName(activeConv)))}>
                        {getOtherName(activeConv).charAt(0).toUpperCase()}
                      </div>
                      <div className="bg-gray-100 dark:bg-gray-800/80 rounded-2xl rounded-bl-md px-4 py-2.5 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                  </div>
                </div>

                {/* New message pill */}
                <AnimatePresence>
                  {showNewMsgPill && (
                    <motion.button
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      onClick={scrollToBottom}
                      className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#c9954c] text-white text-sm font-medium shadow-lg touch-manipulation"
                    >
                      <ArrowDown className="w-4 h-4" />
                      {t("msg.newMessage", lang)} ↓
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Image preview */}
                {imagePreview && (
                  <div className="shrink-0 mx-3 sm:mx-4 mb-2 p-3 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-end gap-3">
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => setImagePreview(null)}
                        className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 flex items-center justify-center touch-manipulation"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      onClick={handleSendImage}
                      disabled={sendingImage}
                      className="px-4 py-2 bg-[#c9954c] hover:bg-[#b8843e] disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors touch-manipulation"
                    >
                      {sendingImage
                        ? t("msg.sending", lang)
                        : lang === "hi"
                        ? "भेजें"
                        : "Send"}
                    </button>
                  </div>
                )}

                {/* Input bar */}
                <form
                  onSubmit={handleSend}
                  className="shrink-0 z-20 px-3 py-2.5 border-t border-gray-200/80 dark:border-gray-800/80 bg-white dark:bg-[#0d0a06]"
                >
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2.5 rounded-xl text-gray-400 hover:text-[#c9954c] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0 mb-0.5 touch-manipulation"
                      aria-label="Send image"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />

                    <textarea
                      ref={textareaRef}
                      value={newMsg}
                      onChange={handleTextareaInput}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend(e);
                        }
                      }}
                      placeholder={t("msg.typeMessage", lang)}
                      className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-2xl px-4 py-2.5 text-[16px] outline-none text-gray-900 dark:text-white placeholder:text-gray-400 focus:ring-2 focus:ring-[#c9954c]/30 transition-shadow resize-none overflow-hidden touch-manipulation"
                      rows={1}
                      maxLength={2000}
                      style={{ maxHeight: "120px" }}
                    />

                    <AnimatePresence>
                      {newMsg.trim() && (
                        <motion.button
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ type: "spring", stiffness: 400, damping: 20 }}
                          whileTap={{ scale: 0.85 }}
                          type="submit"
                          disabled={sending}
                          aria-label="Send"
                          className="p-2.5 bg-[#c9954c] hover:bg-[#b8843e] disabled:opacity-50 text-white rounded-full transition-colors shrink-0 mb-0.5 shadow-md shadow-[#c9954c]/25 touch-manipulation"
                        >
                          <Send className="w-5 h-5" />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 hidden md:flex flex-col items-center justify-center bg-gray-50 dark:bg-[#0d0a06] px-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#c9954c]/10 to-[#9e3a3a]/10 dark:from-[#c9954c]/5 dark:to-[#9e3a3a]/5 flex items-center justify-center mb-5">
                  <MessageSquare size={42} className="text-[#c9954c]/40" />
                </div>
                <p className="text-[17px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  {t("msg.selectConversation", lang)}
                </p>
                <p className="text-[13px] text-gray-400 dark:text-gray-500 text-center max-w-[280px]">
                  {t("msg.startConversation", lang)}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
      <MobileNav />

      {/* Image Lightbox with Zoom */}
      <AnimatePresence>
        {lightboxImage && (
          <ImageLightbox
            src={lightboxImage}
            onClose={() => setLightboxImage(null)}
          />
        )}
      </AnimatePresence>

      {/* Story Viewer */}
      {showStoryViewer && storyGroups.length > 0 && (
        <StoryViewer
          storyGroups={storyGroups}
          initialGroupIndex={storyViewerIndex}
          currentUserId={user.id}
          onClose={() => {
            setShowStoryViewer(false);
            loadStories();
          }}
          onViewed={handleStoryViewed}
          onAddStory={() => setShowStoryCreator(true)}
        />
      )}

      {/* Story Creator */}
      {showStoryCreator && (
        <StoryCreator
          onClose={() => setShowStoryCreator(false)}
          onCreated={() => {
            setShowStoryCreator(false);
            loadStories();
          }}
        />
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        body={confirmModal.body}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={t("common.cancel", lang)}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
        destructive={confirmModal.destructive}
      />

      {/* Message Action Menu */}
      <MessageActionMenu
        open={actionMenu.open}
        onClose={() => setActionMenu({ open: false, message: null })}
        onDelete={() => {
          if (actionMenu.message) handleDeleteMessage(actionMenu.message);
        }}
        onCopy={() => {
          if (actionMenu.message) handleCopyMessage(actionMenu.message);
        }}
        canCopy={actionMenu.message?.type !== "image"}
        lang={lang}
      />
    </>
  );
}

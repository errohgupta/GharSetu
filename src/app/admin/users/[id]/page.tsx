"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  Shield,
  ShieldAlert,
  ShieldOff,
  Ban,
  UserX,
  UserCheck,
  KeyRound,
  LogOut,
  Download,
  Trash2,
  Tag,
  StickyNote,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Activity,
  Eye,
  Search,
  MessageSquare,
  Monitor,
  Globe,
  ScrollText,
  Package,
  BarChart3,
  Fingerprint,
  X,
  ChevronRight,
  ExternalLink,
  Plus,
  Send,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import { useAuth } from "@/lib/auth-context";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import Modal from "@/components/ui/Modal";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ── Helpers ──────────────────────────────────────────────────────────────────

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  return `${local.charAt(0)}${"*".repeat(Math.max(local.length - 2, 1))}${local.charAt(local.length - 1)}@${domain}`;
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 6) return phone || "--";
  return `${phone.slice(0, 3)}${"*".repeat(phone.length - 5)}${phone.slice(-2)}`;
}

function maskIP(ip: string): string {
  if (!ip) return "--";
  const parts = ip.split(".");
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  return ip;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

function relativeTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

const STATUS_BADGE: Record<string, { variant: "success" | "warning" | "danger" | "info" | "default"; label: string }> = {
  active: { variant: "success", label: "Active" },
  pending: { variant: "warning", label: "Pending" },
  rejected: { variant: "danger", label: "Rejected" },
  sold: { variant: "info", label: "Sold" },
  expired: { variant: "default", label: "Expired" },
};

const TABS = [
  { key: "identity", label: "Identity", icon: Fingerprint },
  { key: "activity", label: "Activity", icon: Activity },
  { key: "listings", label: "Listings", icon: Package },
  { key: "messages", label: "Messages", icon: MessageSquare },
  { key: "sessions", label: "Sessions", icon: Monitor },
  { key: "timeline", label: "Timeline", icon: ScrollText },
  { key: "notes", label: "Notes", icon: StickyNote },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const EVENT_TYPE_COLORS: Record<string, string> = {
  navigation: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  engagement: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  conversion: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  system: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  search: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  listing: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  auth: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  chat: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
};

// ── Trust Score Gauge ────────────────────────────────────────────────────────

function TrustGauge({ score }: { score: number }) {
  const color =
    score >= 70
      ? "text-emerald-500"
      : score >= 40
        ? "text-amber-500"
        : "text-rose-500";
  const bgColor =
    score >= 70
      ? "stroke-emerald-500"
      : score >= 40
        ? "stroke-amber-500"
        : "stroke-rose-500";
  const circumference = 2 * Math.PI * 36;
  const filled = (score / 100) * circumference;

  return (
    <div className="relative w-20 h-20">
      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r="36"
          fill="none"
          strokeWidth="6"
          className="stroke-navy-100 dark:stroke-navy-800"
        />
        <circle
          cx="40"
          cy="40"
          r="36"
          fill="none"
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - filled}
          strokeLinecap="round"
          className={bgColor}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("font-display text-lg font-bold", color)}>
          {score}
        </span>
      </div>
    </div>
  );
}

// ── Simple Bar Chart ─────────────────────────────────────────────────────────

function SimpleBarChart({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-2">
      {data.map((item) => (
        <div key={item.label} className="flex items-center gap-3">
          <span className="text-caption text-navy-500 w-28 truncate text-right">
            {item.label}
          </span>
          <div className="flex-1 h-5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / max) * 100}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="h-full bg-accent-500 rounded-full"
            />
          </div>
          <span className="text-caption font-semibold text-navy-700 dark:text-navy-200 w-10 text-right">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function UserDossierPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;
  const { user: adminUser } = useAuth();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("identity");
  const [showEmailFull, setShowEmailFull] = useState(false);
  const [showPhoneFull, setShowPhoneFull] = useState(false);
  const [showIPs, setShowIPs] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [timelineFilter, setTimelineFilter] = useState("all");
  const [timelineCount, setTimelineCount] = useState(50);

  const fetchDossier = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/admin/users/${userId}/dossier`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || "Failed to load user data");
      }
    } catch {
      toast.error("Failed to load user data");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchDossier();
  }, [fetchDossier]);

  const performAction = async (
    action: string,
    extra: Record<string, any> = {}
  ) => {
    setActionLoading(action);
    try {
      const res = await fetch(`${BASE}/api/admin/users/${userId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.data?.message || "Action completed");
        fetchDossier();
      } else {
        toast.error(json.error || "Action failed");
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Modal-based action handlers (no native confirm/prompt) ──
  const [adminModal, setAdminModal] = useState<{
    open: boolean;
    type: "confirm" | "prompt";
    title: string;
    description: string;
    variant: "danger" | "primary" | "warning";
    inputLabel?: string;
    inputPlaceholder?: string;
    inputs?: { key: string; label: string; placeholder: string; required?: boolean }[];
    confirmLabel: string;
    onConfirm: (values?: Record<string, string>) => void;
  }>({ open: false, type: "confirm", title: "", description: "", variant: "primary", confirmLabel: "Confirm", onConfirm: () => {} });
  const [adminInputValues, setAdminInputValues] = useState<Record<string, string>>({});

  const closeAdminModal = () => {
    setAdminModal((prev) => ({ ...prev, open: false }));
    setAdminInputValues({});
  };

  const handleSuspend = () => {
    setAdminInputValues({});
    setAdminModal({
      open: true, type: "prompt", title: "Suspend User", description: "Provide a reason and optional expiry date.",
      variant: "warning", confirmLabel: "Suspend",
      inputs: [
        { key: "reason", label: "Reason", placeholder: "Reason for suspension", required: true },
        { key: "expiry", label: "Expiry Date", placeholder: "YYYY-MM-DD (leave empty for indefinite)" },
      ],
      onConfirm: (vals) => {
        if (!vals?.reason) { toast.error("Reason is required"); return; }
        performAction("suspend", { reason: vals.reason, expiryDate: vals.expiry || undefined });
        closeAdminModal();
      },
    });
  };

  const handleBan = () => {
    setAdminInputValues({});
    setAdminModal({
      open: true, type: "prompt", title: "Permanently Ban User",
      description: "This will permanently ban the user and reject all their listings.",
      variant: "danger", confirmLabel: "Ban User",
      inputs: [{ key: "reason", label: "Reason", placeholder: "Reason for permanent ban", required: true }],
      onConfirm: (vals) => {
        if (!vals?.reason) { toast.error("Reason is required"); return; }
        performAction("ban", { reason: vals.reason });
        closeAdminModal();
      },
    });
  };

  const handleUnban = () => {
    setAdminModal({
      open: true, type: "confirm", title: "Unban User", description: "Unban this user and restore their access?",
      variant: "primary", confirmLabel: "Unban",
      onConfirm: () => { performAction("unban"); closeAdminModal(); },
    });
  };

  const handleVerify = () => performAction("verify");

  const handleForceLogout = () => {
    setAdminModal({
      open: true, type: "confirm", title: "Force Logout",
      description: "Force logout all active sessions for this user?",
      variant: "warning", confirmLabel: "Force Logout",
      onConfirm: () => { performAction("forceLogout"); closeAdminModal(); },
    });
  };

  const handleForcePasswordReset = () => {
    setAdminModal({
      open: true, type: "confirm", title: "Force Password Reset",
      description: "Force password reset on next login?",
      variant: "warning", confirmLabel: "Force Reset",
      onConfirm: () => { performAction("forcePasswordReset"); closeAdminModal(); },
    });
  };

  const handleTag = () => {
    setAdminInputValues({});
    setAdminModal({
      open: true, type: "prompt", title: "Add Tag",
      description: "Enter a tag for this user.",
      variant: "primary", confirmLabel: "Add Tag",
      inputs: [{ key: "tag", label: "Tag", placeholder: "VIP, fraudster, beta_tester, etc.", required: true }],
      onConfirm: (vals) => {
        if (!vals?.tag) return;
        performAction("tag", { tag: vals.tag });
        closeAdminModal();
      },
    });
  };

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    performAction("addNote", { note: noteText.trim() });
    setNoteText("");
  };

  const handleDeleteNote = (noteId: string) => {
    setAdminModal({
      open: true, type: "confirm", title: "Delete Note",
      description: "Delete this note?",
      variant: "danger", confirmLabel: "Delete",
      onConfirm: () => { performAction("deleteNote", { noteId }); closeAdminModal(); },
    });
  };

  const handleDeleteUser = () => {
    setAdminInputValues({});
    setAdminModal({
      open: true, type: "prompt", title: "DELETE USER",
      description: "THIS CANNOT BE UNDONE. Delete user and ALL their data?",
      variant: "danger", confirmLabel: "Delete Forever",
      inputs: [{ key: "reason", label: "Reason", placeholder: "Reason for deleting user", required: true }],
      onConfirm: (vals) => {
        if (!vals?.reason) { toast.error("Reason is required"); return; }
        performAction("deleteUser", { reason: vals.reason });
        closeAdminModal();
      },
    });
  };

  const handleExportData = async () => {
    setActionLoading("exportData");
    try {
      const res = await fetch(`${BASE}/api/admin/users/${userId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "exportData" }),
      });
      const json = await res.json();
      if (json.success) {
        const blob = new Blob([JSON.stringify(json.data, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `user-${userId}-export.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Data exported");
      }
    } catch {
      toast.error("Export failed");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/admin/users")}
            className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800"
          >
            <ArrowLeft size={20} className="text-navy-500" />
          </button>
          <div className="h-8 w-48 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-32 bg-navy-100 dark:bg-navy-800 rounded-2xl animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => router.push("/admin/users")}
          className="flex items-center gap-2 text-accent-500 hover:text-accent-600"
        >
          <ArrowLeft size={18} /> Back to Users
        </button>
        <EmptyState
          icon={<UserX className="w-9 h-9 text-navy-400" />}
          title="User not found"
          description="This user may have been deleted."
        />
      </div>
    );
  }

  const u = data.user;
  const seg = data.segment;

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Back button */}
      <button
        onClick={() => router.push("/admin/users")}
        className="flex items-center gap-2 text-body-sm text-accent-500 hover:text-accent-600 font-medium"
      >
        <ArrowLeft size={16} /> Back to Users
      </button>

      {/* ══════════ HEADER ══════════ */}
      <div
        className={cn(
          "card p-6",
          u.isBlocked && "border-rose-300 dark:border-rose-800"
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-start gap-5">
          {/* Avatar + Basic Info */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div
              className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center overflow-hidden shrink-0",
                u.isBlocked
                  ? "bg-rose-200 dark:bg-rose-900/40"
                  : "bg-gradient-to-br from-accent-500 to-accent-700"
              )}
            >
              {u.avatar ? (
                <img
                  src={u.avatar}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-semibold text-white">
                  {u.name?.charAt(0)?.toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-h2 text-navy-900 dark:text-navy-100">
                  {u.name}
                </h1>
                {u.isVerified && (
                  <BadgeCheck size={20} className="text-emerald-500" />
                )}
                <Badge
                  variant={u.role === "admin" ? "info" : "default"}
                  size="sm"
                >
                  {u.role}
                </Badge>
                {u.isBlocked && (
                  <Badge variant="danger" size="sm">
                    Blocked
                  </Badge>
                )}
              </div>

              {/* Contact info - masked by default */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 mt-1.5">
                <button
                  onClick={() => setShowEmailFull(!showEmailFull)}
                  className="flex items-center gap-1.5 text-body-sm text-navy-500 hover:text-navy-700 dark:hover:text-navy-300"
                >
                  <Mail size={14} />
                  {showEmailFull ? u.email : maskEmail(u.email)}
                </button>
                <button
                  onClick={() => setShowPhoneFull(!showPhoneFull)}
                  className="flex items-center gap-1.5 text-body-sm text-navy-500 hover:text-navy-700 dark:hover:text-navy-300"
                >
                  <Phone size={14} />
                  {showPhoneFull ? u.phone || "--" : maskPhone(u.phone)}
                </button>
              </div>

              {/* Dates */}
              <div className="flex items-center gap-4 mt-2 text-caption text-navy-400">
                <span className="flex items-center gap-1">
                  <Calendar size={12} /> Joined{" "}
                  {relativeTime(u.createdAt)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={12} /> Last active{" "}
                  {u.lastLoginAt ? relativeTime(u.lastLoginAt) : "Never"}
                </span>
              </div>

              {/* Segment badges */}
              {seg?.segments?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {seg.segments.map((s: string) => (
                    <Badge key={s} variant="primary" size="sm">
                      {s.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Trust Score Gauge */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <TrustGauge score={u.trustScore || 0} />
            <span className="text-micro text-navy-400">Trust Score</span>
          </div>
        </div>

        {/* Blocked reason */}
        {u.isBlocked && u.blockedReason && (
          <div className="mt-4 px-3 py-2 bg-rose-50 dark:bg-rose-950/20 rounded-lg text-caption text-rose-600 dark:text-rose-400">
            <strong>Block reason:</strong> {u.blockedReason}
          </div>
        )}

        {/* Quick Actions Row */}
        <div className="mt-4 pt-4 border-t border-navy-100 dark:border-navy-800 flex flex-wrap gap-2">
          {!u.isBlocked ? (
            <>
              <Button
                size="sm"
                variant="outline"
                icon={<ShieldAlert />}
                onClick={handleSuspend}
                loading={actionLoading === "suspend"}
              >
                Suspend
              </Button>
              <Button
                size="sm"
                variant="danger"
                icon={<Ban />}
                onClick={handleBan}
                loading={actionLoading === "ban"}
              >
                Ban
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="primary"
              icon={<ShieldOff />}
              onClick={handleUnban}
              loading={actionLoading === "unban"}
            >
              Unban
            </Button>
          )}
          {!u.isVerified && (
            <Button
              size="sm"
              variant="primary"
              icon={<BadgeCheck />}
              onClick={handleVerify}
              loading={actionLoading === "verify"}
            >
              Verify
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            icon={<Send />}
            onClick={() => toast("Notification feature coming soon")}
          >
            Notify
          </Button>
        </div>
      </div>

      {/* ══════════ STATS ROW ══════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="card p-3 text-center">
          <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
            {data.stats?.totalListings || 0}
          </p>
          <p className="text-micro text-navy-500">Total Ads</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h3 text-emerald-600">
            {data.stats?.activeListings || 0}
          </p>
          <p className="text-micro text-navy-500">Active</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
            {data.activity?.totalSessions || 0}
          </p>
          <p className="text-micro text-navy-500">Sessions</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
            {data.activity?.totalPageViews || 0}
          </p>
          <p className="text-micro text-navy-500">Page Views</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
            {data.stats?.totalConversations || 0}
          </p>
          <p className="text-micro text-navy-500">Conversations</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
            {data.activity?.engagementScore || 0}
          </p>
          <p className="text-micro text-navy-500">Engagement</p>
        </div>
      </div>

      {/* ══════════ TABS ══════════ */}
      <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-lg text-caption font-medium whitespace-nowrap transition-colors",
                activeTab === tab.key
                  ? "bg-accent-500 text-white"
                  : "bg-white dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-slate-100 dark:hover:bg-navy-700"
              )}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ══════════ TAB CONTENT ══════════ */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* ─── IDENTITY TAB ─── */}
          {activeTab === "identity" && (
            <div className="space-y-5">
              {/* Linked Visitors */}
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                    <Fingerprint size={14} /> Linked Visitor IDs (
                    {data.identity?.visitors?.length || 0})
                  </h4>
                </div>
                <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-64 overflow-y-auto">
                  {data.identity?.visitors?.map((v: any) => (
                    <div
                      key={v.visitorId || v.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-body-sm font-mono text-navy-700 dark:text-navy-300 truncate">
                          {v.visitorId}
                        </p>
                        <p className="text-micro text-navy-400">
                          {v.deviceType || "Unknown"} &middot;{" "}
                          {v.osName || "?"} &middot;{" "}
                          {v.browserName || "?"} &middot;{" "}
                          {v.totalSessions} sessions &middot;{" "}
                          {v.totalPageViews} pages
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-micro text-navy-400">
                          Last: {relativeTime(v.lastSeenAt)}
                        </p>
                        {v.mergedInto && (
                          <Badge variant="warning" size="sm">
                            Merged
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!data.identity?.visitors ||
                    data.identity.visitors.length === 0) && (
                    <div className="px-4 py-5 text-center text-body-sm text-navy-400">
                      No linked visitors
                    </div>
                  )}
                </div>
              </div>

              {/* Devices */}
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                    <Monitor size={14} /> Devices ({data.devices?.length || 0})
                  </h4>
                </div>
                <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-64 overflow-y-auto">
                  {data.devices?.map((d: any, i: number) => (
                    <div key={i} className="px-4 py-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-body-sm text-navy-700 dark:text-navy-300">
                          {d.browserName} {d.browserVersion} &middot;{" "}
                          {d.osName} {d.osVersion}
                        </p>
                        <span className="text-micro text-navy-400">
                          {d.sessions} sessions
                        </span>
                      </div>
                      <p className="text-micro text-navy-400 flex items-center gap-2">
                        {d.deviceType && <span>{d.deviceType}</span>}
                        {d.ipCity && <span>&middot; {d.ipCity}</span>}
                        <span>
                          &middot; Last: {formatDate(d.lastSeen)}
                        </span>
                      </p>
                    </div>
                  ))}
                  {(!data.devices || data.devices.length === 0) && (
                    <div className="px-4 py-5 text-center text-body-sm text-navy-400">
                      No device data
                    </div>
                  )}
                </div>
              </div>

              {/* IP Addresses */}
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                    <Globe size={14} /> IP Addresses (
                    {data.identity?.ips?.length || 0})
                  </h4>
                  <button
                    onClick={() => setShowIPs(!showIPs)}
                    className="text-micro text-accent-500 hover:text-accent-600 font-medium"
                  >
                    {showIPs ? "Mask" : "Reveal"}
                  </button>
                </div>
                <div className="px-4 py-3 flex flex-wrap gap-2">
                  {data.identity?.ips?.map((ip: string) => (
                    <span
                      key={ip}
                      className="px-2 py-1 bg-navy-50 dark:bg-navy-800 rounded text-caption font-mono text-navy-600 dark:text-navy-300"
                    >
                      {showIPs ? ip : maskIP(ip)}
                    </span>
                  ))}
                  {(!data.identity?.ips ||
                    data.identity.ips.length === 0) && (
                    <span className="text-body-sm text-navy-400">
                      No IP data
                    </span>
                  )}
                </div>
              </div>

              {/* Account Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-4">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-3">
                    Account Info
                  </h4>
                  <div className="space-y-2 text-body-sm">
                    <div className="flex justify-between">
                      <span className="text-navy-400">Language</span>
                      <span className="text-navy-700 dark:text-navy-200">
                        {u.language === "hi" ? "Hindi" : "English"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-navy-400">Login Count</span>
                      <span className="text-navy-700 dark:text-navy-200">
                        {u.loginCount || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-navy-400">
                        Profile Completeness
                      </span>
                      <span className="text-navy-700 dark:text-navy-200">
                        {data.identity?.profileCompleteness || 0}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-navy-400">
                        Verification Status
                      </span>
                      <Badge
                        variant={
                          u.verificationStatus === "approved"
                            ? "success"
                            : u.verificationStatus === "rejected"
                              ? "danger"
                              : u.verificationStatus === "pending"
                                ? "warning"
                                : "default"
                        }
                        size="sm"
                      >
                        {u.verificationStatus || "none"}
                      </Badge>
                    </div>
                    {u.location?.city && (
                      <div className="flex justify-between">
                        <span className="text-navy-400">Location</span>
                        <span className="text-navy-700 dark:text-navy-200 flex items-center gap-1">
                          <MapPin size={12} />
                          {u.location.area}, {u.location.city}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Account Flags */}
                <div className="card p-4">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-3">
                    Flags & Risk
                  </h4>
                  <div className="space-y-3">
                    {data.identity?.accountFlags?.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {data.identity.accountFlags.map(
                          (flag: string) => (
                            <Badge
                              key={flag}
                              variant="danger"
                              size="sm"
                              icon={<AlertTriangle size={10} />}
                            >
                              {flag.replace(/_/g, " ")}
                            </Badge>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-body-sm text-emerald-600">
                        No flags -- clean account
                      </p>
                    )}
                    {seg && (
                      <div className="space-y-1 text-body-sm">
                        <div className="flex justify-between">
                          <span className="text-navy-400">Churn Risk</span>
                          <Badge
                            variant={
                              seg.churnRisk === "high"
                                ? "danger"
                                : seg.churnRisk === "medium"
                                  ? "warning"
                                  : "success"
                            }
                            size="sm"
                          >
                            {seg.churnRisk}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-navy-400">Fraud Score</span>
                          <span
                            className={cn(
                              "font-semibold",
                              seg.fraudScore > 50
                                ? "text-rose-600"
                                : "text-navy-700 dark:text-navy-200"
                            )}
                          >
                            {seg.fraudScore}/100
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Identity Merges */}
              {data.identity?.identityMerges?.length > 0 && (
                <div className="card overflow-hidden">
                  <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                    <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">
                      Identity Merges
                    </h4>
                  </div>
                  <div className="divide-y divide-navy-100 dark:divide-navy-800">
                    {data.identity.identityMerges.map(
                      (m: any, i: number) => (
                        <div key={i} className="px-4 py-2.5">
                          <p className="text-body-sm text-navy-700 dark:text-navy-300">
                            <span className="font-mono text-caption">
                              {m.fromVisitorId}
                            </span>{" "}
                            &rarr;{" "}
                            <span className="font-mono text-caption">
                              {m.toVisitorId}
                            </span>
                          </p>
                          <p className="text-micro text-navy-400">
                            {m.mergeReason} &middot; Confidence:{" "}
                            {Math.round(m.confidence * 100)}% &middot;{" "}
                            {relativeTime(m.mergedAt)}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── ACTIVITY TAB ─── */}
          {activeTab === "activity" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="card p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {data.activity?.totalSessions || 0}
                  </p>
                  <p className="text-micro text-navy-500">Sessions</p>
                </div>
                <div className="card p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {data.activity?.totalPageViews || 0}
                  </p>
                  <p className="text-micro text-navy-500">Page Views</p>
                </div>
                <div className="card p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {data.activity?.totalSearches || 0}
                  </p>
                  <p className="text-micro text-navy-500">Searches</p>
                </div>
                <div className="card p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {formatDuration(data.activity?.avgSessionDuration || 0)}
                  </p>
                  <p className="text-micro text-navy-500">Avg Duration</p>
                </div>
              </div>

              {/* Category Views */}
              {data.activity?.categoryViews &&
                Object.keys(data.activity.categoryViews).length > 0 && (
                  <div className="card p-4">
                    <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-4 flex items-center gap-2">
                      <BarChart3 size={14} /> Most Viewed Categories
                    </h4>
                    <SimpleBarChart
                      data={Object.entries(data.activity.categoryViews)
                        .sort(
                          ([, a]: any, [, b]: any) =>
                            (b as number) - (a as number)
                        )
                        .slice(0, 8)
                        .map(([label, value]: any) => ({
                          label,
                          value: value as number,
                        }))}
                    />
                  </div>
                )}

              {/* Recent Searches */}
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                    <Search size={14} /> Recent Searches
                  </h4>
                </div>
                <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-48 overflow-y-auto">
                  {data.activity?.recentSearches?.map(
                    (s: any, i: number) => (
                      <div
                        key={i}
                        className="px-4 py-2 flex items-center justify-between"
                      >
                        <span className="text-body-sm text-navy-700 dark:text-navy-300">
                          &ldquo;{s.query}&rdquo;
                        </span>
                        <span className="text-micro text-navy-400">
                          {relativeTime(s.timestamp)}
                        </span>
                      </div>
                    )
                  )}
                  {(!data.activity?.recentSearches ||
                    data.activity.recentSearches.length === 0) && (
                    <div className="px-4 py-5 text-center text-body-sm text-navy-400">
                      No searches recorded
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Pages */}
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                  <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                    <Eye size={14} /> Recent Pages Viewed
                  </h4>
                </div>
                <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-64 overflow-y-auto">
                  {data.activity?.recentPages?.map(
                    (p: any, i: number) => (
                      <div
                        key={i}
                        className="px-4 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-body-sm text-navy-700 dark:text-navy-300 truncate">
                            {p.title || p.url}
                          </p>
                          <p className="text-micro text-navy-400 truncate">
                            {p.url}
                          </p>
                        </div>
                        <span className="text-micro text-navy-400 shrink-0">
                          {relativeTime(p.timestamp)}
                        </span>
                      </div>
                    )
                  )}
                  {(!data.activity?.recentPages ||
                    data.activity.recentPages.length === 0) && (
                    <div className="px-4 py-5 text-center text-body-sm text-navy-400">
                      No page views recorded
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── LISTINGS TAB ─── */}
          {activeTab === "listings" && (
            <div className="space-y-5">
              {/* Listing Stats */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {[
                  {
                    label: "Total",
                    value: data.stats?.totalListings || 0,
                    color: "text-navy-900 dark:text-navy-100",
                  },
                  {
                    label: "Active",
                    value: data.stats?.activeListings || 0,
                    color: "text-emerald-600",
                  },
                  {
                    label: "Pending",
                    value: data.stats?.pendingListings || 0,
                    color: "text-amber-600",
                  },
                  {
                    label: "Rejected",
                    value: data.stats?.rejectedListings || 0,
                    color: "text-rose-600",
                  },
                  {
                    label: "Sold",
                    value: data.stats?.soldListings || 0,
                    color: "text-sky-600",
                  },
                  {
                    label: "Expired",
                    value: data.stats?.expiredListings || 0,
                    color: "text-navy-400",
                  },
                ].map((s) => (
                  <div key={s.label} className="card p-3 text-center">
                    <p className={cn("font-display text-h3", s.color)}>
                      {s.value}
                    </p>
                    <p className="text-micro text-navy-500">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Listings Table */}
              <div className="card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                        <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Title
                        </th>
                        <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Category
                        </th>
                        <th className="text-right px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Price
                        </th>
                        <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Status
                        </th>
                        <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Views
                        </th>
                        <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Created
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-50 dark:divide-navy-800">
                      {data.listings?.map((l: any) => (
                        <tr
                          key={l.id}
                          className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20 transition-colors cursor-pointer"
                          onClick={() =>
                            router.push(`/admin/listings?search=${encodeURIComponent(l.title)}`)
                          }
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {(l.thumbnail || l.images?.[0]) && (
                                <img
                                  src={l.thumbnail || l.images[0]}
                                  alt=""
                                  className="w-8 h-8 rounded object-cover shrink-0"
                                />
                              )}
                              <span className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate max-w-[200px]">
                                {l.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-caption text-navy-500">
                            {l.category}
                          </td>
                          <td className="px-3 py-3 text-right text-body-sm font-semibold text-navy-700 dark:text-navy-200">
                            {formatIndianPrice(l.price)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <Badge
                              variant={
                                STATUS_BADGE[l.status]?.variant || "default"
                              }
                              size="sm"
                            >
                              {l.status}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 text-center text-caption text-navy-400">
                            {l.views || 0}
                          </td>
                          <td className="px-3 py-3 text-caption text-navy-400">
                            {formatDate(l.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {(!data.listings || data.listings.length === 0) && (
                    <EmptyState
                      icon={<Package className="w-9 h-9 text-navy-400" />}
                      title="No listings"
                      description="This user has not created any listings."
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── MESSAGES TAB ─── */}
          {activeTab === "messages" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="card p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {data.conversations?.length || 0}
                  </p>
                  <p className="text-micro text-navy-500">Conversations</p>
                </div>
                <div className="card p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {data.conversations?.reduce(
                      (sum: number, c: any) => sum + (c.messageCount || 0),
                      0
                    ) || 0}
                  </p>
                  <p className="text-micro text-navy-500">Total Messages</p>
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="divide-y divide-navy-100 dark:divide-navy-800">
                  {data.conversations?.map((c: any) => (
                    <div
                      key={c.id}
                      className="px-4 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/20"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100">
                            {c.otherParty}
                          </p>
                          <p className="text-micro text-accent-500 truncate">
                            Re: {c.listingTitle}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-micro text-navy-400">
                            {relativeTime(c.lastMessageAt)}
                          </p>
                          <p className="text-micro text-navy-400">
                            {c.messageCount} msgs
                          </p>
                        </div>
                      </div>
                      <p className="text-caption text-navy-400 mt-1 truncate">
                        {c.lastMessage}
                      </p>
                    </div>
                  ))}
                  {(!data.conversations ||
                    data.conversations.length === 0) && (
                    <EmptyState
                      icon={
                        <MessageSquare className="w-9 h-9 text-navy-400" />
                      }
                      title="No conversations"
                      description="This user has no messages yet."
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── SESSIONS TAB ─── */}
          {activeTab === "sessions" && (
            <div className="space-y-5">
              <div className="card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                        <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Date
                        </th>
                        <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Duration
                        </th>
                        <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Pages
                        </th>
                        <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Entry
                        </th>
                        <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Exit
                        </th>
                        <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          Device
                        </th>
                        <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                          City
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-50 dark:divide-navy-800">
                      {data.sessions?.map((s: any) => (
                        <tr
                          key={s.sessionId || s.id}
                          className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20"
                        >
                          <td className="px-4 py-2.5 text-caption text-navy-700 dark:text-navy-300">
                            {formatDate(s.startedAt)}
                            {s.isActive && (
                              <Badge
                                variant="success"
                                size="sm"
                                className="ml-1"
                              >
                                Live
                              </Badge>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-center text-caption text-navy-500">
                            {formatDuration(s.durationSeconds || 0)}
                          </td>
                          <td className="px-3 py-2.5 text-center text-caption text-navy-500">
                            {s.pageCount || 0}
                          </td>
                          <td className="px-3 py-2.5 text-caption text-navy-400 truncate max-w-[150px]">
                            {s.entryPage || "--"}
                          </td>
                          <td className="px-3 py-2.5 text-caption text-navy-400 truncate max-w-[150px]">
                            {s.exitPage || "--"}
                          </td>
                          <td className="px-3 py-2.5 text-caption text-navy-400">
                            {s.deviceType || "--"}{" "}
                            {s.browserName ? `/ ${s.browserName}` : ""}
                          </td>
                          <td className="px-3 py-2.5 text-caption text-navy-400">
                            {s.city || "--"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {(!data.sessions || data.sessions.length === 0) && (
                    <EmptyState
                      icon={<Monitor className="w-9 h-9 text-navy-400" />}
                      title="No sessions"
                      description="No session data recorded."
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── TIMELINE TAB ─── */}
          {activeTab === "timeline" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-2">
                {[
                  "all",
                  "navigation",
                  "engagement",
                  "conversion",
                  "search",
                  "listing",
                  "auth",
                  "chat",
                ].map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setTimelineFilter(f);
                      setTimelineCount(50);
                    }}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-caption font-medium transition-colors",
                      timelineFilter === f
                        ? "bg-accent-500 text-white"
                        : "bg-white dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-slate-100 dark:hover:bg-navy-700"
                    )}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>

              {/* Event List */}
              <div className="card overflow-hidden">
                <div className="divide-y divide-navy-100 dark:divide-navy-800">
                  {data.timelineEvents
                    ?.filter(
                      (e: any) =>
                        timelineFilter === "all" ||
                        e.eventCategory === timelineFilter
                    )
                    .slice(0, timelineCount)
                    .map((e: any, i: number) => (
                      <div
                        key={e.id || i}
                        className="px-4 py-2.5 flex items-start gap-3"
                      >
                        <div className="mt-0.5">
                          <span
                            className={cn(
                              "inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold",
                              EVENT_TYPE_COLORS[e.eventCategory] ||
                                "bg-slate-100 text-slate-600"
                            )}
                          >
                            {e.eventType}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-body-sm text-navy-700 dark:text-navy-300">
                            {e.pageTitle || e.pageUrl || e.eventType}
                          </p>
                          {e.properties &&
                            Object.keys(e.properties).length > 0 && (
                              <p className="text-micro text-navy-400 truncate">
                                {JSON.stringify(e.properties).slice(0, 120)}
                              </p>
                            )}
                        </div>
                        <span className="text-micro text-navy-400 shrink-0">
                          {relativeTime(e.timestamp)}
                        </span>
                      </div>
                    ))}
                  {(!data.timelineEvents ||
                    data.timelineEvents.filter(
                      (e: any) =>
                        timelineFilter === "all" ||
                        e.eventCategory === timelineFilter
                    ).length === 0) && (
                    <div className="px-4 py-8 text-center text-body-sm text-navy-400">
                      No events found
                    </div>
                  )}
                </div>
              </div>

              {/* Load More */}
              {data.timelineEvents?.filter(
                (e: any) =>
                  timelineFilter === "all" ||
                  e.eventCategory === timelineFilter
              ).length > timelineCount && (
                <div className="text-center">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setTimelineCount((c) => c + 50)
                    }
                  >
                    Load More
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ─── NOTES TAB ─── */}
          {activeTab === "notes" && (
            <div className="space-y-5">
              {/* Add Note */}
              <div className="card p-4">
                <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-3">
                  Add Admin Note
                </h4>
                <div className="flex gap-2">
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Write a note about this user..."
                    rows={3}
                    className="flex-1 px-3 py-2 rounded-xl text-body-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40 resize-none"
                  />
                </div>
                <div className="mt-2 flex justify-end">
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Plus />}
                    onClick={handleAddNote}
                    loading={actionLoading === "addNote"}
                    disabled={!noteText.trim()}
                  >
                    Add Note
                  </Button>
                </div>
              </div>

              {/* Notes List */}
              <div className="card overflow-hidden">
                <div className="divide-y divide-navy-100 dark:divide-navy-800">
                  {data.adminNotes?.map((n: any) => (
                    <div
                      key={n.id}
                      className="px-4 py-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-body-sm text-navy-700 dark:text-navy-300">
                          {n.details}
                        </p>
                        <p className="text-micro text-navy-400 mt-1">
                          By {n.performedBy} &middot;{" "}
                          {relativeTime(n.createdAt)}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteNote(n.id)}
                        className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 text-navy-400 hover:text-rose-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {(!data.adminNotes || data.adminNotes.length === 0) && (
                    <div className="px-4 py-8 text-center text-body-sm text-navy-400">
                      No admin notes yet
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ══════════ ADMIN ACTIONS PANEL ══════════ */}
      <div className="card p-5">
        <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-4">
          Admin Actions
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {!u.isBlocked ? (
            <>
              <Button
                size="sm"
                variant="outline"
                icon={<ShieldAlert />}
                onClick={handleSuspend}
                loading={actionLoading === "suspend"}
              >
                Suspend
              </Button>
              <Button
                size="sm"
                variant="danger"
                icon={<Ban />}
                onClick={handleBan}
                loading={actionLoading === "ban"}
              >
                Ban Permanently
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="primary"
              icon={<ShieldOff />}
              onClick={handleUnban}
              loading={actionLoading === "unban"}
            >
              Unban / Unsuspend
            </Button>
          )}
          {!u.isVerified && (
            <Button
              size="sm"
              variant="primary"
              icon={<BadgeCheck />}
              onClick={handleVerify}
              loading={actionLoading === "verify"}
            >
              Verify User
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            icon={<KeyRound />}
            onClick={handleForcePasswordReset}
            loading={actionLoading === "forcePasswordReset"}
          >
            Force Password Reset
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<LogOut />}
            onClick={handleForceLogout}
            loading={actionLoading === "forceLogout"}
          >
            Force Logout All
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<Download />}
            onClick={handleExportData}
            loading={actionLoading === "exportData"}
          >
            Export Data (JSON)
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<Tag />}
            onClick={handleTag}
            loading={actionLoading === "tag"}
          >
            Tag User
          </Button>
          <Button
            size="sm"
            variant="danger"
            icon={<Trash2 />}
            onClick={handleDeleteUser}
            loading={actionLoading === "deleteUser"}
          >
            Delete User & Data
          </Button>
        </div>
      </div>

      {/* Admin Action Modal — replaces all confirm()/prompt() calls */}
      <Modal isOpen={adminModal.open} onClose={closeAdminModal} title={adminModal.title} size="sm">
        <div className="space-y-4">
          <p className="text-body-sm text-slate-600 dark:text-slate-400">{adminModal.description}</p>
          {adminModal.inputs?.map((input) => (
            <div key={input.key}>
              <label className="block text-caption font-medium text-navy-700 dark:text-navy-200 mb-1">{input.label}</label>
              <input
                type="text"
                value={adminInputValues[input.key] || ""}
                onChange={(e) => setAdminInputValues((prev) => ({ ...prev, [input.key]: e.target.value }))}
                placeholder={input.placeholder}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent-500/30"
              />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" size="md" fullWidth onClick={closeAdminModal}>Cancel</Button>
            <Button
              variant={adminModal.variant === "danger" ? "danger" : adminModal.variant === "warning" ? "warm" : "primary"}
              size="md"
              fullWidth
              onClick={() => adminModal.onConfirm(adminInputValues)}
            >
              {adminModal.confirmLabel}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flag,
  AlertTriangle,
  Phone,
  ShieldAlert,
  Ban,
  MessageSquare,
  Download,
  RefreshCw,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface FlaggedMessage {
  conversationId: string;
  listingTitle: string;
  senderId: string;
  senderName: string;
  messageText: string;
  flagReasons: string[];
  timestamp: string;
  dismissed: boolean;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function relativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function exportCSV(data: any[], filename: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const FLAG_ICONS: Record<string, typeof Flag> = {
  phone_number: Phone,
  spam: AlertTriangle,
  abuse: ShieldAlert,
  admin_flagged: Flag,
};

const FLAG_COLORS: Record<string, string> = {
  phone_number: "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
  spam: "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400",
  abuse: "bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
  admin_flagged: "bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400",
};

const FLAG_LABELS: Record<string, string> = {
  phone_number: "Phone Number",
  spam: "Spam",
  abuse: "Abuse/Profanity",
  admin_flagged: "Admin Flagged",
};

// ─── Component ──────────────────────────────────────────────────────────────

export default function FlaggedMessagesPage() {
  const [messages, setMessages] = useState<FlaggedMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [reasonFilter, setReasonFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchFlagged = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (reasonFilter) params.set("reason", reasonFilter);

      const res = await fetch(`${BASE}/api/admin/messaging/flagged?${params}`);
      if (res.ok) {
        const json = await res.json();
        setMessages(json.data.flaggedMessages);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
      }
    } catch {
      toast.error("Failed to load flagged messages");
    } finally {
      setLoading(false);
    }
  }, [page, reasonFilter]);

  useEffect(() => {
    fetchFlagged();
  }, [fetchFlagged]);

  const handleAction = async (conversationId: string, action: string, userId?: string) => {
    setActionLoading(`${conversationId}-${action}`);
    try {
      await fetch(`${BASE}/api/admin/messaging/flagged`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, action, userId }),
      });
      await fetchFlagged();
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  // Reason stats
  const reasonCounts: Record<string, number> = {};
  for (const msg of messages) {
    for (const r of msg.flagReasons) {
      reasonCounts[r] = (reasonCounts[r] || 0) + 1;
    }
  }

  const csvData = messages.map((m) => ({
    senderName: m.senderName,
    messageText: m.messageText,
    flagReasons: m.flagReasons.join(", "),
    listingTitle: m.listingTitle,
    timestamp: m.timestamp,
  }));

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Flagged Messages</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Messages flagged for phone numbers, spam, or abuse
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchFlagged}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => exportCSV(csvData, "flagged-messages")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          { key: "phone_number", label: "Phone Numbers", icon: Phone, color: "amber" },
          { key: "spam", label: "Spam", icon: AlertTriangle, color: "orange" },
          { key: "abuse", label: "Abuse/Profanity", icon: ShieldAlert, color: "rose" },
          { key: "admin_flagged", label: "Admin Flagged", icon: Flag, color: "violet" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div key={stat.key} variants={staggerItem} className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={14} className="text-navy-400" />
                <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  {stat.label}
                </span>
              </div>
              {loading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {reasonCounts[stat.key] || 0}
                </p>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      {/* Filter by reason */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setReasonFilter(""); setPage(1); }}
          className={cn(
            "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
            !reasonFilter
              ? "bg-accent-500 text-white"
              : "bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700"
          )}
        >
          All ({total})
        </button>
        {["phone_number", "spam", "abuse", "admin_flagged"].map((reason) => (
          <button
            key={reason}
            onClick={() => { setReasonFilter(reason); setPage(1); }}
            className={cn(
              "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
              reasonFilter === reason
                ? "bg-accent-500 text-white"
                : "bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700"
            )}
          >
            {FLAG_LABELS[reason]}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Conversation</th>
                    <th className="text-left px-5 py-3">Sender</th>
                    <th className="text-left px-5 py-3">Message Preview</th>
                    <th className="text-left px-5 py-3">Flag Reason</th>
                    <th className="text-left px-5 py-3">Timestamp</th>
                    <th className="text-left px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {messages.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-body-sm text-navy-400">
                        <div className="flex flex-col items-center gap-2">
                          <CheckCircle size={24} className="text-emerald-400" />
                          No flagged messages found
                        </div>
                      </td>
                    </tr>
                  ) : (
                    messages.map((msg, idx) => (
                      <tr
                        key={`${msg.conversationId}-${idx}`}
                        className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <MessageSquare size={12} className="text-navy-400 shrink-0" />
                            <span className="text-body-sm text-navy-600 dark:text-navy-400 truncate max-w-[140px]">
                              {msg.listingTitle}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                            {msg.senderName}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span className="text-body-sm text-navy-500 dark:text-navy-400 truncate max-w-[200px] block">
                            {msg.messageText}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1">
                            {msg.flagReasons.map((reason) => {
                              const Icon = FLAG_ICONS[reason] || Flag;
                              return (
                                <span
                                  key={reason}
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold",
                                    FLAG_COLORS[reason] || "bg-navy-100 text-navy-500"
                                  )}
                                >
                                  <Icon size={10} />
                                  {FLAG_LABELS[reason] || reason}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <Clock size={12} className="text-navy-400" />
                            <span className="text-caption text-navy-400 tabular-nums">
                              {relativeTime(msg.timestamp)}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleAction(msg.conversationId, "dismiss")}
                              disabled={actionLoading === `${msg.conversationId}-dismiss`}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors disabled:opacity-40"
                              title="Dismiss flag"
                            >
                              Dismiss
                            </button>
                            <button
                              onClick={() => handleAction(msg.conversationId, "warn", msg.senderId)}
                              disabled={actionLoading === `${msg.conversationId}-warn`}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-800/40 transition-colors disabled:opacity-40"
                              title="Warn user"
                            >
                              Warn
                            </button>
                            <button
                              onClick={() => handleAction(msg.conversationId, "suspend", msg.senderId)}
                              disabled={actionLoading === `${msg.conversationId}-suspend`}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 hover:bg-rose-200 dark:hover:bg-rose-800/40 transition-colors disabled:opacity-40"
                              title="Suspend user"
                            >
                              Suspend
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-navy-100 dark:border-navy-800">
                <span className="text-caption text-navy-400">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 rounded-lg text-body-sm font-medium bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 disabled:opacity-40 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 rounded-lg text-body-sm font-medium bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 disabled:opacity-40 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Search,
  Filter,
  Download,
  ChevronDown,
  ChevronUp,
  Flag,
  Clock,
  User,
  Package,
  RefreshCw,
  X,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
} from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Message {
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface ConversationItem {
  _id: string;
  buyerName: string;
  sellerName: string;
  listingTitle: string;
  listingId: string;
  messageCount: number;
  lastMessage: string;
  lastMessageAt: string;
  flagged: boolean;
  flagReason: string | null;
  messages: Message[];
  createdAt: string;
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

// ─── Component ──────────────────────────────────────────────────────────────

export default function MessagingPage() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [flaggingId, setFlaggingId] = useState<string | null>(null);

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (search) params.set("search", search);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`${BASE}/api/admin/messaging?${params}`);
      if (res.ok) {
        const json = await res.json();
        setConversations(json.data.conversations);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
      }
    } catch {
      toast.error("Failed to load conversations");
    } finally {
      setLoading(false);
    }
  }, [page, search, dateFrom, dateTo]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const handleFlag = async (id: string, flagged: boolean) => {
    setFlaggingId(id);
    try {
      await fetch(`${BASE}/api/admin/messaging`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: id,
          action: flagged ? "unflag" : "flag",
          reason: "Admin flagged for review",
        }),
      });
      await fetchConversations();
    } catch {
      toast.error("Failed to update flag");
    } finally {
      setFlaggingId(null);
    }
  };

  const csvData = conversations.map((c) => ({
    buyerName: c.buyerName,
    sellerName: c.sellerName,
    listingTitle: c.listingTitle,
    messageCount: c.messageCount,
    lastMessage: c.lastMessage,
    lastActivity: c.lastMessageAt,
    flagged: c.flagged,
  }));

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">All Conversations</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Monitor and manage messaging between buyers and sellers
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchConversations}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => exportCSV(csvData, "conversations")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by user name or listing..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-navy-50 dark:bg-navy-800/60 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500/20 transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-body-sm font-medium transition-colors",
              showFilters
                ? "bg-accent-50 dark:bg-accent-900/20 text-accent-600 dark:text-accent-400 border border-accent-200 dark:border-accent-800"
                : "bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 border border-navy-200 dark:border-navy-700"
            )}
          >
            <Filter size={14} />
            Filters
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-navy-100 dark:border-navy-800">
                <div>
                  <label className="text-caption text-navy-500 font-medium mb-1 block">Date From</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                    className="w-full h-9 px-3 rounded-lg bg-navy-50 dark:bg-navy-800/60 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-900 dark:text-navy-100 focus:outline-none focus:border-accent-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-caption text-navy-500 font-medium mb-1 block">Date To</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                    className="w-full h-9 px-3 rounded-lg bg-navy-50 dark:bg-navy-800/60 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-900 dark:text-navy-100 focus:outline-none focus:border-accent-500 transition-colors"
                  />
                </div>
              </div>
              {(dateFrom || dateTo) && (
                <button
                  onClick={() => { setDateFrom(""); setDateTo(""); setPage(1); }}
                  className="mt-2 text-caption text-accent-500 hover:text-accent-600 transition-colors"
                >
                  Clear filters
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-2 text-body-sm text-navy-500 dark:text-navy-400">
        <MessageSquare size={14} />
        <span>{total.toLocaleString("en-IN")} conversations found</span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Buyer</th>
                    <th className="text-left px-5 py-3">Seller</th>
                    <th className="text-left px-5 py-3">Listing</th>
                    <th className="text-left px-5 py-3">Messages</th>
                    <th className="text-left px-5 py-3">Last Message</th>
                    <th className="text-left px-5 py-3">Last Activity</th>
                    <th className="text-left px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {conversations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-body-sm text-navy-400">
                        No conversations found
                      </td>
                    </tr>
                  ) : (
                    conversations.map((conv) => (
                      <ConversationRow
                        key={conv._id}
                        conv={conv}
                        expanded={expandedId === conv._id}
                        onToggle={() => setExpandedId(expandedId === conv._id ? null : conv._id)}
                        onFlag={() => handleFlag(conv._id, conv.flagged)}
                        flagging={flaggingId === conv._id}
                      />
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

// ─── Conversation Row ───────────────────────────────────────────────────────

function ConversationRow({
  conv,
  expanded,
  onToggle,
  onFlag,
  flagging,
}: {
  conv: ConversationItem;
  expanded: boolean;
  onToggle: () => void;
  onFlag: () => void;
  flagging: boolean;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={cn(
          "cursor-pointer hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors",
          conv.flagged && "bg-rose-50/50 dark:bg-rose-900/10",
          expanded && "bg-accent-50/30 dark:bg-accent-900/10"
        )}
      >
        <td className="px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center">
              <User size={12} className="text-sky-600 dark:text-sky-400" />
            </div>
            <span className="text-body-sm text-navy-700 dark:text-navy-300 font-medium truncate max-w-[120px]">
              {conv.buyerName}
            </span>
          </div>
        </td>
        <td className="px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <User size={12} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-body-sm text-navy-700 dark:text-navy-300 font-medium truncate max-w-[120px]">
              {conv.sellerName}
            </span>
          </div>
        </td>
        <td className="px-5 py-3">
          <div className="flex items-center gap-1.5">
            <Package size={12} className="text-navy-400 shrink-0" />
            <span className="text-body-sm text-navy-600 dark:text-navy-400 truncate max-w-[160px]">
              {conv.listingTitle}
            </span>
          </div>
        </td>
        <td className="px-5 py-3">
          <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-full bg-navy-100 dark:bg-navy-800 text-body-sm font-semibold text-navy-700 dark:text-navy-300 tabular-nums">
            {conv.messageCount}
          </span>
        </td>
        <td className="px-5 py-3">
          <span className="text-body-sm text-navy-500 dark:text-navy-400 truncate max-w-[200px] block">
            {conv.lastMessage || "No messages"}
          </span>
        </td>
        <td className="px-5 py-3">
          <div className="flex items-center gap-1.5">
            <Clock size={12} className="text-navy-400" />
            <span className="text-caption text-navy-400 tabular-nums">
              {conv.lastMessageAt ? relativeTime(conv.lastMessageAt) : "N/A"}
            </span>
          </div>
        </td>
        <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-2">
            <button
              onClick={onFlag}
              disabled={flagging}
              className={cn(
                "p-1.5 rounded-lg transition-colors",
                conv.flagged
                  ? "bg-rose-100 dark:bg-rose-900/30 text-rose-500 hover:bg-rose-200 dark:hover:bg-rose-800/40"
                  : "bg-navy-100 dark:bg-navy-800 text-navy-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
              )}
              title={conv.flagged ? "Unflag" : "Flag"}
            >
              <Flag size={14} />
            </button>
            <button onClick={onToggle} className="p-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-400 hover:text-navy-600 dark:hover:text-navy-200 transition-colors">
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </td>
      </tr>

      {/* Expanded message thread */}
      <AnimatePresence>
        {expanded && (
          <tr>
            <td colSpan={7} className="p-0">
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="px-8 py-4 bg-navy-50/50 dark:bg-navy-800/20 border-t border-navy-100 dark:border-navy-800">
                  <h4 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-3">
                    Message Thread ({conv.messages.length} messages)
                  </h4>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {conv.messages.map((msg, i) => {
                      const isBuyer = msg.senderName === conv.buyerName;
                      return (
                        <div
                          key={i}
                          className={cn(
                            "flex gap-3",
                            isBuyer ? "justify-start" : "justify-end"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[70%] rounded-2xl px-4 py-2.5",
                              isBuyer
                                ? "bg-white dark:bg-navy-800 border border-navy-100 dark:border-navy-700"
                                : "bg-accent-500/10 dark:bg-accent-900/30 border border-accent-200 dark:border-accent-800"
                            )}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[11px] font-semibold text-navy-600 dark:text-navy-300">
                                {msg.senderName}
                              </span>
                              <span className="text-[10px] text-navy-400">
                                {new Date(msg.createdAt).toLocaleString("en-IN")}
                              </span>
                            </div>
                            <p className="text-body-sm text-navy-700 dark:text-navy-300">
                              {msg.text}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    {conv.messages.length === 0 && (
                      <p className="text-body-sm text-navy-400 text-center py-4">
                        No messages in this conversation
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </>
  );
}

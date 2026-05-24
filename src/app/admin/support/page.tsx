"use client";

import { useState, useEffect, useMemo } from "react";
import {
  MessageSquare,
  Send,
  ChevronDown,
  ChevronUp,
  User as UserIcon,
  Calendar,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { cn, formatDate } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { getSupportTickets, replySupportTicket, addActivityLog } from "@/lib/api-client";
import type { SupportTicket } from "@/types";

const TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "replied", label: "Replied" },
  { key: "closed", label: "Closed" },
] as const;

const STATUS_BADGE: Record<string, { variant: "warning" | "success" | "default" | "info"; label: string }> = {
  open: { variant: "warning", label: "Open" },
  replied: { variant: "info", label: "Replied" },
  closed: { variant: "success", label: "Closed" },
};

export default function SupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [sending, setSending] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    getSupportTickets()
      .then(setTickets)
      .catch((err) => console.error("[GharSetu] Operation failed:", err?.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (activeTab === "all") return tickets;
    return tickets.filter((t) => t.status === activeTab);
  }, [tickets, activeTab]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: tickets.length };
    tickets.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1;
    });
    return counts;
  }, [tickets]);

  const handleReply = async (ticketId: string) => {
    const text = replyText[ticketId]?.trim();
    if (!text) return;
    setSending(ticketId);
    await replySupportTicket(ticketId, text);
    await addActivityLog({
      action: "update",
      entity: "support",
      entityName: tickets.find((t) => t.id === ticketId)?.subject || "",
      details: "Replied to support ticket",
      performedBy: user?.name || "Admin",
    });
    const updated = await getSupportTickets();
    setTickets(updated);
    setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    setSending(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-56 bg-navy-200 dark:bg-navy-700 rounded animate-pulse" />
          <div className="h-4 w-72 bg-navy-100 dark:bg-navy-800 rounded animate-pulse mt-2" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 w-20 bg-navy-100 dark:bg-navy-800 rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-h2 text-navy-900 dark:text-navy-100">Support Queries</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">Manage user support tickets</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto relative">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "relative px-4 py-2.5 text-body-sm font-medium whitespace-nowrap transition-colors rounded-lg",
              activeTab === tab.key
                ? "text-accent-600 dark:text-accent-400"
                : "text-navy-500 hover:text-navy-700 dark:text-navy-400 dark:hover:text-navy-200"
            )}
          >
            {activeTab === tab.key && (
              <motion.div
                layoutId="support-tab-indicator"
                className="absolute inset-0 bg-accent-500/10 dark:bg-accent-500/20 rounded-lg"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10">
              {tab.label}
              <span className="ml-1.5 text-caption text-navy-400 dark:text-navy-500">
                ({tabCounts[tab.key] || 0})
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Ticket List */}
      <motion.div
        className="space-y-3"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        {filtered.map((ticket) => {
          const badge = STATUS_BADGE[ticket.status] || STATUS_BADGE.open;
          const isExpanded = expandedId === ticket.id;

          return (
            <motion.div
              key={ticket.id}
              variants={staggerItem}
              className="card overflow-hidden"
            >
              {/* Header row */}
              <button
                onClick={() => toggleExpand(ticket.id)}
                className="w-full text-left px-5 py-4 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-accent-500/10 dark:bg-accent-500/20 flex items-center justify-center shrink-0">
                  <MessageSquare size={18} className="text-accent-600 dark:text-accent-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 truncate">
                      {ticket.subject}
                    </p>
                    <Badge variant={badge.variant} size="sm">{badge.label}</Badge>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-caption text-navy-500 dark:text-navy-400">
                    <span className="flex items-center gap-1"><UserIcon size={11} /> {ticket.userName}</span>
                    <span className="flex items-center gap-1"><Calendar size={11} /> {formatDate(ticket.createdAt)}</span>
                  </div>
                  <p className="text-caption text-navy-400 dark:text-navy-500 mt-1 truncate">
                    {ticket.message}
                  </p>
                </div>
                <motion.div
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="shrink-0 text-navy-400 dark:text-navy-500"
                >
                  <ChevronDown size={18} />
                </motion.div>
              </button>

              {/* Expanded content */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 border-t border-navy-50 dark:border-navy-800">
                      {/* Full message */}
                      <div className="mt-4 p-4 bg-navy-50 dark:bg-navy-800/50 rounded-xl">
                        <p className="text-caption font-medium text-navy-500 dark:text-navy-400 mb-1">User Message</p>
                        <p className="text-body-sm text-navy-700 dark:text-navy-200">{ticket.message}</p>
                      </div>

                      {/* Admin reply if exists */}
                      {ticket.adminReply && (
                        <div className="mt-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800/30">
                          <p className="text-caption font-medium text-emerald-600 dark:text-emerald-400 mb-1">
                            Admin Reply {ticket.repliedAt && <span className="font-normal">-- {formatDate(ticket.repliedAt)}</span>}
                          </p>
                          <p className="text-body-sm text-emerald-800 dark:text-emerald-200">{ticket.adminReply}</p>
                        </div>
                      )}

                      {/* Reply input */}
                      {ticket.status !== "closed" && (
                        <div className="mt-4 space-y-3">
                          <textarea
                            className="block w-full rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-900 px-3.5 py-2.5 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 dark:placeholder:text-navy-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 dark:focus:border-accent-400 transition-all resize-none shadow-subtle"
                            rows={3}
                            placeholder="Type your reply..."
                            value={replyText[ticket.id] || ""}
                            onChange={(e) =>
                              setReplyText((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                            }
                          />
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              icon={<Send />}
                              loading={sending === ticket.id}
                              disabled={!replyText[ticket.id]?.trim()}
                              onClick={() => handleReply(ticket.id)}
                            >
                              Send Reply
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      {filtered.length === 0 && (
        <EmptyState
          icon={<MessageSquare size={40} className="text-navy-300 dark:text-navy-600" />}
          title="No support tickets found"
          description={activeTab === "all" ? "Support tickets will appear here." : `No ${activeTab} tickets at the moment.`}
        />
      )}
    </div>
  );
}

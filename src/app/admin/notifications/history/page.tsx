"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  MousePointer,
  Send,
  Users,
  Mail,
  Smartphone,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface NotificationHistory {
  id: string;
  title: string;
  message: string;
  type: string;
  target: string;
  targetValue: string;
  sentAt: string;
  deliveryCount: number;
  readCount: number;
  clickCount: number;
  scheduled: boolean;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function typeIcon(type: string) {
  switch (type) {
    case "push":
      return Smartphone;
    case "email":
      return Mail;
    default:
      return MessageSquare;
  }
}

function typeColor(type: string): string {
  switch (type) {
    case "push":
      return "bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400";
    case "email":
      return "bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400";
    default:
      return "bg-accent-50 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400";
  }
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function NotificationHistoryPage() {
  const [history, setHistory] = useState<NotificationHistory[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [typeFilter, setTypeFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchData = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });
        if (typeFilter) params.set("type", typeFilter);
        if (fromDate) params.set("from", fromDate);
        if (toDate) params.set("to", toDate);

        const res = await fetch(`${BASE}/api/admin/notifications/history?${params}`);
        if (res.ok) {
          const json = await res.json();
          setHistory(json.data.history);
          setPagination(json.data.pagination);
        }
      } catch {
        toast.error("Failed to load notification history");
      } finally {
        setLoading(false);
      }
    },
    [typeFilter, fromDate, toDate]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">
            Notification History
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Track sent notifications and their performance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
              showFilters
                ? "bg-accent-50 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400"
                : "bg-navy-100 dark:bg-navy-800 text-navy-500"
            )}
          >
            <Filter size={14} />
            Filters
          </button>
          <button
            onClick={() => fetchData(pagination.page)}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              >
                <option value="">All Types</option>
                <option value="in-app">In-App</option>
                <option value="push">Push</option>
                <option value="email">Email</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                From
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                To
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={() => fetchData(1)}
              className="px-4 py-2 rounded-lg bg-accent-600 text-white text-body-sm font-medium hover:bg-accent-700 transition-colors"
            >
              Apply
            </button>
            <button
              onClick={() => {
                setTypeFilter("");
                setFromDate("");
                setToDate("");
              }}
              className="px-4 py-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400 text-body-sm font-medium hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
            >
              Clear
            </button>
          </div>
        </motion.div>
      )}

      {/* Summary Stats */}
      {!loading && (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {[
            {
              label: "Total Sent",
              value: pagination.total,
              icon: Send,
              color: "text-accent-500",
            },
            {
              label: "Total Delivered",
              value: history.reduce((a, h) => a + h.deliveryCount, 0),
              icon: Bell,
              color: "text-emerald-500",
            },
            {
              label: "Total Read",
              value: history.reduce((a, h) => a + h.readCount, 0),
              icon: Eye,
              color: "text-sky-500",
            },
            {
              label: "Total Clicks",
              value: history.reduce((a, h) => a + h.clickCount, 0),
              icon: MousePointer,
              color: "text-violet-500",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                variants={staggerItem}
                className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} className={stat.color} />
                  <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    {stat.label}
                  </span>
                </div>
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {stat.value.toLocaleString("en-IN")}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* History Table */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">
            Sent Notifications
          </h2>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3 w-8"></th>
                    <th className="text-left px-5 py-3">Title</th>
                    <th className="text-left px-5 py-3">Type</th>
                    <th className="text-left px-5 py-3">Target</th>
                    <th className="text-left px-5 py-3">Sent At</th>
                    <th className="text-right px-5 py-3">Delivered</th>
                    <th className="text-right px-5 py-3">Read</th>
                    <th className="text-right px-5 py-3">Clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {history.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-10 text-center text-body-sm text-navy-400"
                      >
                        No notifications sent yet
                      </td>
                    </tr>
                  )}
                  {history.map((item) => {
                    const TypeIcon = typeIcon(item.type);
                    return (
                      <>
                        <tr
                          key={item.id}
                          className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors cursor-pointer"
                          onClick={() =>
                            setExpandedRow(
                              expandedRow === item.id ? null : item.id
                            )
                          }
                        >
                          <td className="px-5 py-3">
                            {expandedRow === item.id ? (
                              <ChevronUp size={14} className="text-navy-400" />
                            ) : (
                              <ChevronDown
                                size={14}
                                className="text-navy-400"
                              />
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <Bell size={14} className="text-accent-500 shrink-0" />
                              <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 truncate max-w-[200px]">
                                {item.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                typeColor(item.type)
                              )}
                            >
                              <TypeIcon size={10} />
                              {item.type}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-1.5">
                              <Users size={12} className="text-navy-400" />
                              <span className="text-caption text-navy-500">
                                {item.target === "all"
                                  ? "All Users"
                                  : `${item.target}: ${item.targetValue}`}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-caption text-navy-500 tabular-nums whitespace-nowrap">
                            {new Date(item.sentAt).toLocaleString("en-IN", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {item.scheduled && (
                              <Clock
                                size={10}
                                className="inline ml-1 text-amber-500"
                              />
                            )}
                          </td>
                          <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                            {item.deliveryCount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                            {item.readCount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                            {item.clickCount.toLocaleString("en-IN")}
                          </td>
                        </tr>
                        {/* Expanded Details */}
                        <AnimatePresence>
                          {expandedRow === item.id && (
                            <tr key={`${item.id}-details`}>
                              <td colSpan={8}>
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="px-8 py-4 bg-navy-50 dark:bg-navy-800/50"
                                >
                                  <p className="text-body-sm text-navy-600 dark:text-navy-400 mb-3">
                                    {item.message}
                                  </p>
                                  <div className="grid grid-cols-3 gap-4">
                                    <div className="rounded-lg bg-white dark:bg-navy-900 p-3">
                                      <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                                        Delivery Rate
                                      </span>
                                      <p className="font-display text-xl text-navy-900 dark:text-navy-100 mt-1">
                                        {item.deliveryCount > 0 ? "100%" : "0%"}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-white dark:bg-navy-900 p-3">
                                      <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                                        Open Rate
                                      </span>
                                      <p className="font-display text-xl text-navy-900 dark:text-navy-100 mt-1">
                                        {item.deliveryCount > 0
                                          ? `${Math.round((item.readCount / item.deliveryCount) * 100)}%`
                                          : "0%"}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-white dark:bg-navy-900 p-3">
                                      <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                                        Click Rate
                                      </span>
                                      <p className="font-display text-xl text-navy-900 dark:text-navy-100 mt-1">
                                        {item.deliveryCount > 0
                                          ? `${Math.round((item.clickCount / item.deliveryCount) * 100)}%`
                                          : "0%"}
                                      </p>
                                    </div>
                                  </div>
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </AnimatePresence>
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-5 py-4 border-t border-navy-100 dark:border-navy-800 flex items-center justify-between">
                <span className="text-caption text-navy-400">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fetchData(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="p-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => fetchData(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="p-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors disabled:opacity-40"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

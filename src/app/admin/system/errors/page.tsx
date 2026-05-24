"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Bug,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  Clock,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ErrorLog {
  id: string;
  timestamp: string;
  errorType: "JS" | "API";
  message: string;
  url: string;
  userId: string | null;
  stackTrace: string | null;
  resolved: boolean;
  statusCode: number | null;
}

interface HourlyFrequency {
  hour: string;
  count: number;
}

interface TopError {
  message: string;
  count: number;
  lastOccurred: string;
  errorType: "JS" | "API";
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ─── Bar Chart Component ────────────────────────────────────────────────────

function ErrorFrequencyChart({ data }: { data: HourlyFrequency[] }) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="flex items-end gap-1 h-32">
      {data.map((item, i) => (
        <div
          key={i}
          className="flex-1 flex flex-col items-center gap-1"
          title={`${item.hour}: ${item.count} errors`}
        >
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${Math.max((item.count / maxCount) * 100, 2)}%` }}
            transition={{ duration: 0.5, delay: i * 0.02 }}
            className={cn(
              "w-full rounded-t",
              item.count === 0
                ? "bg-navy-100 dark:bg-navy-800"
                : item.count > maxCount * 0.7
                  ? "bg-rose-500"
                  : item.count > maxCount * 0.3
                    ? "bg-amber-500"
                    : "bg-emerald-500"
            )}
          />
          {i % 3 === 0 && (
            <span className="text-[8px] text-navy-400 tabular-nums">
              {item.hour.split(":")[0]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function ErrorLogPage() {
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [hourlyFrequency, setHourlyFrequency] = useState<HourlyFrequency[]>([]);
  const [topErrors, setTopErrors] = useState<TopError[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [errorType, setErrorType] = useState("");
  const [resolvedFilter, setResolvedFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchData = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "50" });
        if (errorType) params.set("errorType", errorType);
        if (resolvedFilter) params.set("resolved", resolvedFilter);
        if (fromDate) params.set("from", fromDate);
        if (toDate) params.set("to", toDate);

        const res = await fetch(`${BASE}/api/admin/system/errors?${params}`);
        if (res.ok) {
          const json = await res.json();
          setErrors(json.data.errors);
          setPagination(json.data.pagination);
          setHourlyFrequency(json.data.hourlyFrequency);
          setTopErrors(json.data.topErrors);
        }
      } catch {
        toast.error("Failed to load error logs");
      } finally {
        setLoading(false);
      }
    },
    [errorType, resolvedFilter, fromDate, toDate]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const markResolved = async (id: string) => {
    try {
      await fetch(`${BASE}/api/admin/system/errors`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, resolved: true }),
      });
      setErrors((prev) =>
        prev.map((e) => (e.id === id ? { ...e, resolved: true } : e))
      );
    } catch {
      toast.error("Failed to resolve error");
    }
  };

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
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Error Log</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Track and resolve application errors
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                Error Type
              </label>
              <select
                value={errorType}
                onChange={(e) => setErrorType(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              >
                <option value="">All Types</option>
                <option value="js">JavaScript</option>
                <option value="api">API</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={resolvedFilter}
                onChange={(e) => setResolvedFilter(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              >
                <option value="">All</option>
                <option value="false">Unresolved</option>
                <option value="true">Resolved</option>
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
              Apply Filters
            </button>
            <button
              onClick={() => {
                setErrorType("");
                setResolvedFilter("");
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

      {/* Error Frequency Chart + Top Errors */}
      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Frequency Chart */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Clock size={16} className="text-rose-500" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                Error Frequency (24h)
              </h2>
            </div>
            <div className="p-5">
              {hourlyFrequency.length > 0 ? (
                <ErrorFrequencyChart data={hourlyFrequency} />
              ) : (
                <div className="text-center text-body-sm text-navy-400 py-8">
                  No error data for the last 24 hours
                </div>
              )}
            </div>
          </motion.div>

          {/* Top Recurring Errors */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Bug size={16} className="text-amber-500" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                Top Recurring Errors
              </h2>
            </div>
            <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[300px] overflow-y-auto">
              {topErrors.length === 0 && (
                <div className="px-5 py-8 text-center text-body-sm text-navy-400">
                  No recurring errors
                </div>
              )}
              {topErrors.map((err, i) => (
                <div
                  key={i}
                  className="px-5 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-body-sm text-navy-700 dark:text-navy-300 truncate max-w-[70%]">
                      {err.message}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded text-[10px] font-bold",
                          err.errorType === "API"
                            ? "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                            : "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {err.errorType}
                      </span>
                      <span className="text-body-sm font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {err.count}x
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-navy-400">
                    Last:{" "}
                    {new Date(err.lastOccurred).toLocaleString("en-IN", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Error Stats Summary */}
      {!loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Errors",
              value: pagination.total.toLocaleString("en-IN"),
              icon: AlertTriangle,
              color: "text-rose-500",
            },
            {
              label: "Unresolved",
              value: errors.filter((e) => !e.resolved).length.toString(),
              icon: XCircle,
              color: "text-amber-500",
            },
            {
              label: "JS Errors",
              value: errors.filter((e) => e.errorType === "JS").length.toString(),
              icon: Bug,
              color: "text-violet-500",
            },
            {
              label: "API Errors",
              value: errors.filter((e) => e.errorType === "API").length.toString(),
              icon: AlertTriangle,
              color: "text-sky-500",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} className={stat.color} />
                  <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    {stat.label}
                  </span>
                </div>
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Error Table */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">
            Recent Errors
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
                    <th className="text-left px-5 py-3">Timestamp</th>
                    <th className="text-left px-5 py-3">Type</th>
                    <th className="text-left px-5 py-3">Message</th>
                    <th className="text-left px-5 py-3">URL</th>
                    <th className="text-left px-5 py-3">Status</th>
                    <th className="text-left px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {errors.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-body-sm text-navy-400"
                      >
                        No errors found
                      </td>
                    </tr>
                  )}
                  {errors.map((err) => (
                    <>
                      <tr
                        key={err.id}
                        className={cn(
                          "hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors cursor-pointer",
                          err.resolved && "opacity-60"
                        )}
                        onClick={() =>
                          setExpandedRow(
                            expandedRow === err.id ? null : err.id
                          )
                        }
                      >
                        <td className="px-5 py-3">
                          {expandedRow === err.id ? (
                            <ChevronUp size={14} className="text-navy-400" />
                          ) : (
                            <ChevronDown size={14} className="text-navy-400" />
                          )}
                        </td>
                        <td className="px-5 py-3 text-caption text-navy-500 tabular-nums whitespace-nowrap">
                          {new Date(err.timestamp).toLocaleString("en-IN", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded text-[10px] font-bold",
                              err.errorType === "API"
                                ? "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                                : "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                            )}
                          >
                            {err.errorType}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-700 dark:text-navy-300 max-w-[300px] truncate">
                          {err.message}
                        </td>
                        <td className="px-5 py-3 text-caption text-navy-400 font-mono max-w-[200px] truncate">
                          {err.url}
                        </td>
                        <td className="px-5 py-3">
                          {err.resolved ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle size={12} />
                              Resolved
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              <XCircle size={12} />
                              Open
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {!err.resolved && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markResolved(err.id);
                              }}
                              className="px-2 py-1 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                            >
                              Resolve
                            </button>
                          )}
                        </td>
                      </tr>
                      {/* Expanded stack trace */}
                      <AnimatePresence>
                        {expandedRow === err.id && err.stackTrace && (
                          <tr key={`${err.id}-stack`}>
                            <td colSpan={7}>
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="px-5 py-3 bg-navy-50 dark:bg-navy-800/50"
                              >
                                <p className="text-[11px] font-semibold text-navy-500 uppercase tracking-wider mb-2">
                                  Stack Trace
                                </p>
                                <pre className="text-[11px] font-mono text-navy-600 dark:text-navy-400 whitespace-pre-wrap overflow-x-auto max-h-[200px]">
                                  {err.stackTrace}
                                </pre>
                                {err.userId && (
                                  <p className="text-[10px] text-navy-400 mt-2">
                                    User: {err.userId}
                                  </p>
                                )}
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </>
                  ))}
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

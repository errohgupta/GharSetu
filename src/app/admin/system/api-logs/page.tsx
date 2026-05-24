"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ApiLog {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  statusCode: number;
  responseTime: number;
  ip: string;
  userId: string | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function statusColor(code: number): string {
  if (code >= 200 && code < 300) return "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400";
  if (code >= 300 && code < 400) return "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400";
  return "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400";
}

function methodColor(method: string): string {
  const colors: Record<string, string> = {
    GET: "bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400",
    POST: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    PUT: "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
    PATCH: "bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400",
    DELETE: "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
  };
  return colors[method] || "bg-navy-100 dark:bg-navy-800 text-navy-500";
}

function responseTimeColor(ms: number): string {
  if (ms > 500) return "text-rose-600 dark:text-rose-400 font-bold";
  if (ms > 200) return "text-amber-600 dark:text-amber-400 font-semibold";
  return "text-navy-600 dark:text-navy-400";
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function ApiLogsPage() {
  const [logs, setLogs] = useState<ApiLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [method, setMethod] = useState("");
  const [statusRange, setStatusRange] = useState("");
  const [urlPattern, setUrlPattern] = useState("");
  const [minResponseTime, setMinResponseTime] = useState("");

  const fetchData = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "50" });
        if (method) params.set("method", method);
        if (statusRange) params.set("statusRange", statusRange);
        if (urlPattern) params.set("urlPattern", urlPattern);
        if (minResponseTime) params.set("minResponseTime", minResponseTime);

        const res = await fetch(`${BASE}/api/admin/system/api-logs?${params}`);
        if (res.ok) {
          const json = await res.json();
          setLogs(json.data.logs);
          setPagination(json.data.pagination);
        }
      } catch {
        toast.error("Failed to load API logs");
      } finally {
        setLoading(false);
      }
    },
    [method, statusRange, urlPattern, minResponseTime]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApplyFilters = () => {
    fetchData(1);
  };

  const handleClearFilters = () => {
    setMethod("");
    setStatusRange("");
    setUrlPattern("");
    setMinResponseTime("");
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
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">
            API Request Logs
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Monitor API request performance and errors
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

      {/* Filters Panel */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              >
                <option value="">All Methods</option>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                Status Range
              </label>
              <select
                value={statusRange}
                onChange={(e) => setStatusRange(e.target.value)}
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100"
              >
                <option value="">All Statuses</option>
                <option value="2xx">2xx Success</option>
                <option value="3xx">3xx Redirect</option>
                <option value="4xx">4xx Client Error</option>
                <option value="5xx">5xx Server Error</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                URL Pattern
              </label>
              <input
                type="text"
                value={urlPattern}
                onChange={(e) => setUrlPattern(e.target.value)}
                placeholder="/api/..."
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-navy-500 uppercase tracking-wider mb-1.5">
                Min Response Time (ms)
              </label>
              <input
                type="number"
                value={minResponseTime}
                onChange={(e) => setMinResponseTime(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 py-2 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={handleApplyFilters}
              className="px-4 py-2 rounded-lg bg-accent-600 text-white text-body-sm font-medium hover:bg-accent-700 transition-colors"
            >
              Apply Filters
            </button>
            <button
              onClick={handleClearFilters}
              className="px-4 py-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400 text-body-sm font-medium hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
            >
              Clear
            </button>
          </div>
        </motion.div>
      )}

      {/* Summary Stats */}
      {!loading && logs.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Requests",
              value: pagination.total.toLocaleString("en-IN"),
              icon: FileText,
              color: "text-accent-500",
            },
            {
              label: "Avg Response Time",
              value: `${Math.round(logs.reduce((a, l) => a + l.responseTime, 0) / (logs.length || 1))}ms`,
              icon: Clock,
              color: "text-sky-500",
            },
            {
              label: "Error Rate",
              value: `${Math.round((logs.filter((l) => l.statusCode >= 400).length / (logs.length || 1)) * 100)}%`,
              icon: AlertTriangle,
              color: "text-rose-500",
            },
            {
              label: "Slow Requests",
              value: logs.filter((l) => l.responseTime > 500).length.toString(),
              icon: Clock,
              color: "text-amber-500",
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

      {/* Logs Table */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">
            Request Log
          </h2>
          <span className="text-caption text-navy-400">
            {pagination.total.toLocaleString("en-IN")} total
          </span>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Timestamp</th>
                    <th className="text-left px-5 py-3">Method</th>
                    <th className="text-left px-5 py-3">URL</th>
                    <th className="text-left px-5 py-3">Status</th>
                    <th className="text-left px-5 py-3">Time</th>
                    <th className="text-left px-5 py-3">IP</th>
                    <th className="text-left px-5 py-3">User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {logs.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-body-sm text-navy-400"
                      >
                        No API logs found
                      </td>
                    </tr>
                  )}
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className={cn(
                        "hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors",
                        log.responseTime > 500 &&
                          "bg-rose-50/30 dark:bg-rose-900/10"
                      )}
                    >
                      <td className="px-5 py-3 text-caption text-navy-500 tabular-nums whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString("en-IN", {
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
                            "inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                            methodColor(log.method)
                          )}
                        >
                          {log.method}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-body-sm text-navy-700 dark:text-navy-300 font-mono text-[11px] max-w-[300px] truncate">
                        {log.url}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            "inline-flex px-2 py-0.5 rounded text-[10px] font-bold tabular-nums",
                            statusColor(log.statusCode)
                          )}
                        >
                          {log.statusCode}
                        </span>
                      </td>
                      <td
                        className={cn(
                          "px-5 py-3 text-body-sm tabular-nums whitespace-nowrap",
                          responseTimeColor(log.responseTime)
                        )}
                      >
                        {log.responseTime}ms
                        {log.responseTime > 500 && (
                          <AlertTriangle
                            size={12}
                            className="inline ml-1 text-rose-500"
                          />
                        )}
                      </td>
                      <td className="px-5 py-3 text-caption text-navy-400 font-mono">
                        {log.ip}
                      </td>
                      <td className="px-5 py-3 text-caption text-navy-400">
                        {log.userId ? log.userId.slice(0, 8) + "..." : "-"}
                      </td>
                    </tr>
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

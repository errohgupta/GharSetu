"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Zap,
  Clock,
  AlertTriangle,
  Bug,
  Server,
  Globe,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Activity,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
} from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface WebVital {
  name: string;
  value: number;
  unit: string;
  rating: "good" | "needs-improvement" | "poor";
  threshold: { good: number; poor: number };
}

interface ApiEndpoint {
  endpoint: string;
  avgResponseTime: number;
  p95ResponseTime: number;
  requestCount: number;
  errorRate: number;
}

interface ErrorEntry {
  message: string;
  count: number;
  lastOccurrence: string;
  affectedUsers: number;
  type: string;
}

interface PerformanceData {
  webVitals: WebVital[];
  apiEndpoints: ApiEndpoint[];
  topErrors: ErrorEntry[];
  errorRateTimeline: Array<{ date: string; jsErrors: number; apiErrors: number }>;
  slowestPages: Array<{ url: string; avgLoadTime: number; p95LoadTime: number }>;
}

type TimeRange = "7d" | "30d" | "90d";

// ─── Chart ──────────────────────────────────────────────────────────────────

function StackedBarChart({
  data,
  height = 160,
  className,
  labels,
  series,
}: {
  data: any[];
  height?: number;
  className?: string;
  labels?: string[];
  series: Array<{ key: string; color: string; label: string }>;
}) {
  if (!data.length) return null;

  const width = 600;
  const padding = 20;
  const chartH = height - 30;
  const barWidth = Math.max((width - padding * 2) / data.length - 4, 4);

  const maxVal = Math.max(
    ...data.map((d) => series.reduce((sum, s) => sum + (d[s.key] || 0), 0)),
    1
  );

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("w-full", className)} preserveAspectRatio="none">
      {[0, 0.5, 1].map((pct) => (
        <line
          key={pct}
          x1={padding} y1={padding + pct * (chartH - padding * 2)}
          x2={width - padding} y2={padding + pct * (chartH - padding * 2)}
          stroke="currentColor" className="text-navy-100 dark:text-navy-800" strokeWidth={1} strokeDasharray="4 4"
        />
      ))}
      {data.map((d, i) => {
        const x = padding + i * ((width - padding * 2) / data.length) + 2;
        let yOffset = 0;
        return (
          <g key={i}>
            {series.map((s) => {
              const val = d[s.key] || 0;
              const barH = (val / maxVal) * (chartH - padding * 2);
              const y = chartH - padding - barH - yOffset;
              yOffset += barH;
              return (
                <rect
                  key={s.key}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barH, 0)}
                  rx={2}
                  fill={s.color}
                  className="transition-all duration-500"
                />
              );
            })}
          </g>
        );
      })}
      {labels?.map((label, i) => {
        if (labels.length > 14 && i % Math.ceil(labels.length / 7) !== 0) return null;
        return (
          <text
            key={i}
            x={padding + i * ((width - padding * 2) / labels.length) + barWidth / 2 + 2}
            y={height - 4}
            textAnchor="middle"
            className="fill-navy-400 text-[9px]"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function exportCSV(data: any[], filename: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) => headers.map((h) => JSON.stringify(row[h] ?? "")).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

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

const RATING_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  good: {
    bg: "bg-emerald-50 dark:bg-emerald-900/30",
    text: "text-emerald-600 dark:text-emerald-400",
    label: "Good",
  },
  "needs-improvement": {
    bg: "bg-amber-50 dark:bg-amber-900/30",
    text: "text-amber-600 dark:text-amber-400",
    label: "Needs Work",
  },
  poor: {
    bg: "bg-rose-50 dark:bg-rose-900/30",
    text: "text-rose-600 dark:text-rose-400",
    label: "Poor",
  },
};

// ─── Component ──────────────────────────────────────────────────────────────

export default function PerformancePage() {
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>("7d");

  useEffect(() => {
    setLoading(true);
    fetch(`${BASE}/api/admin/analytics/performance?range=${range}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load performance data");
        setLoading(false);
      });
  }, [range]);

  const errorLabels = useMemo(() => {
    if (!data?.errorRateTimeline) return [];
    return data.errorRateTimeline.map((d) => {
      const date = new Date(d.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
  }, [data]);

  const totalJsErrors = useMemo(
    () => (data?.errorRateTimeline || []).reduce((s, d) => s + d.jsErrors, 0),
    [data]
  );
  const totalApiErrors = useMemo(
    () => (data?.errorRateTimeline || []).reduce((s, d) => s + d.apiErrors, 0),
    [data]
  );

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Performance & Errors</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Core Web Vitals, API performance, and error tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["7d", "30d", "90d"] as TimeRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
                range === r
                  ? "bg-accent-500 text-white"
                  : "bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300"
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Core Web Vitals */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Core Web Vitals</h2>
        </div>
        {loading ? (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" variant="rectangular" />
            ))}
          </div>
        ) : (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {(data?.webVitals || []).map((vital, i) => {
              const style = RATING_STYLES[vital.rating] || RATING_STYLES.good;
              // Gauge percentage
              const range = vital.threshold.poor;
              const pct = Math.min((vital.value / range) * 100, 100);

              return (
                <motion.div
                  key={i}
                  variants={staggerItem}
                  className="rounded-xl border border-navy-100 dark:border-navy-800 p-4 text-center"
                >
                  <p className="text-[11px] font-bold text-navy-500 uppercase tracking-wider mb-2">
                    {vital.name}
                  </p>
                  {/* Simple gauge */}
                  <div className="relative w-20 h-20 mx-auto mb-2">
                    <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                      <circle
                        cx="18" cy="18" r="15.9"
                        fill="none" stroke="currentColor"
                        className="text-navy-100 dark:text-navy-800"
                        strokeWidth="3"
                      />
                      <circle
                        cx="18" cy="18" r="15.9"
                        fill="none"
                        stroke={vital.rating === "good" ? "#10b981" : vital.rating === "needs-improvement" ? "#f59e0b" : "#ef4444"}
                        strokeWidth="3"
                        strokeDasharray={`${pct} ${100 - pct}`}
                        strokeLinecap="round"
                        className="transition-all duration-700"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold text-navy-900 dark:text-navy-100 tabular-nums">
                        {vital.value < 1 ? vital.value.toFixed(2) : Math.round(vital.value)}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-navy-400">{vital.unit}</span>
                  <div className="mt-1">
                    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold", style.bg, style.text)}>
                      {style.label}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Error Rate Over Time + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Error Rate Over Time</h2>
            <div className="flex items-center gap-4">
              {[
                { label: "JS Errors", color: "#f59e0b" },
                { label: "API Errors", color: "#ef4444" },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-[11px] text-navy-500">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[160px] w-full" variant="rectangular" />
            ) : (
              <StackedBarChart
                data={data?.errorRateTimeline || []}
                labels={errorLabels}
                series={[
                  { key: "jsErrors", color: "#f59e0b", label: "JS" },
                  { key: "apiErrors", color: "#ef4444", label: "API" },
                ]}
              />
            )}
          </div>
        </motion.div>

        {/* Error Breakdown */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Error Breakdown</h2>
          </div>
          <div className="p-5 space-y-4">
            {loading ? (
              <>
                <Skeleton className="h-16 w-full" variant="rectangular" />
                <Skeleton className="h-16 w-full" variant="rectangular" />
              </>
            ) : (
              <>
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Bug size={14} className="text-amber-500" />
                    <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">JS Errors</span>
                  </div>
                  <p className="font-display text-2xl text-amber-600 dark:text-amber-400 tabular-nums">
                    {totalJsErrors.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 dark:border-rose-800/50 p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Server size={14} className="text-rose-500" />
                    <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">API Errors</span>
                  </div>
                  <p className="font-display text-2xl text-rose-600 dark:text-rose-400 tabular-nums">
                    {totalApiErrors.toLocaleString("en-IN")}
                  </p>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>

      {/* API Response Times */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">API Response Times</h2>
          <button
            onClick={() => exportCSV(data?.apiEndpoints || [], "api-response-times")}
            className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Endpoint</th>
                  <th className="text-right px-5 py-3">Avg (ms)</th>
                  <th className="text-right px-5 py-3">P95 (ms)</th>
                  <th className="text-right px-5 py-3">Requests</th>
                  <th className="text-right px-5 py-3">Error Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {(data?.apiEndpoints || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-body-sm text-navy-400">
                      No API data
                    </td>
                  </tr>
                )}
                {(data?.apiEndpoints || []).map((ep, i) => (
                  <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                    <td className="px-5 py-3">
                      <span className="text-body-sm font-mono text-navy-700 dark:text-navy-300">{ep.endpoint}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className={cn(
                        "text-body-sm font-semibold tabular-nums",
                        ep.avgResponseTime < 200
                          ? "text-emerald-600 dark:text-emerald-400"
                          : ep.avgResponseTime < 500
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-rose-600 dark:text-rose-400"
                      )}>
                        {Math.round(ep.avgResponseTime)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                      {Math.round(ep.p95ResponseTime)}
                    </td>
                    <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                      {ep.requestCount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold",
                        ep.errorRate < 1
                          ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                          : ep.errorRate < 5
                            ? "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                            : "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                      )}>
                        {ep.errorRate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Top Errors */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Errors</h2>
          <button
            onClick={() => exportCSV(data?.topErrors || [], "top-errors")}
            className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Error</th>
                  <th className="text-left px-5 py-3">Type</th>
                  <th className="text-right px-5 py-3">Count</th>
                  <th className="text-right px-5 py-3">Last Seen</th>
                  <th className="text-right px-5 py-3">Affected Users</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {(data?.topErrors || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-body-sm text-navy-400">
                      No errors recorded
                    </td>
                  </tr>
                )}
                {(data?.topErrors || []).map((err, i) => (
                  <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                    <td className="px-5 py-3 max-w-[300px]">
                      <div className="flex items-start gap-2">
                        <AlertTriangle size={14} className="text-rose-500 shrink-0 mt-0.5" />
                        <span className="text-body-sm text-navy-700 dark:text-navy-300 truncate">{err.message}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold",
                        err.type === "js"
                          ? "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                          : "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                      )}>
                        {err.type === "js" ? "JS" : "API"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                      {err.count.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-3 text-right text-caption text-navy-400 tabular-nums">
                      {relativeTime(err.lastOccurrence)}
                    </td>
                    <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                      {err.affectedUsers}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Slowest Pages */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Slowest Pages</h2>
          <button
            onClick={() => exportCSV(data?.slowestPages || [], "slowest-pages")}
            className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        ) : (
          <div className="p-5 space-y-3">
            {(data?.slowestPages || []).length === 0 && (
              <p className="text-body-sm text-navy-400 text-center py-6">No page timing data</p>
            )}
            {(data?.slowestPages || []).map((page, i) => {
              const maxTime = (data?.slowestPages || [])[0]?.p95LoadTime || 1;
              const pct = Math.max((page.p95LoadTime / maxTime) * 100, 4);
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-body-sm text-navy-700 dark:text-navy-300 truncate max-w-[60%]">{page.url}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[10px] text-navy-400">avg {Math.round(page.avgLoadTime)}ms</span>
                      <span className={cn(
                        "text-body-sm font-semibold tabular-nums",
                        page.p95LoadTime < 2000
                          ? "text-emerald-600 dark:text-emerald-400"
                          : page.p95LoadTime < 4000
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-rose-600 dark:text-rose-400"
                      )}>
                        p95: {Math.round(page.p95LoadTime)}ms
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, delay: i * 0.08 }}
                      className={cn(
                        "h-full rounded-full",
                        page.p95LoadTime < 2000
                          ? "bg-emerald-500"
                          : page.p95LoadTime < 4000
                            ? "bg-amber-500"
                            : "bg-rose-500"
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

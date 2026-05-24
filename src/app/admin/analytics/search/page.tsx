"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Search,
  TrendingUp,
  AlertTriangle,
  Filter,
  MousePointerClick,
  Download,
  ArrowUpRight,
  ArrowDownRight,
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

interface SearchData {
  topQueries: Array<{
    query: string;
    count: number;
    avgResults: number;
    ctr: number;
  }>;
  zeroResults: Array<{
    query: string;
    count: number;
  }>;
  trending: Array<{
    query: string;
    count: number;
    previousCount: number;
    change: number;
  }>;
  conversionRate: number;
  totalSearches: number;
  uniqueSearchers: number;
  avgResultsPerSearch: number;
  filtersUsage: Array<{
    filter: string;
    count: number;
  }>;
  searchVolume: Array<{
    date: string;
    count: number;
  }>;
}

type TimeRange = "7d" | "30d" | "90d";

// ─── Chart ──────────────────────────────────────────────────────────────────

function AreaChart({
  data,
  height = 160,
  color = "#6366f1",
  className,
  labels,
}: {
  data: number[];
  height?: number;
  color?: string;
  className?: string;
  labels?: string[];
}) {
  if (!data.length) return null;

  const width = 600;
  const padding = 20;
  const chartH = height - 28;
  const max = Math.max(...data, 1);
  const stepX = (width - padding * 2) / Math.max(data.length - 1, 1);

  const points = data.map((v, i) => ({
    x: padding + i * stepX,
    y: padding + (1 - v / max) * (chartH - padding * 2),
  }));

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartH} L ${points[0].x.toFixed(1)} ${chartH} Z`;
  const gId = `search-area-${color.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("w-full", className)} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((pct) => (
        <line
          key={pct}
          x1={padding} y1={padding + pct * (chartH - padding * 2)}
          x2={width - padding} y2={padding + pct * (chartH - padding * 2)}
          stroke="currentColor" className="text-navy-100 dark:text-navy-800" strokeWidth={1} strokeDasharray="4 4"
        />
      ))}
      <path d={areaPath} fill={`url(#${gId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {points.length > 0 && (
        <circle cx={points[points.length - 1].x} cy={points[points.length - 1].y} r={4} fill={color} stroke="white" strokeWidth={2} />
      )}
      {labels?.map((label, i) => {
        if (labels.length > 14 && i % Math.ceil(labels.length / 7) !== 0) return null;
        return (
          <text key={i} x={padding + i * stepX} y={height - 4} textAnchor="middle" className="fill-navy-400 text-[9px]">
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

// ─── Component ──────────────────────────────────────────────────────────────

export default function SearchAnalyticsPage() {
  const [data, setData] = useState<SearchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>("7d");

  useEffect(() => {
    setLoading(true);
    fetch(`${BASE}/api/admin/analytics/search?range=${range}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load search data");
        setLoading(false);
      });
  }, [range]);

  const volumeLabels = useMemo(() => {
    if (!data?.searchVolume) return [];
    return data.searchVolume.map((d) => {
      const date = new Date(d.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
  }, [data]);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Search Analytics</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            What users search for and how effectively they find results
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

      {/* Summary Stats */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Searches",
              value: data?.totalSearches || 0,
              format: (v: number) => v.toLocaleString("en-IN"),
              icon: Search,
              color: "text-accent-600 dark:text-accent-400",
              bg: "bg-accent-50 dark:bg-accent-900/30",
            },
            {
              label: "Unique Searchers",
              value: data?.uniqueSearchers || 0,
              format: (v: number) => v.toLocaleString("en-IN"),
              icon: Search,
              color: "text-violet-600 dark:text-violet-400",
              bg: "bg-violet-50 dark:bg-violet-900/30",
            },
            {
              label: "Search-to-Listing CTR",
              value: data?.conversionRate || 0,
              format: (v: number) => `${v.toFixed(1)}%`,
              icon: MousePointerClick,
              color: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-50 dark:bg-emerald-900/30",
            },
            {
              label: "Avg Results/Search",
              value: data?.avgResultsPerSearch || 0,
              format: (v: number) => v.toFixed(1),
              icon: Filter,
              color: "text-amber-600 dark:text-amber-400",
              bg: "bg-amber-50 dark:bg-amber-900/30",
            },
          ].map((stat) => (
            <motion.div key={stat.label} variants={staggerItem} className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">{stat.label}</p>
                  <p className={cn("font-display text-2xl mt-1 tabular-nums", stat.color)}>
                    {stat.format(stat.value)}
                  </p>
                </div>
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", stat.bg)}>
                  <stat.icon size={20} className={stat.color} />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Search Volume Chart */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Search Volume Over Time</h2>
        </div>
        <div className="p-5">
          {loading ? (
            <Skeleton className="h-[160px] w-full" variant="rectangular" />
          ) : (
            <AreaChart
              data={(data?.searchVolume || []).map((d) => d.count)}
              labels={volumeLabels}
              color="#6366f1"
            />
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Search Queries */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Search Queries</h2>
            <button
              onClick={() => exportCSV(data?.topQueries || [], "top-searches")}
              className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
            >
              <Download size={14} />
              CSV
            </button>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Query</th>
                    <th className="text-right px-5 py-3">Count</th>
                    <th className="text-right px-5 py-3">Avg Results</th>
                    <th className="text-right px-5 py-3">CTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.topQueries || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-body-sm text-navy-400">
                        No search data yet
                      </td>
                    </tr>
                  )}
                  {(data?.topQueries || []).map((q, i) => (
                    <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <Search size={12} className="text-navy-400 shrink-0" />
                          <span className="text-body-sm text-navy-700 dark:text-navy-300">{q.query}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {q.count.toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {q.avgResults.toFixed(0)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold",
                          q.ctr > 30
                            ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                            : q.ctr > 15
                              ? "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                              : "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                        )}>
                          {q.ctr.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* Zero-Result Searches */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">Zero-Result Searches</h2>
              <AlertTriangle size={16} className="text-rose-500" />
            </div>
            <button
              onClick={() => exportCSV(data?.zeroResults || [], "zero-result-searches")}
              className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
            >
              <Download size={14} />
              CSV
            </button>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[400px] overflow-y-auto">
              {(data?.zeroResults || []).length === 0 && (
                <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                  No zero-result searches
                </div>
              )}
              {(data?.zeroResults || []).map((q, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3 bg-rose-50/30 dark:bg-rose-900/10 hover:bg-rose-50/60 dark:hover:bg-rose-900/20 transition-colors">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={12} className="text-rose-500 shrink-0" />
                    <span className="text-body-sm text-rose-700 dark:text-rose-300 font-medium">{q.query}</span>
                  </div>
                  <span className="text-body-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    {q.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Trending Searches */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Trending Searches</h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[400px] overflow-y-auto">
              {(data?.trending || []).length === 0 && (
                <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                  No trending data
                </div>
              )}
              {(data?.trending || []).map((q, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                  <div className="flex items-center gap-2">
                    <TrendingUp size={12} className={q.change > 0 ? "text-emerald-500" : "text-rose-500"} />
                    <span className="text-body-sm text-navy-700 dark:text-navy-300">{q.query}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                      {q.count}
                    </span>
                    <span className={cn(
                      "text-[11px] font-semibold flex items-center gap-0.5",
                      q.change > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    )}>
                      {q.change > 0 ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                      {Math.abs(q.change)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Search Filters Usage */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Search Filters Usage</h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="p-5 space-y-3">
              {(data?.filtersUsage || []).length === 0 && (
                <p className="text-body-sm text-navy-400 text-center py-6">No filter data</p>
              )}
              {(() => {
                const maxCount = (data?.filtersUsage || [])[0]?.count || 1;
                return (data?.filtersUsage || []).map((f, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <Filter size={12} className="text-navy-400" />
                        <span className="text-body-sm text-navy-700 dark:text-navy-300 capitalize">{f.filter}</span>
                      </div>
                      <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {f.count.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(f.count / maxCount) * 100}%` }}
                        transition={{ duration: 0.6, delay: i * 0.08 }}
                        className="h-full rounded-full bg-indigo-500"
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

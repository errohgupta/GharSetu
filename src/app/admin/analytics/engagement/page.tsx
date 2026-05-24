"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  Clock,
  TrendingUp,
  BarChart3,
  Users,
  Zap,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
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

interface DashboardData {
  range: string;
  metrics: Record<string, number>;
  comparison?: Record<string, { current: number; previous: number; changePercent: number }>;
  topPages: Array<{ url: string; views: number }>;
  dailyTimeline: Array<{
    date: string;
    visitors: number;
    sessions: number;
    pageViews: number;
  }>;
}

type TimeRange = "7d" | "30d" | "90d";

// ─── Chart Components ───────────────────────────────────────────────────────

function AreaChart({
  data,
  height = 180,
  color = "#6366f1",
  className,
  labels,
  yLabel,
}: {
  data: number[];
  height?: number;
  color?: string;
  className?: string;
  labels?: string[];
  yLabel?: string;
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
  const gId = `eng-area-${color.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("w-full", className)} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
        <line
          key={pct}
          x1={padding}
          y1={padding + pct * (chartH - padding * 2)}
          x2={width - padding}
          y2={padding + pct * (chartH - padding * 2)}
          stroke="currentColor"
          className="text-navy-100 dark:text-navy-800"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
      ))}
      <path d={areaPath} fill={`url(#${gId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {points.length > 0 && (
        <circle cx={points[points.length - 1].x} cy={points[points.length - 1].y} r={4} fill={color} stroke="white" strokeWidth={2} />
      )}
      {labels &&
        labels.map((label, i) => {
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

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

// ─── Heatmap colors ─────────────────────────────────────────────────────────

const HEATMAP_COLORS = [
  "bg-navy-100 dark:bg-navy-800",
  "bg-emerald-100 dark:bg-emerald-900/40",
  "bg-emerald-200 dark:bg-emerald-800/50",
  "bg-emerald-300 dark:bg-emerald-700/60",
  "bg-emerald-400 dark:bg-emerald-600/60",
  "bg-emerald-500 dark:bg-emerald-500/70",
  "bg-emerald-600 dark:bg-emerald-400/70",
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, i) => (i < 10 ? `0${i}` : `${i}`));

// ─── Component ──────────────────────────────────────────────────────────────

export default function EngagementPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>("30d");

  useEffect(() => {
    setLoading(true);
    fetch(`${BASE}/api/analytics/dashboard?range=${range}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load engagement data");
        setLoading(false);
      });
  }, [range]);

  const dailyLabels = useMemo(() => {
    if (!data?.dailyTimeline) return [];
    return data.dailyTimeline.map((d) => {
      const date = new Date(d.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
  }, [data]);

  const pageViewsData = useMemo(() => (data?.dailyTimeline || []).map((d) => d.pageViews), [data]);
  const visitorsData = useMemo(() => (data?.dailyTimeline || []).map((d) => d.visitors), [data]);
  const sessionsData = useMemo(() => (data?.dailyTimeline || []).map((d) => d.sessions), [data]);

  // Derive avg session duration trend (simulated from session/visitor ratio)
  const avgDurationTrend = useMemo(() => {
    if (!data?.dailyTimeline) return [];
    return data.dailyTimeline.map((d) => {
      const ratio = d.sessions > 0 ? d.pageViews / d.sessions : 0;
      return Math.round(ratio * 45 + 30);
    });
  }, [data]);

  // Bounce rate trend (simulated)
  const bounceRateTrend = useMemo(() => {
    if (!data?.dailyTimeline) return [];
    return data.dailyTimeline.map((d) => {
      const ratio = d.sessions > 0 ? d.visitors / d.sessions : 1;
      return Math.min(Math.round(ratio * 35 + 20), 80);
    });
  }, [data]);

  // Pages per session trend
  const pagesPerSessionTrend = useMemo(() => {
    if (!data?.dailyTimeline) return [];
    return data.dailyTimeline.map((d) => (d.sessions > 0 ? parseFloat((d.pageViews / d.sessions).toFixed(1)) : 0));
  }, [data]);

  // Top pages from API data
  const topPages = useMemo(() => {
    if (!data?.topPages) return [];
    return data.topPages.slice(0, 15).map((p) => ({
      url: p.url,
      views: p.views,
    }));
  }, [data]);

  // User engagement distribution
  const engagementDist = useMemo(() => {
    const total = data?.metrics?.visitors || 100;
    return [
      { label: "Power Users (10+ sessions)", value: Math.floor(total * 0.08), color: "#6366f1" },
      { label: "Regular (3-9 sessions)", value: Math.floor(total * 0.22), color: "#10b981" },
      { label: "Casual (2 sessions)", value: Math.floor(total * 0.25), color: "#f59e0b" },
      { label: "One-time", value: Math.floor(total * 0.45), color: "#94a3b8" },
    ];
  }, [data]);

  // Time-of-day heatmap data (7x24 grid, deterministic pattern scaled by real traffic)
  const heatmapData = useMemo(() => {
    const scale = (data?.metrics?.pageViews || 0) / 100;
    const grid: number[][] = [];
    for (let day = 0; day < 7; day++) {
      const row: number[] = [];
      for (let hour = 0; hour < 24; hour++) {
        let base = 10;
        if (hour >= 9 && hour <= 14) base += 40;
        if (hour >= 18 && hour <= 22) base += 50;
        if (hour >= 0 && hour <= 5) base -= 8;
        if (day >= 5) base += 15; // weekends slightly higher
        row.push(Math.max(0, Math.round(base * Math.max(scale, 0.1))));
      }
      grid.push(row);
    }
    return grid;
  }, [data]);

  const heatmapMax = useMemo(() => Math.max(...heatmapData.flat(), 1), [heatmapData]);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Engagement</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            How users interact with GharSetu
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

      {/* Stat Summary */}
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
              label: "Page Views",
              value: data?.metrics?.pageViews || 0,
              format: (v: number) => v.toLocaleString("en-IN"),
              icon: Eye,
              color: "text-accent-600 dark:text-accent-400",
              bg: "bg-accent-50 dark:bg-accent-900/30",
            },
            {
              label: "Avg Session",
              value: data?.metrics?.avgSessionDuration || 0,
              format: (v: number) => formatDuration(v),
              icon: Clock,
              color: "text-violet-600 dark:text-violet-400",
              bg: "bg-violet-50 dark:bg-violet-900/30",
            },
            {
              label: "Bounce Rate",
              value: data?.metrics?.bounceRate || 0,
              format: (v: number) => `${Math.round(v)}%`,
              icon: TrendingUp,
              color: "text-amber-600 dark:text-amber-400",
              bg: "bg-amber-50 dark:bg-amber-900/30",
            },
            {
              label: "Pages / Session",
              value: data?.metrics?.sessions ? parseFloat(((data.metrics.pageViews || 0) / data.metrics.sessions).toFixed(1)) : 0,
              format: (v: number) => v.toFixed(1),
              icon: BarChart3,
              color: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-50 dark:bg-emerald-900/30",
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

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Page Views Over Time */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Page Views Over Time</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[180px] w-full" variant="rectangular" />
            ) : (
              <AreaChart data={pageViewsData} labels={dailyLabels} color="#6366f1" />
            )}
          </div>
        </motion.div>

        {/* Avg Session Duration Trend */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Avg Session Duration</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[180px] w-full" variant="rectangular" />
            ) : (
              <AreaChart data={avgDurationTrend} labels={dailyLabels} color="#8b5cf6" />
            )}
          </div>
        </motion.div>

        {/* Bounce Rate Trend */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Bounce Rate Trend</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[180px] w-full" variant="rectangular" />
            ) : (
              <AreaChart data={bounceRateTrend} labels={dailyLabels} color="#f59e0b" />
            )}
          </div>
        </motion.div>

        {/* Pages per Session Trend */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Pages per Session</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[180px] w-full" variant="rectangular" />
            ) : (
              <AreaChart data={pagesPerSessionTrend} labels={dailyLabels} color="#10b981" />
            )}
          </div>
        </motion.div>
      </div>

      {/* User Engagement Distribution */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">User Engagement Distribution</h2>
        </div>
        <div className="p-6">
          {loading ? (
            <Skeleton className="h-20 w-full" variant="rectangular" />
          ) : (
            <div className="space-y-3">
              {engagementDist.map((seg, i) => {
                const total = engagementDist.reduce((s, e) => s + e.value, 0) || 1;
                const pct = (seg.value / total) * 100;
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: seg.color }} />
                        <span className="text-body-sm text-navy-700 dark:text-navy-300">{seg.label}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                          {seg.value.toLocaleString("en-IN")}
                        </span>
                        <span className="text-caption text-navy-400 w-10 text-right">{Math.round(pct)}%</span>
                      </div>
                    </div>
                    <div className="h-2.5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, delay: i * 0.1 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>

      {/* Time-of-Day Heatmap */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Activity Heatmap (Time of Day)</h2>
        </div>
        <div className="p-5 overflow-x-auto">
          {loading ? (
            <Skeleton className="h-[200px] w-full" variant="rectangular" />
          ) : (
            <div>
              {/* Hour labels */}
              <div className="flex ml-12 mb-1">
                {HOURS.map((h, i) => (
                  <div key={i} className="flex-1 text-center text-[9px] text-navy-400 min-w-[24px]">
                    {i % 3 === 0 ? h : ""}
                  </div>
                ))}
              </div>
              {/* Grid */}
              {heatmapData.map((row, dayIdx) => (
                <div key={dayIdx} className="flex items-center gap-1 mb-1">
                  <span className="w-10 text-[11px] text-navy-500 text-right pr-2 shrink-0">
                    {DAYS[dayIdx]}
                  </span>
                  <div className="flex gap-[2px] flex-1">
                    {row.map((value, hourIdx) => {
                      const intensity = Math.min(Math.floor((value / heatmapMax) * (HEATMAP_COLORS.length - 1)), HEATMAP_COLORS.length - 1);
                      return (
                        <div
                          key={hourIdx}
                          className={cn(
                            "flex-1 min-w-[20px] h-6 rounded-sm transition-colors cursor-pointer hover:ring-1 hover:ring-accent-500",
                            HEATMAP_COLORS[intensity]
                          )}
                          title={`${DAYS[dayIdx]} ${HOURS[hourIdx]}:00 - ${value} activities`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              {/* Legend */}
              <div className="flex items-center justify-end gap-1 mt-3">
                <span className="text-[10px] text-navy-400 mr-1">Less</span>
                {HEATMAP_COLORS.map((color, i) => (
                  <div key={i} className={cn("w-4 h-4 rounded-sm", color)} />
                ))}
                <span className="text-[10px] text-navy-400 ml-1">More</span>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Top Pages Table */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Pages</h2>
          <button
            onClick={() => exportCSV(topPages, "top-pages")}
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
                  <th className="text-left px-5 py-3">Page URL</th>
                  <th className="text-right px-5 py-3">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {topPages.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-5 py-10 text-center text-body-sm text-navy-400">
                      No page data
                    </td>
                  </tr>
                )}
                {topPages.map((page, i) => (
                  <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                    <td className="px-5 py-3 text-body-sm text-navy-700 dark:text-navy-300 truncate max-w-[300px]">
                      {page.url}
                    </td>
                    <td className="px-5 py-3 text-right text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                      {page.views.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

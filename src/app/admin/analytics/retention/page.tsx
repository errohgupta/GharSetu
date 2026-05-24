"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Users,
  TrendingUp,
  TrendingDown,
  Calendar,
  BarChart3,
  Activity,
  Download,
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

interface CohortRow {
  week: string;
  usersCount: number;
  retention: number[]; // percentages for week 0-12
}

interface RetentionData {
  cohorts: CohortRow[];
  dau: Array<{ date: string; count: number }>;
  wau: Array<{ date: string; count: number }>;
  mau: Array<{ date: string; count: number }>;
  stickiness: Array<{ date: string; ratio: number }>;
  churnRate: Array<{ date: string; rate: number }>;
}

type TimeRange = "30d" | "90d";

// ─── Chart ──────────────────────────────────────────────────────────────────

function MultiLineChart({
  series,
  height = 200,
  className,
  labels,
}: {
  series: Array<{ data: number[]; color: string; label: string }>;
  height?: number;
  className?: string;
  labels?: string[];
}) {
  const allData = series.flatMap((s) => s.data);
  if (!allData.length) return null;

  const width = 600;
  const padding = 20;
  const chartH = height - 30;
  const max = Math.max(...allData, 1);
  const dataLen = Math.max(...series.map((s) => s.data.length));
  const stepX = (width - padding * 2) / Math.max(dataLen - 1, 1);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("w-full", className)} preserveAspectRatio="none">
      {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
        <line
          key={pct}
          x1={padding} y1={padding + pct * (chartH - padding * 2)}
          x2={width - padding} y2={padding + pct * (chartH - padding * 2)}
          stroke="currentColor" className="text-navy-100 dark:text-navy-800" strokeWidth={1} strokeDasharray="4 4"
        />
      ))}
      {series.map((s, si) => {
        const points = s.data.map((v, i) => ({
          x: padding + i * stepX,
          y: padding + (1 - v / max) * (chartH - padding * 2),
        }));
        const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
        return (
          <g key={si}>
            <path d={path} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            {points.length > 0 && (
              <circle cx={points[points.length - 1].x} cy={points[points.length - 1].y} r={3} fill={s.color} stroke="white" strokeWidth={1.5} />
            )}
          </g>
        );
      })}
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

function retentionColor(pct: number): string {
  if (pct >= 50) return "bg-emerald-500 text-white";
  if (pct >= 30) return "bg-emerald-400 text-white";
  if (pct >= 20) return "bg-yellow-400 text-navy-900";
  if (pct >= 10) return "bg-amber-400 text-navy-900";
  if (pct > 0) return "bg-rose-400 text-white";
  return "bg-navy-100 dark:bg-navy-800 text-navy-400";
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function RetentionPage() {
  const [data, setData] = useState<RetentionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>("90d");

  useEffect(() => {
    setLoading(true);
    fetch(`${BASE}/api/admin/analytics/retention?range=${range}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load retention data");
        setLoading(false);
      });
  }, [range]);

  const dauLabels = useMemo(() => {
    if (!data?.dau) return [];
    return data.dau.map((d) => {
      const date = new Date(d.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
  }, [data]);

  const stickinessLabels = useMemo(() => {
    if (!data?.stickiness) return [];
    return data.stickiness.map((d) => {
      const date = new Date(d.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
  }, [data]);

  // Current metrics
  const currentDAU = data?.dau?.length ? data.dau[data.dau.length - 1].count : 0;
  const currentWAU = data?.wau?.length ? data.wau[data.wau.length - 1].count : 0;
  const currentMAU = data?.mau?.length ? data.mau[data.mau.length - 1].count : 0;
  const currentStickiness = data?.stickiness?.length
    ? data.stickiness[data.stickiness.length - 1].ratio
    : 0;

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Retention & Cohorts</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            User retention patterns and cohort analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["30d", "90d"] as TimeRange[]).map((r) => (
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

      {/* Summary Metrics */}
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
              label: "DAU",
              value: currentDAU.toLocaleString("en-IN"),
              icon: Activity,
              color: "text-accent-600 dark:text-accent-400",
              bg: "bg-accent-50 dark:bg-accent-900/30",
            },
            {
              label: "WAU",
              value: currentWAU.toLocaleString("en-IN"),
              icon: Calendar,
              color: "text-violet-600 dark:text-violet-400",
              bg: "bg-violet-50 dark:bg-violet-900/30",
            },
            {
              label: "MAU",
              value: currentMAU.toLocaleString("en-IN"),
              icon: Users,
              color: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-50 dark:bg-emerald-900/30",
            },
            {
              label: "Stickiness (DAU/MAU)",
              value: `${(currentStickiness * 100).toFixed(1)}%`,
              icon: TrendingUp,
              color: "text-amber-600 dark:text-amber-400",
              bg: "bg-amber-50 dark:bg-amber-900/30",
            },
          ].map((stat) => (
            <motion.div key={stat.label} variants={staggerItem} className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">{stat.label}</p>
                  <p className={cn("font-display text-2xl mt-1 tabular-nums", stat.color)}>{stat.value}</p>
                </div>
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", stat.bg)}>
                  <stat.icon size={20} className={stat.color} />
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* DAU/WAU/MAU Trend Lines */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">DAU / WAU / MAU Trends</h2>
          <div className="flex items-center gap-4">
            {[
              { label: "DAU", color: "#6366f1" },
              { label: "WAU", color: "#8b5cf6" },
              { label: "MAU", color: "#10b981" },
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
            <Skeleton className="h-[200px] w-full" variant="rectangular" />
          ) : (
            <MultiLineChart
              series={[
                { data: (data?.dau || []).map((d) => d.count), color: "#6366f1", label: "DAU" },
                { data: (data?.wau || []).map((d) => d.count), color: "#8b5cf6", label: "WAU" },
                { data: (data?.mau || []).map((d) => d.count), color: "#10b981", label: "MAU" },
              ]}
              labels={dauLabels}
            />
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stickiness Ratio */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Stickiness Ratio (DAU/MAU)</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[160px] w-full" variant="rectangular" />
            ) : (
              <MultiLineChart
                series={[
                  { data: (data?.stickiness || []).map((d) => d.ratio * 100), color: "#f59e0b", label: "Stickiness" },
                ]}
                labels={stickinessLabels}
                height={160}
              />
            )}
          </div>
        </motion.div>

        {/* Churn Rate */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Churn Rate Over Time</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[160px] w-full" variant="rectangular" />
            ) : (
              <MultiLineChart
                series={[
                  { data: (data?.churnRate || []).map((d) => d.rate), color: "#ef4444", label: "Churn %" },
                ]}
                labels={stickinessLabels}
                height={160}
              />
            )}
          </div>
        </motion.div>
      </div>

      {/* Cohort Retention Table */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Weekly Cohort Retention</h2>
          <button
            onClick={() => {
              if (!data?.cohorts) return;
              const rows = data.cohorts.map((c) => ({
                week: c.week,
                users: c.usersCount,
                ...Object.fromEntries(c.retention.map((r, i) => [`week_${i}`, `${r}%`])),
              }));
              exportCSV(rows, "cohort-retention");
            }}
            className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
        <div className="p-5 overflow-x-auto">
          {loading ? (
            <Skeleton className="h-[300px] w-full" variant="rectangular" />
          ) : (
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="text-[10px] font-medium text-navy-500 uppercase tracking-wider">
                  <th className="text-left px-2 py-2 sticky left-0 bg-white dark:bg-navy-900 z-10">Cohort</th>
                  <th className="text-center px-2 py-2">Users</th>
                  {Array.from({ length: 13 }, (_, i) => (
                    <th key={i} className="text-center px-2 py-2">W{i}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data?.cohorts || []).length === 0 && (
                  <tr>
                    <td colSpan={15} className="px-5 py-10 text-center text-body-sm text-navy-400">
                      No cohort data
                    </td>
                  </tr>
                )}
                {(data?.cohorts || []).map((cohort, rowIdx) => (
                  <tr key={rowIdx} className="border-t border-navy-100 dark:border-navy-800">
                    <td className="px-2 py-1.5 text-[11px] font-medium text-navy-700 dark:text-navy-300 whitespace-nowrap sticky left-0 bg-white dark:bg-navy-900 z-10">
                      {cohort.week}
                    </td>
                    <td className="px-2 py-1.5 text-center text-[11px] font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                      {cohort.usersCount}
                    </td>
                    {Array.from({ length: 13 }, (_, i) => {
                      const value = cohort.retention[i];
                      if (value === undefined || value === null) {
                        return <td key={i} className="px-1 py-1.5" />;
                      }
                      return (
                        <td key={i} className="px-1 py-1.5">
                          <div
                            className={cn(
                              "w-full min-w-[40px] py-1 rounded text-center text-[10px] font-bold tabular-nums transition-colors",
                              retentionColor(value)
                            )}
                          >
                            {value}%
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {/* Legend */}
        <div className="px-5 pb-4 flex items-center gap-3 text-[10px] text-navy-400">
          <span>Retention:</span>
          <div className="flex items-center gap-1">
            <span className="w-4 h-3 rounded bg-emerald-500" />
            <span>&gt;50%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-4 h-3 rounded bg-yellow-400" />
            <span>20-50%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-4 h-3 rounded bg-rose-400" />
            <span>&lt;20%</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

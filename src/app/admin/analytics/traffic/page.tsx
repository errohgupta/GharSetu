"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Globe,
  Share2,
  Search,
  Link2,
  Megaphone,
  Users,
  UserPlus,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Download,
  Calendar,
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
  from: string;
  to: string;
  metrics: Record<string, number>;
  comparison?: Record<string, { current: number; previous: number; changePercent: number }>;
  topPages: Array<{ url: string; views: number }>;
  topSearches: Array<{ query: string; count: number }>;
  topCategories: Array<{ category: string; views: number }>;
  topCities: Array<{ city: string; visitors: number }>;
  deviceBreakdown: { mobile: number; desktop: number; tablet: number };
  trafficSources: Array<{ source: string; visitors: number }>;
  dailyTimeline: Array<{
    date: string;
    visitors: number;
    sessions: number;
    pageViews: number;
  }>;
}

type TimeRange = "7d" | "30d" | "90d";

// ─── Chart Components ───────────────────────────────────────────────────────

function MiniAreaChart({
  data,
  height = 200,
  color = "#3b82f6",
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
  const chartHeight = height - 30;
  const max = Math.max(...data, 1);
  const min = 0;
  const range = max - min || 1;
  const stepX = (width - padding * 2) / Math.max(data.length - 1, 1);

  const points = data.map((v, i) => ({
    x: padding + i * stepX,
    y: padding + (1 - (v - min) / range) * (chartHeight - padding * 2),
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight} L ${points[0].x.toFixed(1)} ${chartHeight} Z`;

  const gradientId = `traffic-area-${color.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("w-full", className)} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
        <line
          key={pct}
          x1={padding}
          y1={padding + pct * (chartHeight - padding * 2)}
          x2={width - padding}
          y2={padding + pct * (chartHeight - padding * 2)}
          stroke="currentColor"
          className="text-navy-100 dark:text-navy-800"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
      ))}
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {points.length > 0 && (
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r={4}
          fill={color}
          stroke="white"
          strokeWidth={2}
        />
      )}
      {/* X labels */}
      {labels &&
        labels.map((label, i) => {
          if (labels.length > 14 && i % Math.ceil(labels.length / 7) !== 0) return null;
          return (
            <text
              key={i}
              x={padding + i * stepX}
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

function DonutChart({
  segments,
  size = 180,
  strokeWidth = 28,
  className,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulativePercent = 0;

  return (
    <div className={cn("flex flex-col sm:flex-row items-center gap-6", className)}>
      <svg width={size} height={size} className="shrink-0 -rotate-90">
        {segments.map((seg, i) => {
          const percent = seg.value / total;
          const offset = cumulativePercent * circumference;
          const length = percent * circumference;
          cumulativePercent += percent;

          return (
            <circle
              key={i}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          );
        })}
        <text
          x={center}
          y={center}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-navy-900 dark:fill-navy-100 text-[1.3rem] font-bold"
          transform={`rotate(90 ${center} ${center})`}
        >
          {total.toLocaleString("en-IN")}
        </text>
      </svg>
      <div className="space-y-2 w-full">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2 text-body-sm">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
            <span className="text-navy-600 dark:text-navy-300 flex-1">{seg.label}</span>
            <span className="font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
              {seg.value.toLocaleString("en-IN")}
            </span>
            <span className="text-caption text-navy-400 w-10 text-right">
              {Math.round((seg.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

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

const SOURCE_COLORS: Record<string, string> = {
  direct: "#6366f1",
  organic: "#10b981",
  social: "#f59e0b",
  referral: "#3b82f6",
  campaign: "#ef4444",
  email: "#8b5cf6",
  other: "#94a3b8",
};

const SOURCE_ICONS: Record<string, typeof Globe> = {
  direct: Globe,
  organic: Search,
  social: Share2,
  referral: Link2,
  campaign: Megaphone,
};

// ─── Component ──────────────────────────────────────────────────────────────

export default function TrafficPage() {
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
        toast.error("Failed to load traffic data");
        setLoading(false);
      });
  }, [range]);

  // Derive data
  const trafficSourceSegments = useMemo(() => {
    if (!data?.trafficSources) return [];
    return data.trafficSources
      .filter((s) => s.source)
      .map((s) => ({
        label: s.source.charAt(0).toUpperCase() + s.source.slice(1),
        value: s.visitors,
        color: SOURCE_COLORS[s.source.toLowerCase()] || SOURCE_COLORS.other,
      }));
  }, [data]);

  const dailyLabels = useMemo(() => {
    if (!data?.dailyTimeline) return [];
    return data.dailyTimeline.map((d) => {
      const date = new Date(d.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
  }, [data]);

  const newVsReturning = useMemo(() => {
    if (!data) return { new: 0, returning: 0 };
    const total = data.metrics?.visitors || 0;
    const signups = data.metrics?.signups || 0;
    return { new: signups, returning: Math.max(0, total - signups) };
  }, [data]);

  // UTM campaigns derived from traffic source data (visitors only, no fabricated conversions)
  const utmCampaigns = useMemo(() => {
    if (!data?.trafficSources) return [];
    return data.trafficSources
      .filter((s) => s.source && s.source.toLowerCase() !== "direct")
      .map((s) => ({
        name: `${s.source}_campaign`,
        visitors: s.visitors,
      }));
  }, [data]);

  // Referrers from actual API traffic sources
  const referrers = useMemo(() => {
    if (!data?.trafficSources) return [];
    return data.trafficSources
      .filter((s) => s.source)
      .map((s) => ({
        referrer: s.source.charAt(0).toUpperCase() + s.source.slice(1),
        visits: s.visitors,
      }));
  }, [data]);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Traffic & Acquisition</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Where your visitors come from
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

      {/* Traffic Sources Donut */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Traffic Sources</h2>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex items-center gap-6">
              <Skeleton variant="circular" className="w-[180px] h-[180px]" />
              <div className="space-y-3 flex-1">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
            </div>
          ) : (
            <DonutChart segments={trafficSourceSegments} />
          )}
        </div>
      </motion.div>

      {/* Daily Visitor Trend */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Daily Visitors ({range})</h2>
        </div>
        <div className="p-5">
          {loading ? (
            <Skeleton className="h-[200px] w-full" variant="rectangular" />
          ) : (
            <MiniAreaChart
              data={(data?.dailyTimeline || []).map((d) => d.visitors)}
              labels={dailyLabels}
              color="#6366f1"
              height={220}
            />
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* New vs Returning */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">New vs Returning Visitors</h2>
          </div>
          <div className="p-6">
            {loading ? (
              <Skeleton className="h-32 w-full" variant="rectangular" />
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <UserPlus size={14} className="text-emerald-500" />
                        <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">New Visitors</span>
                      </div>
                      <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {newVsReturning.new.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="h-4 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${
                            ((newVsReturning.new) / Math.max(newVsReturning.new + newVsReturning.returning, 1)) * 100
                          }%`,
                        }}
                        transition={{ duration: 0.8 }}
                        className="h-full rounded-full bg-emerald-500"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-violet-500" />
                        <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">Returning Visitors</span>
                      </div>
                      <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {newVsReturning.returning.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="h-4 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${
                            ((newVsReturning.returning) / Math.max(newVsReturning.new + newVsReturning.returning, 1)) * 100
                          }%`,
                        }}
                        transition={{ duration: 0.8, delay: 0.1 }}
                        className="h-full rounded-full bg-violet-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Top Referrers */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Referrers</h2>
            <button
              onClick={() => exportCSV(referrers, "referrers")}
              className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
            >
              <Download size={14} />
              CSV
            </button>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[300px] overflow-y-auto">
              {referrers.map((ref, i) => (
                <div key={ref.referrer} className="flex items-center justify-between px-5 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-body-sm font-bold text-navy-400 w-5">{i + 1}</span>
                    <Link2 size={12} className="text-navy-400" />
                    <span className="text-body-sm text-navy-700 dark:text-navy-300">{ref.referrer}</span>
                  </div>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                    {ref.visits.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* UTM Campaign Performance */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">UTM Campaign Performance</h2>
          <button
            onClick={() => exportCSV(utmCampaigns, "utm-campaigns")}
            className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Campaign</th>
                  <th className="text-right px-5 py-3">Visitors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {utmCampaigns.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-5 py-10 text-center text-body-sm text-navy-400">
                      No campaign data
                    </td>
                  </tr>
                )}
                {utmCampaigns.map((campaign, i) => (
                  <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Megaphone size={14} className="text-navy-400" />
                        <span className="text-body-sm text-navy-700 dark:text-navy-300">{campaign.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                      {campaign.visitors.toLocaleString("en-IN")}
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

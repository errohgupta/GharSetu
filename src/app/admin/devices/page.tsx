"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Smartphone,
  Monitor,
  Tablet,
  Download,
  RefreshCw,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface DeviceData {
  deviceDistribution: Array<{ type: string; count: number; percentage: number }>;
  brands: Array<{ brand: string; count: number }>;
  topModels: Array<{ model: string; count: number }>;
  mobileTrend: Array<{ week: string; mobilePercent: number; desktopPercent: number; tabletPercent: number }>;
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

const DEVICE_ICONS: Record<string, typeof Monitor> = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
};

const DEVICE_COLORS: Record<string, string> = {
  mobile: "#f97316",
  desktop: "#6366f1",
  tablet: "#22d3ee",
};

// SVG Donut chart component
function DonutChart({
  data,
  size = 180,
}: {
  data: Array<{ label: string; value: number; color: string }>;
  size?: number;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <p className="text-body-sm text-navy-400 text-center py-8">No data</p>;

  const radius = 60;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4">
      <svg width={size} height={size} viewBox="0 0 160 160">
        {data.map((item, i) => {
          const pct = item.value / total;
          const dashLen = pct * circumference;
          const dashOffset = -offset * circumference;
          offset += pct;
          return (
            <circle
              key={i}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLen} ${circumference - dashLen}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-all duration-700"
              style={{ transform: "rotate(-90deg)", transformOrigin: "80px 80px" }}
            />
          );
        })}
        <text x="80" y="76" textAnchor="middle" className="fill-navy-900 dark:fill-navy-100" style={{ fontSize: "18px", fontWeight: 700 }}>
          {total.toLocaleString("en-IN")}
        </text>
        <text x="80" y="92" textAnchor="middle" className="fill-navy-400" style={{ fontSize: "9px" }}>
          total
        </text>
      </svg>
      <div className="flex flex-wrap justify-center gap-3">
        {data.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
            <span className="text-[11px] text-navy-600 dark:text-navy-400">
              {item.label}: {Math.round((item.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function DeviceBreakdownPage() {
  const [data, setData] = useState<DeviceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/api/admin/devices?type=overview&days=${days}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const donutData = (data?.deviceDistribution || []).map((d) => ({
    label: d.type.charAt(0).toUpperCase() + d.type.slice(1),
    value: d.count,
    color: DEVICE_COLORS[d.type.toLowerCase()] || "#94a3b8",
  }));

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Device Breakdown</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Mobile, desktop, and tablet usage analytics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 px-3 pr-8 rounded-lg bg-navy-100 dark:bg-navy-800 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-700 dark:text-navy-300 focus:outline-none focus:border-accent-500 transition-colors appearance-none"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button onClick={fetchData} className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors">
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => data && exportCSV(data.deviceDistribution, "device-breakdown")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Device type cards */}
      <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid grid-cols-3 gap-4">
        {(data?.deviceDistribution || [{ type: "mobile", count: 0, percentage: 0 }, { type: "desktop", count: 0, percentage: 0 }, { type: "tablet", count: 0, percentage: 0 }]).map((device) => {
          const Icon = DEVICE_ICONS[device.type.toLowerCase()] || Monitor;
          return (
            <motion.div key={device.type} variants={staggerItem} className="card p-5">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={16} className="text-navy-400" />
                <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  {device.type}
                </span>
              </div>
              {loading ? (
                <Skeleton className="h-10 w-16" />
              ) : (
                <>
                  <p className="font-display text-3xl text-navy-900 dark:text-navy-100 tabular-nums">
                    {device.percentage}%
                  </p>
                  <p className="text-caption text-navy-400 mt-1">
                    {device.count.toLocaleString("en-IN")} visitors
                  </p>
                </>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Chart */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Device Distribution</h2>
          </div>
          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-8">
                <Skeleton className="h-[180px] w-[180px]" variant="circular" />
              </div>
            ) : (
              <DonutChart data={donutData} />
            )}
          </div>
        </motion.div>

        {/* Device Brand Bar Chart */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Device Brands</h2>
            <BarChart3 size={16} className="text-navy-400" />
          </div>
          <div className="p-5">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-5 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {(data?.brands || []).length === 0 ? (
                  <p className="text-body-sm text-navy-400 text-center py-4">No brand data</p>
                ) : (
                  (() => {
                    const maxCount = Math.max(...(data?.brands || []).map((b) => b.count), 1);
                    return (data?.brands || []).map((brand, i) => {
                      const pct = Math.max((brand.count / maxCount) * 100, 3);
                      return (
                        <div key={brand.brand} className="flex items-center gap-3">
                          <span className="text-[11px] text-navy-500 w-20 text-right truncate shrink-0">
                            {brand.brand}
                          </span>
                          <div className="flex-1 h-5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.5, delay: i * 0.04 }}
                              className="h-full rounded-full bg-gradient-to-r from-accent-500 to-accent-400"
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-navy-700 dark:text-navy-300 tabular-nums w-10">
                            {brand.count}
                          </span>
                        </div>
                      );
                    });
                  })()
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Top 10 Device Models */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top 10 Device Models</h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Rank</th>
                    <th className="text-left px-5 py-3">Model</th>
                    <th className="text-left px-5 py-3">Sessions</th>
                    <th className="text-left px-5 py-3">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.topModels || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-body-sm text-navy-400">
                        No device model data
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      const totalModels = (data?.topModels || []).reduce((s, m) => s + m.count, 0);
                      return (data?.topModels || []).map((model, i) => (
                        <tr key={model.model} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                          <td className="px-5 py-3">
                            <span className={cn(
                              "inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold",
                              i < 3 ? "bg-accent-100 dark:bg-accent-900/30 text-accent-600" : "bg-navy-100 dark:bg-navy-800 text-navy-500"
                            )}>
                              {i + 1}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-body-sm font-medium text-navy-700 dark:text-navy-300">
                            {model.model}
                          </td>
                          <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                            {model.count.toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3 w-32">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-accent-500"
                                  style={{ width: `${totalModels ? (model.count / totalModels) * 100 : 0}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-navy-400 tabular-nums w-8">
                                {totalModels ? Math.round((model.count / totalModels) * 100) : 0}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* Mobile % Trend */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Mobile % Over Time</h2>
            <TrendingUp size={16} className="text-navy-400" />
          </div>
          <div className="p-5">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-5 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {(data?.mobileTrend || []).length === 0 ? (
                  <p className="text-body-sm text-navy-400 text-center py-4">No trend data</p>
                ) : (
                  (data?.mobileTrend || []).map((week, i) => (
                    <div key={week.week} className="space-y-1">
                      <div className="flex justify-between text-[10px] text-navy-400">
                        <span>{week.week}</span>
                        <span>{week.mobilePercent}% mobile</span>
                      </div>
                      <div className="flex h-3 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${week.mobilePercent}%` }}
                          transition={{ duration: 0.5, delay: i * 0.05 }}
                          className="h-full bg-orange-500"
                        />
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${week.desktopPercent}%` }}
                          transition={{ duration: 0.5, delay: i * 0.05 + 0.1 }}
                          className="h-full bg-indigo-500"
                        />
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${week.tabletPercent}%` }}
                          transition={{ duration: 0.5, delay: i * 0.05 + 0.2 }}
                          className="h-full bg-cyan-500"
                        />
                      </div>
                    </div>
                  ))
                )}
                {(data?.mobileTrend || []).length > 0 && (
                  <div className="flex items-center justify-center gap-4 mt-3 pt-3 border-t border-navy-100 dark:border-navy-800">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-sm bg-orange-500" />
                      <span className="text-[10px] text-navy-400">Mobile</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                      <span className="text-[10px] text-navy-400">Desktop</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-sm bg-cyan-500" />
                      <span className="text-[10px] text-navy-400">Tablet</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

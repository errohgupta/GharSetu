"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Globe,
  Monitor,
  Download,
  RefreshCw,
  BarChart3,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface BrowserData {
  browsers: Array<{ browser: string; count: number; percentage: number }>;
  osList: Array<{ os: string; count: number; percentage: number }>;
  browserVersions: Array<{ browser: string; version: string; count: number }>;
  osVersions: Array<{ os: string; version: string; count: number }>;
  weeklyTrend: Array<{ week: string; browser: string; count: number }>;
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

const BROWSER_COLORS: Record<string, string> = {
  Chrome: "#4285F4",
  Safari: "#000000",
  Firefox: "#FF7139",
  Edge: "#0078D7",
  "Samsung Internet": "#1428A0",
  Opera: "#FF1B2D",
};

const OS_COLORS: Record<string, string> = {
  Android: "#3DDC84",
  iOS: "#000000",
  Windows: "#0078D7",
  macOS: "#999999",
  Linux: "#FCC624",
};

// SVG Donut chart
function DonutChart({
  data,
  size = 170,
  centerLabel,
}: {
  data: Array<{ label: string; value: number; color: string }>;
  size?: number;
  centerLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <p className="text-body-sm text-navy-400 text-center py-8">No data</p>;

  const radius = 55;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 150 150">
        {data.map((item, i) => {
          const pct = item.value / total;
          const dashLen = pct * circumference;
          const dashOffset = -offset * circumference;
          offset += pct;
          return (
            <circle
              key={i}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLen} ${circumference - dashLen}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              style={{ transform: "rotate(-90deg)", transformOrigin: "75px 75px" }}
            />
          );
        })}
        <text x="75" y="72" textAnchor="middle" className="fill-navy-900 dark:fill-navy-100" style={{ fontSize: "16px", fontWeight: 700 }}>
          {total.toLocaleString("en-IN")}
        </text>
        {centerLabel && (
          <text x="75" y="87" textAnchor="middle" className="fill-navy-400" style={{ fontSize: "8px" }}>
            {centerLabel}
          </text>
        )}
      </svg>
      <div className="flex flex-wrap justify-center gap-2">
        {data.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: item.color }} />
            <span className="text-[10px] text-navy-500 dark:text-navy-400">
              {item.label}: {Math.round((item.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function BrowserOSPage() {
  const [data, setData] = useState<BrowserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/api/admin/devices?type=browsers&days=${days}`);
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

  const browserDonut = (data?.browsers || []).map((b) => ({
    label: b.browser,
    value: b.count,
    color: BROWSER_COLORS[b.browser] || "#94a3b8",
  }));

  const osDonut = (data?.osList || []).map((o) => ({
    label: o.os,
    value: o.count,
    color: OS_COLORS[o.os] || "#94a3b8",
  }));

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Browser & OS Stats</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Browser and operating system distribution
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
            onClick={() => data && exportCSV([...data.browsers.map((b) => ({ type: "browser", ...b })), ...data.osList.map((o) => ({ type: "os", ...o }))], "browser-os-stats")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Donut charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Globe size={16} className="text-navy-400" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Browser Distribution</h2>
          </div>
          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-8"><Skeleton className="h-[170px] w-[170px]" variant="circular" /></div>
            ) : (
              <DonutChart data={browserDonut} centerLabel="browsers" />
            )}
          </div>
        </motion.div>

        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Monitor size={16} className="text-navy-400" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">OS Distribution</h2>
          </div>
          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-8"><Skeleton className="h-[170px] w-[170px]" variant="circular" /></div>
            ) : (
              <DonutChart data={osDonut} centerLabel="operating systems" />
            )}
          </div>
        </motion.div>
      </div>

      {/* Version tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Browser versions */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Browser Versions</h2>
            <Layers size={16} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-white dark:bg-navy-900">
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Browser</th>
                    <th className="text-left px-5 py-3">Version</th>
                    <th className="text-left px-5 py-3">Sessions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.browserVersions || []).length === 0 ? (
                    <tr><td colSpan={3} className="px-5 py-10 text-center text-body-sm text-navy-400">No data</td></tr>
                  ) : (
                    (data?.browserVersions || []).map((bv, i) => (
                      <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                        <td className="px-5 py-2.5 text-body-sm text-navy-700 dark:text-navy-300">{bv.browser}</td>
                        <td className="px-5 py-2.5 text-body-sm text-navy-500 dark:text-navy-400 font-mono text-[11px]">{bv.version}</td>
                        <td className="px-5 py-2.5 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">{bv.count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* OS versions */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">OS Versions</h2>
            <Layers size={16} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-white dark:bg-navy-900">
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">OS</th>
                    <th className="text-left px-5 py-3">Version</th>
                    <th className="text-left px-5 py-3">Sessions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.osVersions || []).length === 0 ? (
                    <tr><td colSpan={3} className="px-5 py-10 text-center text-body-sm text-navy-400">No data</td></tr>
                  ) : (
                    (data?.osVersions || []).map((ov, i) => (
                      <tr key={i} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                        <td className="px-5 py-2.5 text-body-sm text-navy-700 dark:text-navy-300">{ov.os}</td>
                        <td className="px-5 py-2.5 text-body-sm text-navy-500 dark:text-navy-400 font-mono text-[11px]">{ov.version}</td>
                        <td className="px-5 py-2.5 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">{ov.count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>

      {/* Weekly Trend */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Browser Trends Over Time</h2>
          <BarChart3 size={16} className="text-navy-400" />
        </div>
        <div className="p-5">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            (() => {
              const trend = data?.weeklyTrend || [];
              if (!trend.length) return <p className="text-body-sm text-navy-400 text-center py-4">No trend data</p>;

              // Group by week
              const weeks: Record<string, Record<string, number>> = {};
              for (const item of trend) {
                if (!weeks[item.week]) weeks[item.week] = {};
                weeks[item.week][item.browser] = item.count;
              }

              const allBrowsers = Array.from(new Set(trend.map((t) => t.browser))).slice(0, 5);
              const weekKeys = Object.keys(weeks).sort();

              return (
                <div className="space-y-3">
                  {weekKeys.map((week) => {
                    const weekData = weeks[week];
                    const weekTotal = Object.values(weekData).reduce((s, v) => s + v, 0);
                    return (
                      <div key={week}>
                        <div className="flex justify-between text-[10px] text-navy-400 mb-1">
                          <span>{week}</span>
                          <span>{weekTotal} sessions</span>
                        </div>
                        <div className="flex h-4 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                          {allBrowsers.map((browser) => {
                            const count = weekData[browser] || 0;
                            const pct = weekTotal > 0 ? (count / weekTotal) * 100 : 0;
                            return (
                              <div
                                key={browser}
                                className="h-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: BROWSER_COLORS[browser] || "#94a3b8",
                                }}
                                title={`${browser}: ${count}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex flex-wrap items-center justify-center gap-3 mt-3 pt-3 border-t border-navy-100 dark:border-navy-800">
                    {allBrowsers.map((browser) => (
                      <div key={browser} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: BROWSER_COLORS[browser] || "#94a3b8" }} />
                        <span className="text-[10px] text-navy-400">{browser}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

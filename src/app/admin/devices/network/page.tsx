"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Wifi,
  Signal,
  Download,
  RefreshCw,
  TrendingUp,
  BarChart3,
  Clock,
  Zap,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface NetworkData {
  connectionTypes: Array<{
    type: string;
    count: number;
    percentage: number;
    avgDownlink: number;
    avgRtt: number;
  }>;
  isps: Array<{ isp: string; count: number }>;
  networkTrend: Array<{ date: string; avgDownlink: number; avgRtt: number; samples: number }>;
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

const CONNECTION_COLORS: Record<string, string> = {
  "4g": "#22c55e",
  "3g": "#f59e0b",
  "2g": "#ef4444",
  wifi: "#6366f1",
  "5g": "#06b6d4",
  ethernet: "#8b5cf6",
};

const CONNECTION_ICONS: Record<string, typeof Wifi> = {
  "4g": Signal,
  "3g": Signal,
  "2g": Signal,
  wifi: Wifi,
  "5g": Zap,
};

// SVG Donut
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
              style={{ transform: "rotate(-90deg)", transformOrigin: "80px 80px" }}
            />
          );
        })}
        <text x="80" y="76" textAnchor="middle" className="fill-navy-900 dark:fill-navy-100" style={{ fontSize: "18px", fontWeight: 700 }}>
          {total.toLocaleString("en-IN")}
        </text>
        <text x="80" y="92" textAnchor="middle" className="fill-navy-400" style={{ fontSize: "9px" }}>
          connections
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

export default function NetworkQualityPage() {
  const [data, setData] = useState<NetworkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/api/admin/devices?type=network&days=${days}`);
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

  const donutData = (data?.connectionTypes || []).map((c) => ({
    label: c.type.toUpperCase(),
    value: c.count,
    color: CONNECTION_COLORS[c.type.toLowerCase()] || "#94a3b8",
  }));

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Network Quality</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Connection types, speed, and ISP analytics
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
            onClick={() => data && exportCSV(data.connectionTypes, "network-quality")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Connection type cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-4">
              <Skeleton className="h-4 w-16 mb-2" />
              <Skeleton className="h-8 w-12" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {(data?.connectionTypes || []).map((conn) => {
            const Icon = CONNECTION_ICONS[conn.type.toLowerCase()] || Wifi;
            const color = CONNECTION_COLORS[conn.type.toLowerCase()] || "#94a3b8";
            return (
              <motion.div key={conn.type} variants={staggerItem} className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} style={{ color }} />
                  <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    {conn.type}
                  </span>
                </div>
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {conn.percentage}%
                </p>
                <div className="flex items-center gap-3 mt-2 text-[10px] text-navy-400">
                  <span>{conn.avgDownlink} Mbps</span>
                  <span>{conn.avgRtt}ms RTT</span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Wifi size={16} className="text-navy-400" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Connection Distribution</h2>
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

        {/* Speed by Connection Type */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Speed by Connection Type</h2>
            <Zap size={16} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {(data?.connectionTypes || []).length === 0 ? (
                <p className="text-body-sm text-navy-400 text-center py-4">No data</p>
              ) : (
                (() => {
                  const maxSpeed = Math.max(...(data?.connectionTypes || []).map((c) => c.avgDownlink), 1);
                  const maxRtt = Math.max(...(data?.connectionTypes || []).map((c) => c.avgRtt), 1);
                  return (data?.connectionTypes || []).map((conn, i) => {
                    const speedPct = Math.max((conn.avgDownlink / maxSpeed) * 100, 3);
                    const rttPct = Math.max((conn.avgRtt / maxRtt) * 100, 3);
                    const color = CONNECTION_COLORS[conn.type.toLowerCase()] || "#94a3b8";
                    return (
                      <div key={conn.type} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                            {conn.type.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-navy-400">{conn.count} sessions</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="flex justify-between text-[10px] text-navy-400 mb-0.5">
                              <span>Download</span>
                              <span>{conn.avgDownlink} Mbps</span>
                            </div>
                            <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${speedPct}%` }}
                                transition={{ duration: 0.5, delay: i * 0.05 }}
                                className="h-full rounded-full"
                                style={{ backgroundColor: color }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] text-navy-400 mb-0.5">
                              <span>RTT</span>
                              <span>{conn.avgRtt}ms</span>
                            </div>
                            <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${rttPct}%` }}
                                transition={{ duration: 0.5, delay: i * 0.05 }}
                                className="h-full rounded-full bg-rose-400"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>
          )}
        </motion.div>

        {/* Network Quality Over Time */}
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Network Quality Over Time</h2>
            <TrendingUp size={16} className="text-navy-400" />
          </div>
          <div className="p-5">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : (
              (() => {
                const trend = data?.networkTrend || [];
                if (!trend.length) return <p className="text-body-sm text-navy-400 text-center py-4">No trend data</p>;

                const maxDown = Math.max(...trend.map((t) => t.avgDownlink), 1);
                const maxRtt = Math.max(...trend.map((t) => t.avgRtt), 1);

                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-[80px_1fr_1fr] gap-2 text-[10px] font-medium text-navy-500 uppercase tracking-wider pb-2 border-b border-navy-100 dark:border-navy-800">
                      <span>Date</span>
                      <span>Download Speed</span>
                      <span>RTT (Latency)</span>
                    </div>
                    <div className="max-h-[350px] overflow-y-auto space-y-1.5">
                      {trend.slice(-20).map((item, i) => (
                        <div key={item.date} className="grid grid-cols-[80px_1fr_1fr] gap-2 items-center">
                          <span className="text-[10px] text-navy-400 tabular-nums">{item.date.slice(5)}</span>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-3 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.max((item.avgDownlink / maxDown) * 100, 3)}%` }}
                                transition={{ duration: 0.4, delay: i * 0.03 }}
                                className="h-full rounded-full bg-emerald-500"
                              />
                            </div>
                            <span className="text-[10px] text-navy-500 tabular-nums w-14">{item.avgDownlink} Mbps</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-3 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.max((item.avgRtt / maxRtt) * 100, 3)}%` }}
                                transition={{ duration: 0.4, delay: i * 0.03 }}
                                className="h-full rounded-full bg-rose-400"
                              />
                            </div>
                            <span className="text-[10px] text-navy-500 tabular-nums w-10">{item.avgRtt}ms</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-6 mt-3 pt-3 border-t border-navy-100 dark:border-navy-800">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                        <span className="text-[10px] text-navy-400">Download Speed</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-sm bg-rose-400" />
                        <span className="text-[10px] text-navy-400">RTT (lower is better)</span>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </motion.div>

        {/* ISP Distribution */}
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">ISP Distribution</h2>
            <Globe size={16} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Rank</th>
                    <th className="text-left px-5 py-3">ISP</th>
                    <th className="text-left px-5 py-3">Sessions</th>
                    <th className="text-left px-5 py-3">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.isps || []).length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-10 text-center text-body-sm text-navy-400">No ISP data available</td></tr>
                  ) : (
                    (() => {
                      const totalISP = (data?.isps || []).reduce((s, isp) => s + isp.count, 0);
                      const maxISP = Math.max(...(data?.isps || []).map((i) => i.count), 1);
                      return (data?.isps || []).map((isp, i) => (
                        <tr key={isp.isp} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                          <td className="px-5 py-3">
                            <span className={cn(
                              "inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold",
                              i < 3 ? "bg-accent-100 dark:bg-accent-900/30 text-accent-600" : "bg-navy-100 dark:bg-navy-800 text-navy-500"
                            )}>
                              {i + 1}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-body-sm font-medium text-navy-700 dark:text-navy-300">
                            {isp.isp}
                          </td>
                          <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                            {isp.count.toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3 w-40">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.max((isp.count / maxISP) * 100, 3)}%` }}
                                  transition={{ duration: 0.5, delay: i * 0.04 }}
                                  className="h-full rounded-full bg-accent-500"
                                />
                              </div>
                              <span className="text-[10px] text-navy-400 tabular-nums w-8">
                                {totalISP ? Math.round((isp.count / totalISP) * 100) : 0}%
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
      </div>
    </motion.div>
  );
}

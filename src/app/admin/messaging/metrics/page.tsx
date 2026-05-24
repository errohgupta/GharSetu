"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  Zap,
  Users,
  Download,
  RefreshCw,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface MetricsData {
  avgResponseTimeMs: number;
  avgResponseTimeFormatted: string;
  responseRate: number;
  completionRate: number;
  totalConversations: number;
  conversationsWithReply: number;
  conversationsWithDeal: number;
  topResponders: Array<{
    sellerId: string;
    sellerName: string;
    avgResponseTime: number;
    avgResponseTimeFormatted: string;
    responseCount: number;
  }>;
  messagesPerDay: Array<{ date: string; count: number }>;
  activeConversationsPerDay: Array<{ date: string; count: number }>;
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

// Pure CSS bar chart component
function BarChart({
  data,
  labelKey,
  valueKey,
  color = "accent",
}: {
  data: Array<Record<string, any>>;
  labelKey: string;
  valueKey: string;
  color?: string;
}) {
  if (!data.length) return <p className="text-body-sm text-navy-400 text-center py-4">No data</p>;
  const maxVal = Math.max(...data.map((d) => d[valueKey] || 0), 1);

  return (
    <div className="space-y-1.5">
      {data.map((item, i) => {
        const pct = Math.max((item[valueKey] / maxVal) * 100, 2);
        const label = item[labelKey];
        // Trim date labels
        const displayLabel = typeof label === "string" && label.length === 10 ? label.slice(5) : label;
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="text-[10px] text-navy-400 w-12 text-right tabular-nums shrink-0 truncate">
              {displayLabel}
            </span>
            <div className="flex-1 h-5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5, delay: i * 0.03 }}
                className={cn(
                  "h-full rounded-full",
                  color === "accent" && "bg-accent-500",
                  color === "emerald" && "bg-emerald-500",
                  color === "violet" && "bg-violet-500",
                  color === "sky" && "bg-sky-500"
                )}
              />
            </div>
            <span className="text-[11px] font-semibold text-navy-700 dark:text-navy-300 tabular-nums w-8">
              {item[valueKey]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function ResponseMetricsPage() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const fetchMetrics = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/api/admin/messaging/metrics?days=${days}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch {
      toast.error("Failed to load metrics");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Response Metrics</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Messaging performance and response analytics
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
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            onClick={fetchMetrics}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => data?.topResponders && exportCSV(data.topResponders, "top-responders")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          {
            label: "Avg Response Time",
            value: data?.avgResponseTimeFormatted || "N/A",
            icon: Clock,
            color: "accent",
            subtitle: "Seller first reply",
          },
          {
            label: "Response Rate",
            value: data ? `${data.responseRate}%` : "N/A",
            icon: MessageSquare,
            color: "emerald",
            subtitle: `${data?.conversationsWithReply || 0} of ${data?.totalConversations || 0}`,
          },
          {
            label: "Completion Rate",
            value: data ? `${data.completionRate}%` : "N/A",
            icon: CheckCircle,
            color: "violet",
            subtitle: `${data?.conversationsWithDeal || 0} likely deals`,
          },
          {
            label: "Total Conversations",
            value: data?.totalConversations?.toLocaleString("en-IN") || "0",
            icon: Users,
            color: "sky",
            subtitle: `Last ${days} days`,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <motion.div key={kpi.label} variants={staggerItem} className="card p-5">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={14} className="text-navy-400" />
                <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  {kpi.label}
                </span>
              </div>
              {loading ? (
                <Skeleton className="h-9 w-20" />
              ) : (
                <>
                  <p className="font-display text-2xl text-navy-900 dark:text-navy-100">
                    {kpi.value}
                  </p>
                  <p className="text-[11px] text-navy-400 mt-1">{kpi.subtitle}</p>
                </>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Messages per Day */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Messages per Day</h2>
            <BarChart3 size={16} className="text-navy-400" />
          </div>
          <div className="p-5">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-5 w-full" />
                ))}
              </div>
            ) : (
              <div className="max-h-[350px] overflow-y-auto">
                <BarChart
                  data={(data?.messagesPerDay || []).slice(-20)}
                  labelKey="date"
                  valueKey="count"
                  color="accent"
                />
              </div>
            )}
          </div>
        </motion.div>

        {/* Active Conversations per Day */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Active Conversations</h2>
            <TrendingUp size={16} className="text-navy-400" />
          </div>
          <div className="p-5">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-5 w-full" />
                ))}
              </div>
            ) : (
              <div className="max-h-[350px] overflow-y-auto">
                <BarChart
                  data={(data?.activeConversationsPerDay || []).slice(-20)}
                  labelKey="date"
                  valueKey="count"
                  color="emerald"
                />
              </div>
            )}
          </div>
        </motion.div>

        {/* Top Responders */}
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Responders (Fastest Sellers)</h2>
            <Zap size={16} className="text-amber-400" />
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Rank</th>
                    <th className="text-left px-5 py-3">Seller</th>
                    <th className="text-left px-5 py-3">Avg Response Time</th>
                    <th className="text-left px-5 py-3">Responses</th>
                    <th className="text-left px-5 py-3">Speed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.topResponders || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-body-sm text-navy-400">
                        No response data available
                      </td>
                    </tr>
                  ) : (
                    (data?.topResponders || []).map((resp, i) => {
                      const maxTime = data?.topResponders?.[data.topResponders.length - 1]?.avgResponseTime || 1;
                      const speedPct = Math.max(100 - (resp.avgResponseTime / maxTime) * 100, 5);
                      return (
                        <tr key={resp.sellerId} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                          <td className="px-5 py-3">
                            <span className={cn(
                              "inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold",
                              i === 0 && "bg-amber-100 dark:bg-amber-900/30 text-amber-600",
                              i === 1 && "bg-navy-200 dark:bg-navy-700 text-navy-600 dark:text-navy-300",
                              i === 2 && "bg-orange-100 dark:bg-orange-900/30 text-orange-600",
                              i > 2 && "bg-navy-100 dark:bg-navy-800 text-navy-500"
                            )}>
                              {i + 1}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                              {resp.sellerName}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                              {resp.avgResponseTimeFormatted}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 tabular-nums">
                              {resp.responseCount}
                            </span>
                          </td>
                          <td className="px-5 py-3 w-40">
                            <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${speedPct}%` }}
                                transition={{ duration: 0.5, delay: i * 0.05 }}
                                className="h-full rounded-full bg-emerald-500"
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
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

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Users,
  Eye,
  Clock,
  Monitor,
  Smartphone,
  Tablet,
  MapPin,
  Globe,
  Zap,
  RefreshCw,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Wifi,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
  hoverLift,
} from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface RealtimeData {
  activeVisitors: number;
  activeSessions: number;
  todayStats: {
    visitors: number;
    sessions: number;
    signups: number;
    listings: number;
    pageViews: number;
    searches: number;
  };
  yesterdayComparison: Record<
    string,
    { value: number; changePercent: number }
  >;
  topPagesNow: Array<{ url: string; activeVisitors: number }>;
  topSearchesToday: Array<{ query: string; count: number }>;
  recentActivity: Array<{
    type: string;
    description: string;
    timestamp: string;
    userId?: string;
    visitorId: string;
  }>;
}

interface ActiveSession {
  visitorId: string;
  userId?: string;
  currentPage: string;
  duration: string;
  device: string;
  city: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function relativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const DEVICE_ICONS: Record<string, typeof Monitor> = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
};

const EVENT_COLORS: Record<string, string> = {
  listing_created: "bg-emerald-500",
  listing_viewed: "bg-sky-500",
  signup_completed: "bg-violet-500",
  login_success: "bg-accent-500",
  chat_message_sent: "bg-pink-500",
  deal_completed: "bg-amber-500",
  phone_revealed: "bg-teal-500",
  search_performed: "bg-indigo-500",
  listing_favorited: "bg-rose-500",
  listing_shared: "bg-cyan-500",
  whatsapp_clicked: "bg-green-500",
  feedback_submitted: "bg-yellow-500",
  page_view: "bg-navy-400",
};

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

// ─── Indian Cities data (top metros for the map table) ──────────────────────

const INDIAN_CITIES = [
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Delhi", lat: 28.7041, lng: 77.1025 },
  { name: "Bangalore", lat: 12.9716, lng: 77.5946 },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
  { name: "Lucknow", lat: 26.8467, lng: 80.9462 },
];

// ─── Component ──────────────────────────────────────────────────────────────

export default function RealtimeAnalyticsPage() {
  const [data, setData] = useState<RealtimeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isPolling, setIsPolling] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/analytics/realtime`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        setLastUpdated(new Date());
      }
    } catch {
      toast.error("Failed to load realtime data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (isPolling) {
      intervalRef.current = setInterval(fetchData, 5000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPolling, fetchData]);

  // Derive active sessions from recent activity
  const activeSessions: ActiveSession[] = (data?.recentActivity || [])
    .reduce((acc: ActiveSession[], event) => {
      if (!acc.find((s) => s.visitorId === event.visitorId)) {
        acc.push({
          visitorId: event.visitorId,
          userId: event.userId,
          currentPage: event.type === "page_view" ? "Browsing" : event.description,
          duration: relativeTime(event.timestamp),
          device: "mobile",
          city: "Unknown",
        });
      }
      return acc;
    }, [])
    .slice(0, 20);

  // City visitor data - use API data if available, otherwise show empty state
  const cityVisitors: Array<{ name: string; lat: number; lng: number; visitors: number }> =
    (data as any)?.topCities
      ? (data as any).topCities.map((c: { city: string; visitors: number }) => {
          const match = INDIAN_CITIES.find((ic) => ic.name.toLowerCase() === c.city.toLowerCase());
          return {
            name: c.city,
            lat: match?.lat ?? 0,
            lng: match?.lng ?? 0,
            visitors: c.visitors,
          };
        })
      : [];

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Real-Time Analytics</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Live visitor activity on GharSetu
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-caption text-navy-400 tabular-nums">
              Updated {relativeTime(lastUpdated.toISOString())}
            </span>
          )}
          <button
            onClick={() => setIsPolling(!isPolling)}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
              isPolling
                ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                : "bg-navy-100 dark:bg-navy-800 text-navy-500"
            )}
          >
            <Wifi size={14} />
            {isPolling ? "Live" : "Paused"}
          </button>
          <button
            onClick={fetchData}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Live Visitor Count - Hero */}
      <motion.div
        variants={staggerItem}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-accent-600 to-accent-800 dark:from-accent-700 dark:to-accent-900 p-8 text-white shadow-lg"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-accent-200 text-body-sm font-medium uppercase tracking-wider">
              Active Visitors Right Now
            </p>
            {loading ? (
              <Skeleton className="h-16 w-32 mt-2 bg-white/20" />
            ) : (
              <div className="flex items-baseline gap-3 mt-2">
                <span className="font-display text-6xl tabular-nums">
                  {data?.activeVisitors.toLocaleString("en-IN") || "0"}
                </span>
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
                </span>
              </div>
            )}
            <p className="text-accent-200 text-body-sm mt-2">
              {data?.activeSessions || 0} active sessions
            </p>
          </div>
          <div className="hidden sm:block">
            <Activity size={80} className="text-white/10" />
          </div>
        </div>
      </motion.div>

      {/* Today Stats */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-6 gap-4"
        >
          {[
            { label: "Visitors Today", key: "visitors", icon: Users, color: "accent" },
            { label: "Sessions", key: "sessions", icon: Activity, color: "violet" },
            { label: "Page Views", key: "pageViews", icon: Eye, color: "sky" },
            { label: "Signups", key: "signups", icon: Users, color: "emerald" },
            { label: "Listings", key: "listings", icon: Zap, color: "amber" },
            { label: "Searches", key: "searches", icon: Globe, color: "indigo" },
          ].map((stat) => {
            const value = (data?.todayStats as any)?.[stat.key] || 0;
            const comparison = (data?.yesterdayComparison as any)?.[stat.key];
            const changePercent = comparison?.changePercent ?? 0;
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.key}
                variants={staggerItem}
                className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} className="text-navy-400" />
                  <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    {stat.label}
                  </span>
                </div>
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {value.toLocaleString("en-IN")}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  {changePercent > 0 ? (
                    <ArrowUpRight size={12} className="text-emerald-500" />
                  ) : changePercent < 0 ? (
                    <ArrowDownRight size={12} className="text-rose-500" />
                  ) : (
                    <Minus size={12} className="text-navy-400" />
                  )}
                  <span
                    className={cn(
                      "text-[10px] font-semibold",
                      changePercent > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : changePercent < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-navy-400"
                    )}
                  >
                    {changePercent > 0 ? "+" : ""}{changePercent}%
                  </span>
                  <span className="text-[10px] text-navy-400">vs yesterday</span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Pages Right Now */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Active Pages Now</h2>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800">
              {(data?.topPagesNow || []).length === 0 && (
                <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                  No active pages
                </div>
              )}
              {(data?.topPagesNow || []).map((page, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-5 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors"
                >
                  <span className="text-body-sm text-navy-700 dark:text-navy-300 truncate max-w-[70%]">
                    {page.url}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                      </span>
                      <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {page.activeVisitors}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Visitor Locations (India cities table) */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Visitor Locations</h2>
            <MapPin size={16} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[360px] overflow-y-auto">
              {cityVisitors.length === 0 && (
                <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                  City data available in Traffic analytics
                </div>
              )}
              {cityVisitors.map((city, i) => {
                const maxV = cityVisitors[0]?.visitors || 1;
                const pct = Math.max((city.visitors / maxV) * 100, 4);
                return (
                  <div key={city.name} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-body-sm font-bold text-navy-400 w-5">{i + 1}</span>
                        <MapPin size={12} className="text-accent-500" />
                        <span className="text-body-sm text-navy-700 dark:text-navy-300">{city.name}</span>
                      </div>
                      <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {city.visitors}
                      </span>
                    </div>
                    <div className="h-1.5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden ml-7">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, delay: i * 0.05 }}
                        className="h-full rounded-full bg-accent-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Active Sessions Table */}
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Active Sessions</h2>
            <button
              onClick={() => exportCSV(activeSessions, "active-sessions")}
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
                    <th className="text-left px-5 py-3">Visitor</th>
                    <th className="text-left px-5 py-3">Current Activity</th>
                    <th className="text-left px-5 py-3">Last Seen</th>
                    <th className="text-left px-5 py-3">Device</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {activeSessions.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-body-sm text-navy-400">
                        No active sessions
                      </td>
                    </tr>
                  )}
                  {activeSessions.map((session, i) => {
                    const DeviceIcon = DEVICE_ICONS[session.device] || Monitor;
                    return (
                      <tr
                        key={i}
                        className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-accent-100 dark:bg-accent-900/30 flex items-center justify-center">
                              <span className="text-[10px] font-bold text-accent-600 dark:text-accent-400">
                                {session.userId ? "U" : "V"}
                              </span>
                            </div>
                            <span className="text-body-sm text-navy-700 dark:text-navy-300 font-mono text-[11px]">
                              {session.visitorId.slice(0, 10)}...
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400">
                          {session.currentPage}
                        </td>
                        <td className="px-5 py-3 text-caption text-navy-400 tabular-nums">
                          {session.duration}
                        </td>
                        <td className="px-5 py-3">
                          <DeviceIcon size={14} className="text-navy-400" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* Live Event Stream */}
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">Live Event Stream</h2>
              {isPolling && (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              )}
            </div>
            <span className="text-caption text-navy-400">
              {data?.recentActivity?.length || 0} events
            </span>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-y-auto max-h-[400px] divide-y divide-navy-100 dark:divide-navy-800">
              {(data?.recentActivity || []).length === 0 && (
                <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                  No recent events
                </div>
              )}
              <AnimatePresence initial={false}>
                {(data?.recentActivity || []).map((event, i) => (
                  <motion.div
                    key={`${event.timestamp}-${i}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.03 }}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors"
                  >
                    <div
                      className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        EVENT_COLORS[event.type] || "bg-navy-400"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-body-sm text-navy-700 dark:text-navy-300">
                        {event.description}
                      </span>
                      <span className="text-[10px] text-navy-400 ml-2">
                        by {event.visitorId.slice(0, 8)}
                      </span>
                    </div>
                    <span className="text-[10px] text-navy-400 tabular-nums shrink-0">
                      {relativeTime(event.timestamp)}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

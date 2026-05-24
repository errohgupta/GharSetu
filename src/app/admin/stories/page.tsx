"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  Plus,
  Trash2,
  Clock,
  Users,
  TrendingUp,
  BarChart3,
  Zap,
  ImageIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

interface StoryAnalytics {
  overview: {
    activeStories: number;
    totalCreated: { day: number; week: number; month: number };
    totalViews: { day: number; week: number; month: number };
    deletedToday: number;
    uniqueCreators7d: number;
    avgViewsPerStory: number;
    avgTimeToFirstView: number;
  };
  topCreators: { _id: string; name: string; count: number }[];
  dailyTrend: { _id: string; created: number }[];
  dailyViewsTrend: { _id: string; views: number }[];
  activeStoriesList: {
    id: string;
    userId: string;
    userName: string;
    text?: string;
    listingTitle?: string;
    viewCount: number;
    uniqueViewers: number;
    expiresAt: string;
    createdAt: string;
    hoursLeft: number;
  }[];
  recentLogs: {
    id: string;
    action: string;
    storyId: string;
    storyUserName: string;
    actorUserName?: string;
    storyText?: string;
    storyListingTitle?: string;
    viewerCount?: number;
    uniqueViewers?: number;
    storyAgeSeconds?: number;
    timeToFirstView?: number;
    createdAt: string;
  }[];
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

function formatTimeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const ACTION_STYLES: Record<string, { bg: string; text: string; icon: any; label: string }> = {
  created: { bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-400", icon: Plus, label: "Created" },
  viewed: { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-400", icon: Eye, label: "Viewed" },
  deleted: { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-400", icon: Trash2, label: "Deleted" },
  expired: { bg: "bg-gray-100 dark:bg-gray-800", text: "text-gray-700 dark:text-gray-400", icon: Clock, label: "Expired" },
  link_clicked: { bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-700 dark:text-amber-400", icon: TrendingUp, label: "Link Click" },
};

export default function AdminStoriesPage() {
  const [data, setData] = useState<StoryAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "active" | "logs">("overview");

  useEffect(() => {
    fetch(`${BASE_PATH}/api/admin/stories`, { credentials: "include" })
      .then(r => r.json())
      .then(res => setData(res.data || res))
      .catch(() => toast.error("Failed to load story analytics"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-navy-200 dark:bg-navy-800 rounded animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-white dark:bg-navy-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-navy-500">Failed to load data</p>;

  const { overview } = data;
  const maxTrend = Math.max(...data.dailyTrend.map(d => d.created), 1);
  const maxViewTrend = Math.max(...data.dailyViewsTrend.map(d => d.views), 1);

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-6">
      {/* Page header */}
      <motion.div variants={fadeInUp} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-[#c9954c]" />
            Stories Analytics
          </h1>
          <p className="text-sm text-navy-500 dark:text-navy-400 mt-1">
            12-hour stories &middot; Max 2 per user &middot; Auto-deleted after expiry
          </p>
        </div>
      </motion.div>

      {/* KPI Cards */}
      <motion.div variants={staggerItem} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active Now", value: overview.activeStories, icon: Zap, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
          { label: "Created (7d)", value: overview.totalCreated.week, icon: Plus, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20" },
          { label: "Views (7d)", value: overview.totalViews.week, icon: Eye, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-900/20" },
          { label: "Avg Views/Story", value: overview.avgViewsPerStory, icon: BarChart3, color: "text-[#c9954c]", bg: "bg-amber-50 dark:bg-amber-900/20" },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-navy-900 rounded-2xl p-4 border border-navy-100 dark:border-navy-800 shadow-sm">
            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center mb-3", card.bg)}>
              <card.icon className={cn("w-4.5 h-4.5", card.color)} />
            </div>
            <p className="text-2xl font-bold text-navy-900 dark:text-white">{card.value}</p>
            <p className="text-xs text-navy-500 dark:text-navy-400 mt-0.5">{card.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Secondary stats */}
      <motion.div variants={staggerItem} className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Created Today", value: overview.totalCreated.day },
          { label: "Views Today", value: overview.totalViews.day },
          { label: "Deleted Today", value: overview.deletedToday },
          { label: "Unique Creators (7d)", value: overview.uniqueCreators7d },
          { label: "Avg Time to 1st View", value: overview.avgTimeToFirstView > 0 ? formatDuration(overview.avgTimeToFirstView) : "—" },
        ].map(stat => (
          <div key={stat.label} className="bg-white dark:bg-navy-900 rounded-xl p-3 border border-navy-100 dark:border-navy-800">
            <p className="text-lg font-bold text-navy-900 dark:text-white">{stat.value}</p>
            <p className="text-[11px] text-navy-500 dark:text-navy-400">{stat.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 bg-navy-100 dark:bg-navy-800 rounded-xl p-1 w-fit">
        {(["overview", "active", "logs"] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              tab === t
                ? "bg-white dark:bg-navy-700 text-navy-900 dark:text-white shadow-sm"
                : "text-navy-500 dark:text-navy-400 hover:text-navy-700"
            )}
          >
            {t === "overview" ? "Trends" : t === "active" ? `Active (${overview.activeStories})` : "Activity Log"}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "overview" && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Creation trend */}
          <motion.div variants={staggerItem} className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-navy-100 dark:border-navy-800">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-4">Stories Created (7d)</h3>
            <div className="flex items-end gap-2 h-32">
              {data.dailyTrend.map(d => (
                <div key={d._id} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-navy-500 font-medium">{d.created}</span>
                  <div
                    className="w-full bg-gradient-to-t from-[#c9954c] to-[#e5b87a] rounded-t-md transition-all"
                    style={{ height: `${(d.created / maxTrend) * 100}%`, minHeight: d.created > 0 ? 4 : 0 }}
                  />
                  <span className="text-[9px] text-navy-400">{d._id.slice(5)}</span>
                </div>
              ))}
              {data.dailyTrend.length === 0 && (
                <p className="text-sm text-navy-400 m-auto">No data yet</p>
              )}
            </div>
          </motion.div>

          {/* Views trend */}
          <motion.div variants={staggerItem} className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-navy-100 dark:border-navy-800">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-4">Story Views (7d)</h3>
            <div className="flex items-end gap-2 h-32">
              {data.dailyViewsTrend.map(d => (
                <div key={d._id} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-navy-500 font-medium">{d.views}</span>
                  <div
                    className="w-full bg-gradient-to-t from-blue-500 to-blue-300 rounded-t-md transition-all"
                    style={{ height: `${(d.views / maxViewTrend) * 100}%`, minHeight: d.views > 0 ? 4 : 0 }}
                  />
                  <span className="text-[9px] text-navy-400">{d._id.slice(5)}</span>
                </div>
              ))}
              {data.dailyViewsTrend.length === 0 && (
                <p className="text-sm text-navy-400 m-auto">No data yet</p>
              )}
            </div>
          </motion.div>

          {/* Top creators */}
          <motion.div variants={staggerItem} className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-navy-100 dark:border-navy-800">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#c9954c]" />
              Top Story Creators (7d)
            </h3>
            {data.topCreators.length === 0 ? (
              <p className="text-sm text-navy-400">No creators yet</p>
            ) : (
              <div className="space-y-2">
                {data.topCreators.map((c, i) => (
                  <div key={c._id} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-navy-400 w-5">{i + 1}</span>
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#c9954c] to-[#9e3a3a] flex items-center justify-center text-[10px] font-bold text-white">
                      {c.name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <span className="text-sm text-navy-900 dark:text-white flex-1 truncate">{c.name}</span>
                    <span className="text-xs font-semibold text-[#c9954c]">{c.count} stories</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Monthly stats */}
          <motion.div variants={staggerItem} className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-navy-100 dark:border-navy-800">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#c9954c]" />
              30-Day Summary
            </h3>
            <div className="space-y-3">
              {[
                { label: "Stories Created", value: overview.totalCreated.month },
                { label: "Total Views", value: overview.totalViews.month },
                { label: "Avg Views per Story", value: overview.avgViewsPerStory },
                { label: "Unique Creators", value: overview.uniqueCreators7d },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-navy-50 dark:border-navy-800 last:border-0">
                  <span className="text-sm text-navy-600 dark:text-navy-300">{row.label}</span>
                  <span className="text-sm font-bold text-navy-900 dark:text-white">{row.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {tab === "active" && (
        <motion.div variants={staggerItem} className="bg-white dark:bg-navy-900 rounded-2xl border border-navy-100 dark:border-navy-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy-50 dark:bg-navy-800/50 text-left">
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">User</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Content</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300 text-center">Views</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300 text-center">Unique</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Created</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Expires In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {data.activeStoriesList.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-navy-400">No active stories</td></tr>
                ) : data.activeStoriesList.map(s => (
                  <tr key={s.id} className="hover:bg-navy-50 dark:hover:bg-navy-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#c9954c] to-[#9e3a3a] flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                          {s.userName?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                        <span className="text-navy-900 dark:text-white font-medium truncate max-w-[120px]">{s.userName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-navy-600 dark:text-navy-300 truncate max-w-[180px] block">
                        {s.listingTitle ? `📦 ${s.listingTitle}` : s.text || "Photo story"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-navy-900 dark:text-white">{s.viewCount}</td>
                    <td className="px-4 py-3 text-center text-navy-600 dark:text-navy-300">{s.uniqueViewers}</td>
                    <td className="px-4 py-3 text-navy-500 dark:text-navy-400 text-xs">{formatTimeAgo(s.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "text-xs font-medium px-2 py-1 rounded-full",
                        s.hoursLeft < 2
                          ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
                          : s.hoursLeft < 6
                          ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                          : "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                      )}>
                        {s.hoursLeft}h left
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {tab === "logs" && (
        <motion.div variants={staggerItem} className="bg-white dark:bg-navy-900 rounded-2xl border border-navy-100 dark:border-navy-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy-50 dark:bg-navy-800/50 text-left">
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Action</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Story Owner</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Actor</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Details</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300 text-center">Views</th>
                  <th className="px-4 py-3 font-semibold text-navy-700 dark:text-navy-300">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {data.recentLogs.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-navy-400">No activity yet — logs will appear as stories are created and viewed</td></tr>
                ) : data.recentLogs.map(log => {
                  const style = ACTION_STYLES[log.action] || ACTION_STYLES.created;
                  const Icon = style.icon;
                  return (
                    <tr key={log.id} className="hover:bg-navy-50 dark:hover:bg-navy-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full", style.bg, style.text)}>
                          <Icon className="w-3 h-3" />
                          {style.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-navy-900 dark:text-white font-medium">{log.storyUserName}</td>
                      <td className="px-4 py-3 text-navy-600 dark:text-navy-300">
                        {log.action === "viewed" ? log.actorUserName : "—"}
                      </td>
                      <td className="px-4 py-3 text-navy-500 dark:text-navy-400 text-xs max-w-[200px] truncate">
                        {log.storyListingTitle ? `📦 ${log.storyListingTitle}` : log.storyText || "—"}
                        {log.timeToFirstView != null && (
                          <span className="ml-2 text-emerald-500 font-medium">1st view: {formatDuration(log.timeToFirstView)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center text-navy-600 dark:text-navy-300">
                        {log.viewerCount != null ? `${log.viewerCount} (${log.uniqueViewers} unique)` : "—"}
                      </td>
                      <td className="px-4 py-3 text-navy-400 text-xs whitespace-nowrap">{formatTimeAgo(log.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Mic,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  Users,
  MousePointerClick,
  BarChart3,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import { fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

interface VoiceStats {
  total: number;
  success: number;
  failed: number;
  successRate: number;
  avgDuration: number;
  avgConfidence: number;
  languageSplit: { en: number; hi: number };
  uniqueUsers: number;
}

interface VoiceLog {
  _id: string;
  userId?: string;
  transcript: string;
  confidence: number;
  languageRequested: string;
  duration: number;
  status: string;
  errorType?: string;
  searchExecuted: boolean;
  searchResultCount?: number;
  resultClicked: boolean;
  device: { type?: string; os?: string; browser?: string };
  createdAt: string;
}

interface TopSearch {
  transcript: string;
  count: number;
  avgConfidence: number;
  successRate: number;
}

interface FailureEntry {
  errorType: string;
  count: number;
  percentage: number;
  commonDevice: string;
}

export default function VoiceAnalyticsPage() {
  const [period, setPeriod] = useState<"today" | "week" | "month">("week");
  const [stats, setStats] = useState<VoiceStats | null>(null);
  const [logs, setLogs] = useState<VoiceLog[]>([]);
  const [topSearches, setTopSearches] = useState<TopSearch[]>([]);
  const [failures, setFailures] = useState<FailureEntry[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [langFilter, setLangFilter] = useState("");

  useEffect(() => {
    // Fetch all data in parallel
    Promise.all([
      fetch(`${BASE}/api/admin/voice-analytics?type=stats&period=${period}`).then((r) => r.json()),
      fetch(`${BASE}/api/admin/voice-analytics?type=logs&period=${period}&limit=30${statusFilter ? `&status=${statusFilter}` : ""}${langFilter ? `&language=${langFilter}` : ""}`).then((r) => r.json()),
      fetch(`${BASE}/api/admin/voice-analytics?type=top-searches&period=${period}&limit=10`).then((r) => r.json()),
      fetch(`${BASE}/api/admin/voice-analytics?type=failures&period=${period}`).then((r) => r.json()),
    ]).then(([statsData, logsData, topData, failData]) => {
      setStats(statsData);
      setLogs(logsData.logs || []);
      setTopSearches(topData || []);
      setFailures(failData || []);
    }).catch((err) => { console.error("[GharSetu] Operation failed:", err?.message); toast.error("Failed to load voice analytics"); });
  }, [period, statusFilter, langFilter]);

  const STATUS_COLORS: Record<string, string> = {
    success: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400",
    error: "text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-400",
    timeout: "text-amber-600 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400",
    no_speech: "text-orange-600 bg-orange-50 dark:bg-orange-900/30 dark:text-orange-400",
    cancelled: "text-navy-500 bg-navy-50 dark:bg-navy-800 dark:text-navy-400",
    denied: "text-red-700 bg-red-50 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Voice Search Analytics</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Voice recognition usage, accuracy, and language insights
          </p>
        </div>
        <div className="flex items-center gap-1 bg-navy-100 dark:bg-navy-800 rounded-xl p-1">
          {(["today", "week", "month"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors capitalize",
                period === p
                  ? "bg-white dark:bg-navy-700 text-navy-900 dark:text-navy-100 shadow-sm"
                  : "text-navy-500 hover:text-navy-700 dark:hover:text-navy-300"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/40 flex items-center justify-center">
                <Mic size={20} className="text-accent-600 dark:text-accent-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.total}</p>
                <p className="text-caption text-navy-500">Total Searches</p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center">
                <CheckCircle2 size={20} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.successRate}%</p>
                <p className="text-caption text-navy-500">Success Rate</p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-900/40 flex items-center justify-center">
                <Clock size={20} className="text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.avgDuration}s</p>
                <p className="text-caption text-navy-500">Avg Duration</p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-900/40 flex items-center justify-center">
                <Users size={20} className="text-sky-600 dark:text-sky-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.uniqueUsers}</p>
                <p className="text-caption text-navy-500">Unique Users</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Language & Confidence Row */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="card p-5">
            <h3 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-3">Language Split</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-body-sm text-navy-600 dark:text-navy-400">English</span>
                <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                  {stats.total > 0 ? Math.round((stats.languageSplit.en / stats.total) * 100) : 0}%
                </span>
              </div>
              <div className="w-full h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-500 rounded-full"
                  style={{ width: `${stats.total > 0 ? (stats.languageSplit.en / stats.total) * 100 : 0}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-body-sm text-navy-600 dark:text-navy-400">Hindi</span>
                <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                  {stats.total > 0 ? Math.round((stats.languageSplit.hi / stats.total) * 100) : 0}%
                </span>
              </div>
              <div className="w-full h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-500 rounded-full"
                  style={{ width: `${stats.total > 0 ? (stats.languageSplit.hi / stats.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-3">Accuracy</h3>
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-navy-100 dark:text-navy-800"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                  />
                  <path
                    className="text-emerald-500"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray={`${stats.avgConfidence * 100}, 100`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-body-sm font-bold text-navy-900 dark:text-navy-100">
                    {Math.round(stats.avgConfidence * 100)}%
                  </span>
                </div>
              </div>
              <div>
                <p className="text-body-sm text-navy-600 dark:text-navy-400">Avg Confidence</p>
                <p className="text-caption text-navy-400 mt-1">
                  {stats.success} successful / {stats.failed} failed
                </p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-3">Summary</h3>
            <div className="space-y-2 text-body-sm">
              <div className="flex justify-between">
                <span className="text-navy-500">Success</span>
                <span className="font-medium text-emerald-600">{stats.success}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-navy-500">Failed</span>
                <span className="font-medium text-red-600">{stats.failed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-navy-500">English</span>
                <span className="font-medium text-navy-900 dark:text-navy-100">{stats.languageSplit.en}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-navy-500">Hindi</span>
                <span className="font-medium text-navy-900 dark:text-navy-100">{stats.languageSplit.hi}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Search Transcripts Log */}
        <div className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Search Transcripts</h2>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-caption rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-2 py-1 text-navy-700 dark:text-navy-300"
              >
                <option value="">All Status</option>
                <option value="success">Success</option>
                <option value="error">Error</option>
                <option value="timeout">Timeout</option>
                <option value="no_speech">No Speech</option>
                <option value="denied">Denied</option>
              </select>
              <select
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value)}
                className="text-caption rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-2 py-1 text-navy-700 dark:text-navy-300"
              >
                <option value="">All Languages</option>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </div>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[500px] overflow-y-auto">
            {logs.map((log) => (
              <div key={log._id} className="px-5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-caption text-navy-400">{formatDate(log.createdAt)}</span>
                      <span className="text-caption text-navy-400">
                        {log.languageRequested?.includes("hi") ? "Hindi" : "English"}
                      </span>
                      <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded", STATUS_COLORS[log.status] || "")}>
                        {log.status}
                      </span>
                    </div>
                    {log.transcript ? (
                      <p className="text-body-sm text-navy-900 dark:text-navy-100 font-medium">
                        &ldquo;{log.transcript}&rdquo;
                      </p>
                    ) : (
                      <p className="text-body-sm text-navy-400 italic">No transcript</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-navy-400">
                      {log.status === "success" && (
                        <span>Confidence: {Math.round(log.confidence * 100)}%</span>
                      )}
                      <span>Duration: {(log.duration / 1000).toFixed(1)}s</span>
                      {log.searchResultCount !== undefined && (
                        <span>Results: {log.searchResultCount}</span>
                      )}
                      {log.resultClicked && (
                        <span className="text-emerald-500">Clicked</span>
                      )}
                      {log.device?.browser && (
                        <span>{log.device.os} {log.device.browser}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <div className="px-5 py-8 text-center text-body-sm text-navy-400">
                No voice search logs yet
              </div>
            )}
          </div>
        </div>

        {/* Top Searches */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Searches</h2>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800">
            {topSearches.map((search, i) => (
              <div key={i} className="px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-body-sm font-bold text-navy-400 w-5">{i + 1}</span>
                  <span className="text-body-sm text-navy-700 dark:text-navy-300">
                    &ldquo;{search.transcript}&rdquo;
                  </span>
                </div>
                <div className="flex items-center gap-3 text-caption text-navy-500">
                  <span>{search.count}x</span>
                  <span className="text-emerald-600">{search.successRate}%</span>
                </div>
              </div>
            ))}
            {topSearches.length === 0 && (
              <div className="px-5 py-8 text-center text-body-sm text-navy-400">No data yet</div>
            )}
          </div>
        </div>

        {/* Failure Analysis */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Failure Analysis</h2>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800">
            {failures.map((f, i) => (
              <div key={i} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                    {f.errorType}
                  </span>
                  <p className="text-[10px] text-navy-400">{f.commonDevice}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">{f.count}</span>
                  <span className="text-caption text-navy-500">{f.percentage}%</span>
                </div>
              </div>
            ))}
            {failures.length === 0 && (
              <div className="px-5 py-8 text-center text-body-sm text-navy-400">No failures</div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

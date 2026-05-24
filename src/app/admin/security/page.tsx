"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  ShieldAlert,
  AlertTriangle,
  Monitor,
  Globe,
  Users,
  Lock,
  Eye,
  Clock,
  RefreshCw,
  Ban,
  Fingerprint,
  Zap,
  MapPin,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

interface SecurityData {
  summary: {
    failedLogins24h: number;
    suspiciousIPs: number;
    blockedUsers: number;
    bruteForceActive: number;
    fraudFlags: number;
  };
  failedLogins: Array<{
    id: string;
    ipAddress: string;
    userId: string;
    browserName?: string;
    osName?: string;
    deviceType?: string;
    ipCity?: string;
    createdAt: string;
  }>;
  multiAccountIPs: Array<{
    ip: string;
    accountCount: number;
    accounts: Array<{ userId: string; display: string }>;
    lastSeen: string;
  }>;
  bruteForce: Array<{
    ip: string;
    attempts: number;
    targetEmails: string[];
    lastAttempt: string;
    severity: string;
  }>;
  suspiciousActivity: Array<{
    type: string;
    message: string;
    userId: string;
    createdAt: string;
    severity: string;
  }>;
}

export default function SecurityDashboard() {
  const [data, setData] = useState<SecurityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/admin/security/alerts`);
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (err) {
      console.error("[GharSetu] Security fetch failed:", err);
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const summary = data?.summary || {
    failedLogins24h: 0,
    suspiciousIPs: 0,
    blockedUsers: 0,
    bruteForceActive: 0,
    fraudFlags: 0,
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Security Dashboard</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Monitor suspicious activity, failed logins, and fraud signals
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-micro text-navy-400">
            Auto-refresh 30s &middot; Last: {lastRefresh.toLocaleTimeString()}
          </span>
          <button
            onClick={fetchData}
            className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800 text-navy-500 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {[
          { icon: Lock, color: "text-rose-500", value: summary.failedLogins24h, label: "Failed Logins (24h)" },
          { icon: Globe, color: "text-amber-500", value: summary.suspiciousIPs, label: "Suspicious IPs" },
          { icon: Ban, color: "text-red-600", value: summary.blockedUsers, label: "Blocked Users" },
          { icon: Zap, color: "text-orange-500", value: summary.bruteForceActive, label: "Brute Force Active" },
          { icon: AlertTriangle, color: "text-purple-500", value: summary.fraudFlags, label: "Fraud Flags" },
        ].map(({ icon: Icon, color, value, label }) => (
          <motion.div key={label} variants={staggerItem} className="card p-4 text-center">
            <Icon size={20} className={cn("mx-auto mb-2", color)} />
            <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{value}</p>
            <p className="text-caption text-navy-500">{label}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Failed Login Attempts */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Lock size={16} className="text-rose-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Failed Login Attempts</h2>
            <Badge variant="danger" size="sm" className="ml-auto">{data?.failedLogins?.length || 0}</Badge>
          </div>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                  <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">IP</th>
                  <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Email</th>
                  <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Device</th>
                  <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">City</th>
                  <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50 dark:divide-navy-800">
                {(!data?.failedLogins || data.failedLogins.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-body-sm text-navy-400">
                      No failed logins in the last 24 hours
                    </td>
                  </tr>
                )}
                {data?.failedLogins?.map((log) => (
                  <tr key={log.id} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20">
                    <td className="px-4 py-2.5 text-body-sm font-mono text-navy-600 dark:text-navy-400">{log.ipAddress}</td>
                    <td className="px-4 py-2.5 text-body-sm text-navy-700 dark:text-navy-300">{log.userId?.slice(0, 12) || "-"}</td>
                    <td className="px-4 py-2.5 text-caption text-navy-500">
                      {log.browserName || "-"} &middot; {log.osName || "-"} &middot; {log.deviceType || "-"}
                    </td>
                    <td className="px-4 py-2.5 text-caption text-navy-500">{log.ipCity || "-"}</td>
                    <td className="px-4 py-2.5 text-caption text-navy-400">{formatDate(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Multi-Account Detection */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Users size={16} className="text-amber-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Multi-Account IPs</h2>
            <Badge variant="warning" size="sm" className="ml-auto">{data?.multiAccountIPs?.length || 0}</Badge>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-96 overflow-y-auto">
            {(!data?.multiAccountIPs || data.multiAccountIPs.length === 0) && (
              <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                No IPs with 3+ registrations detected
              </div>
            )}
            {data?.multiAccountIPs?.map((entry) => (
              <div key={entry.ip} className="px-5 py-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-body-sm font-mono text-navy-700 dark:text-navy-300">{entry.ip}</span>
                  <Badge
                    variant={entry.accountCount >= 5 ? "danger" : "warning"}
                    size="sm"
                  >
                    {entry.accountCount} accounts
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {entry.accounts.map((acc) => (
                    <span
                      key={acc.userId}
                      className="text-micro bg-navy-100 dark:bg-navy-800 px-2 py-0.5 rounded-full text-navy-600 dark:text-navy-400"
                    >
                      {acc.display}
                    </span>
                  ))}
                </div>
                <p className="text-micro text-navy-400 mt-1">{formatDate(entry.lastSeen)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Brute Force Detection */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Zap size={16} className="text-orange-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Brute Force Detection</h2>
            <Badge variant={data?.bruteForce?.length ? "danger" : "success"} size="sm" className="ml-auto">
              {data?.bruteForce?.length || 0} active
            </Badge>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-96 overflow-y-auto">
            {(!data?.bruteForce || data.bruteForce.length === 0) && (
              <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                No brute force attempts detected (last 1 hour)
              </div>
            )}
            {data?.bruteForce?.map((bf) => (
              <div key={bf.ip} className="px-5 py-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-body-sm font-mono text-navy-700 dark:text-navy-300">{bf.ip}</span>
                  <Badge
                    variant={bf.severity === "critical" ? "danger" : bf.severity === "high" ? "danger" : "warning"}
                    size="sm"
                  >
                    {bf.attempts} attempts/hr
                  </Badge>
                </div>
                <p className="text-caption text-navy-500">
                  Targeting: {bf.targetEmails.slice(0, 3).join(", ")}
                  {bf.targetEmails.length > 3 && ` +${bf.targetEmails.length - 3} more`}
                </p>
                <p className="text-micro text-navy-400 mt-0.5">{formatDate(bf.lastAttempt)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Suspicious Activity Feed */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Eye size={16} className="text-purple-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Suspicious Activity</h2>
            <Badge variant="default" size="sm" className="ml-auto">{data?.suspiciousActivity?.length || 0}</Badge>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-96 overflow-y-auto">
            {(!data?.suspiciousActivity || data.suspiciousActivity.length === 0) && (
              <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                No suspicious activity detected
              </div>
            )}
            {data?.suspiciousActivity?.map((item, idx) => (
              <div key={idx} className="px-5 py-3 flex items-start gap-3">
                {item.type === "rapid_listing" ? (
                  <Zap size={16} className="shrink-0 mt-0.5 text-amber-500" />
                ) : item.type === "device_switching" ? (
                  <Monitor size={16} className="shrink-0 mt-0.5 text-violet-500" />
                ) : item.type === "impossible_travel" ? (
                  <MapPin size={16} className="shrink-0 mt-0.5 text-red-500" />
                ) : (
                  <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-500" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-body-sm text-navy-700 dark:text-navy-300">{item.message}</p>
                    <Badge
                      variant={item.severity === "high" ? "danger" : "warning"}
                      size="sm"
                    >
                      {item.severity}
                    </Badge>
                  </div>
                  <p className="text-caption text-navy-400 mt-0.5">
                    User: {item.userId?.slice(0, 12)} &middot; {formatDate(item.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

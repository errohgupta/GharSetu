"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Server,
  Database,
  RefreshCw,
  Wifi,
  Clock,
  Activity,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
} from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface HealthData {
  cpu: {
    usage: number;
    cores: number;
    model: string;
  };
  memory: {
    usage: number;
    total: number;
    used: number;
    free: number;
    totalFormatted: string;
    usedFormatted: string;
    freeFormatted: string;
  };
  disk: {
    usage: number;
    totalFormatted: string;
    freeFormatted: string;
  };
  process: {
    pid: number;
    uptime: number;
    uptimeFormatted: string;
    nodeVersion: string;
    platform: string;
    heapUsed: number;
    heapTotal: number;
    rss: number;
    external: number;
    heapUsedFormatted: string;
    heapTotalFormatted: string;
    rssFormatted: string;
  };
  mongodb: {
    state: string;
    host: string;
    name: string;
    activeConnections: number;
    availableConnections: number;
  };
  system: {
    hostname: string;
    osType: string;
    osRelease: string;
    arch: string;
    uptime: number;
    uptimeFormatted: string;
    loadAvg: number[];
  };
}

// ─── Gauge Component ────────────────────────────────────────────────────────

function GaugeChart({
  value,
  label,
  subtitle,
  size = 160,
}: {
  value: number;
  label: string;
  subtitle?: string;
  size?: number;
}) {
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius * 0.75; // 270 degrees
  const strokeDashoffset = circumference - (value / 100) * circumference;
  const color =
    value < 60
      ? "text-emerald-500"
      : value < 80
        ? "text-amber-500"
        : "text-rose-500";
  const bgColor =
    value < 60
      ? "text-emerald-100 dark:text-emerald-900/30"
      : value < 80
        ? "text-amber-100 dark:text-amber-900/30"
        : "text-rose-100 dark:text-rose-900/30";

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transform -rotate-[135deg]"
        >
          {/* Background arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={12}
            strokeDasharray={`${circumference} ${2 * Math.PI * radius}`}
            strokeLinecap="round"
            className={bgColor}
          />
          {/* Value arc */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={12}
            strokeDasharray={`${circumference} ${2 * Math.PI * radius}`}
            strokeLinecap="round"
            className={color}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={cn(
              "font-display text-3xl tabular-nums",
              value < 60
                ? "text-emerald-600 dark:text-emerald-400"
                : value < 80
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-rose-600 dark:text-rose-400"
            )}
          >
            {value}%
          </span>
        </div>
      </div>
      <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 mt-2">
        {label}
      </p>
      {subtitle && (
        <p className="text-caption text-navy-400 mt-0.5">{subtitle}</p>
      )}
    </div>
  );
}

// ─── Status Badge ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    connected:
      "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    disconnected:
      "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
    connecting:
      "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider",
        colors[status] || colors.disconnected
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          status === "connected"
            ? "bg-emerald-500"
            : status === "connecting"
              ? "bg-amber-500 animate-pulse"
              : "bg-rose-500"
        )}
      />
      {status}
    </span>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function ServerHealthPage() {
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPolling, setIsPolling] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/admin/system/health`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        setLastUpdated(new Date());
      }
    } catch {
      toast.error("Failed to load server health data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (isPolling) {
      intervalRef.current = setInterval(fetchData, 10000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPolling, fetchData]);

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">
            Server Health
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Real-time server and infrastructure monitoring
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-caption text-navy-400 tabular-nums">
              Updated{" "}
              {lastUpdated.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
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

      {/* System Uptime Banner */}
      <motion.div
        variants={staggerItem}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-700 to-navy-900 dark:from-navy-800 dark:to-navy-950 p-6 text-white shadow-lg"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-navy-300 text-body-sm font-medium uppercase tracking-wider">
              System Uptime
            </p>
            {loading ? (
              <Skeleton className="h-10 w-64 mt-2 bg-white/20" />
            ) : (
              <p className="font-display text-3xl mt-2">
                {data?.system.uptimeFormatted || "N/A"}
              </p>
            )}
            <p className="text-navy-300 text-body-sm mt-2">
              Host: {data?.system.hostname || "..."} | {data?.system.osType}{" "}
              {data?.system.arch}
            </p>
          </div>
          <div className="hidden sm:block">
            <Server size={64} className="text-white/10" />
          </div>
        </div>
      </motion.div>

      {/* Gauges Row */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-8 flex flex-col items-center"
            >
              <Skeleton className="h-40 w-40 rounded-full" />
              <Skeleton className="h-4 w-20 mt-4" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-3 gap-6"
        >
          <motion.div
            variants={staggerItem}
            className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-6 flex flex-col items-center"
          >
            <GaugeChart
              value={data?.cpu.usage || 0}
              label="CPU Usage"
              subtitle={`${data?.cpu.cores || 0} cores`}
            />
          </motion.div>
          <motion.div
            variants={staggerItem}
            className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-6 flex flex-col items-center"
          >
            <GaugeChart
              value={data?.memory.usage || 0}
              label="Memory Usage"
              subtitle={`${data?.memory.usedFormatted} / ${data?.memory.totalFormatted}`}
            />
          </motion.div>
          <motion.div
            variants={staggerItem}
            className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-6 flex flex-col items-center"
          >
            <GaugeChart
              value={data?.disk.usage || 0}
              label="Disk Usage"
              subtitle={`${data?.disk.freeFormatted} free`}
            />
          </motion.div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Node.js Process Info */}
        <motion.div
          variants={staggerItem}
          className="card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Activity size={16} className="text-accent-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Node.js Process
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800">
              {[
                { label: "PID", value: data?.process.pid },
                { label: "Node Version", value: data?.process.nodeVersion },
                { label: "Platform", value: data?.process.platform },
                {
                  label: "Process Uptime",
                  value: data?.process.uptimeFormatted,
                },
                { label: "Heap Used", value: data?.process.heapUsedFormatted },
                {
                  label: "Heap Total",
                  value: data?.process.heapTotalFormatted,
                },
                { label: "RSS Memory", value: data?.process.rssFormatted },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <span className="text-body-sm text-navy-500 dark:text-navy-400">
                    {item.label}
                  </span>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* MongoDB Status */}
        <motion.div
          variants={staggerItem}
          className="card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database size={16} className="text-emerald-500" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                MongoDB Status
              </h2>
            </div>
            {data && <StatusBadge status={data.mongodb.state} />}
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800">
              {[
                { label: "Host", value: data?.mongodb.host },
                { label: "Database", value: data?.mongodb.name },
                {
                  label: "Active Connections",
                  value: data?.mongodb.activeConnections,
                },
                {
                  label: "Available Connections",
                  value: data?.mongodb.availableConnections,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <span className="text-body-sm text-navy-500 dark:text-navy-400">
                    {item.label}
                  </span>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* CPU Details */}
        <motion.div
          variants={staggerItem}
          className="card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Cpu size={16} className="text-violet-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              CPU Details
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800">
              {[
                { label: "Model", value: data?.cpu.model },
                { label: "Cores", value: data?.cpu.cores },
                {
                  label: "Load Average (1m)",
                  value: data?.system.loadAvg[0]?.toFixed(2),
                },
                {
                  label: "Load Average (5m)",
                  value: data?.system.loadAvg[1]?.toFixed(2),
                },
                {
                  label: "Load Average (15m)",
                  value: data?.system.loadAvg[2]?.toFixed(2),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <span className="text-body-sm text-navy-500 dark:text-navy-400">
                    {item.label}
                  </span>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums truncate max-w-[60%] text-right">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Memory Breakdown */}
        <motion.div
          variants={staggerItem}
          className="card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Layers size={16} className="text-sky-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Memory Breakdown
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {[
                {
                  label: "System Used",
                  value: data?.memory.usedFormatted || "0",
                  percent: data?.memory.usage || 0,
                  color: "bg-accent-500",
                },
                {
                  label: "Heap Used",
                  value: data?.process.heapUsedFormatted || "0",
                  percent: data
                    ? Math.round(
                        (data.process.heapUsed / data.process.heapTotal) * 100
                      )
                    : 0,
                  color: "bg-violet-500",
                },
                {
                  label: "RSS",
                  value: data?.process.rssFormatted || "0",
                  percent: data
                    ? Math.min(
                        Math.round((data.process.rss / data.memory.total) * 100),
                        100
                      )
                    : 0,
                  color: "bg-sky-500",
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-body-sm text-navy-600 dark:text-navy-400">
                      {item.label}
                    </span>
                    <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                      {item.value} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.percent}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={cn("h-full rounded-full", item.color)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

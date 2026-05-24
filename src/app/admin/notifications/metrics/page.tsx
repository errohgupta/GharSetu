"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Send,
  Eye,
  MousePointer,
  TrendingUp,
  Clock,
  RefreshCw,
  Smartphone,
  Mail,
  MessageSquare,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Overview {
  totalCampaigns: number;
  totalDelivered: number;
  totalRead: number;
  totalClicked: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
}

interface TypeBreakdown {
  type: string;
  campaigns: number;
  recipients: number;
}

interface DailyPerformance {
  date: string;
  sent: number;
  recipients: number;
}

interface HourlyPerformance {
  hour: string;
  count: number;
  recipients: number;
}

interface BestPerforming {
  title: string;
  type: string;
  recipients: number;
  sentAt: string;
}

// ─── Bar Chart Components ───────────────────────────────────────────────────

function VerticalBarChart({
  data,
  labelKey,
  valueKey,
  color = "bg-accent-500",
}: {
  data: any[];
  labelKey: string;
  valueKey: string;
  color?: string;
}) {
  const maxVal = Math.max(...data.map((d) => d[valueKey] || 0), 1);

  return (
    <div className="flex items-end gap-1 h-40">
      {data.map((item, i) => (
        <div
          key={i}
          className="flex-1 flex flex-col items-center gap-1"
          title={`${item[labelKey]}: ${item[valueKey]}`}
        >
          <span className="text-[8px] text-navy-400 tabular-nums">
            {item[valueKey] > 0 ? item[valueKey] : ""}
          </span>
          <motion.div
            initial={{ height: 0 }}
            animate={{
              height: `${Math.max((item[valueKey] / maxVal) * 100, item[valueKey] > 0 ? 4 : 1)}%`,
            }}
            transition={{ duration: 0.5, delay: i * 0.02 }}
            className={cn(
              "w-full rounded-t",
              item[valueKey] === 0
                ? "bg-navy-100 dark:bg-navy-800"
                : color
            )}
          />
          {i % Math.max(Math.floor(data.length / 8), 1) === 0 && (
            <span className="text-[8px] text-navy-400 tabular-nums truncate max-w-full">
              {item[labelKey]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function RateGauge({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-body-sm text-navy-600 dark:text-navy-400">
          {label}
        </span>
        <span className="text-body-sm font-bold text-navy-900 dark:text-navy-100 tabular-nums">
          {value}%
        </span>
      </div>
      <div className="h-3 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn("h-full rounded-full", color)}
        />
      </div>
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function NotificationMetricsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [byType, setByType] = useState<TypeBreakdown[]>([]);
  const [dailyPerformance, setDailyPerformance] = useState<DailyPerformance[]>(
    []
  );
  const [hourlyPerformance, setHourlyPerformance] = useState<
    HourlyPerformance[]
  >([]);
  const [bestPerforming, setBestPerforming] = useState<BestPerforming[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30d");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${BASE}/api/admin/notifications/metrics?range=${range}`
      );
      if (res.ok) {
        const json = await res.json();
        setOverview(json.data.overview);
        setByType(json.data.byType);
        setDailyPerformance(json.data.dailyPerformance);
        setHourlyPerformance(json.data.hourlyPerformance);
        setBestPerforming(json.data.bestPerforming);
      }
    } catch {
      toast.error("Failed to load notification metrics");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const typeIcons: Record<string, typeof Bell> = {
    push: Smartphone,
    email: Mail,
    "in-app": MessageSquare,
  };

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
            Notification Metrics
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Delivery, open, and click-through rates
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-navy-200 dark:border-navy-700 overflow-hidden">
            {["7d", "30d", "90d"].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  "px-3 py-1.5 text-body-sm font-medium transition-colors",
                  range === r
                    ? "bg-accent-600 text-white"
                    : "bg-white dark:bg-navy-800 text-navy-500 hover:bg-navy-50 dark:hover:bg-navy-700"
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            onClick={fetchData}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Big Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5"
            >
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-10 w-24" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {[
            {
              label: "Total Campaigns",
              value: overview?.totalCampaigns || 0,
              icon: Send,
              color: "text-accent-500",
              format: "number",
            },
            {
              label: "Delivery Rate",
              value: overview?.deliveryRate || 0,
              icon: Bell,
              color: "text-emerald-500",
              format: "percent",
            },
            {
              label: "Open Rate",
              value: overview?.openRate || 0,
              icon: Eye,
              color: "text-sky-500",
              format: "percent",
            },
            {
              label: "Click Rate",
              value: overview?.clickRate || 0,
              icon: MousePointer,
              color: "text-violet-500",
              format: "percent",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                variants={staggerItem}
                className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5"
              >
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center",
                      stat.color === "text-accent-500"
                        ? "bg-accent-50 dark:bg-accent-900/30"
                        : stat.color === "text-emerald-500"
                          ? "bg-emerald-50 dark:bg-emerald-900/30"
                          : stat.color === "text-sky-500"
                            ? "bg-sky-50 dark:bg-sky-900/30"
                            : "bg-violet-50 dark:bg-violet-900/30"
                    )}
                  >
                    <Icon size={16} className={stat.color} />
                  </div>
                  <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    {stat.label}
                  </span>
                </div>
                <p className="font-display text-3xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {stat.format === "percent"
                    ? `${stat.value}%`
                    : stat.value.toLocaleString("en-IN")}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Rate Bars */}
      {!loading && overview && (
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <TrendingUp size={16} className="text-accent-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Overall Rates
            </h2>
          </div>
          <div className="p-5 space-y-4">
            <RateGauge
              value={overview.deliveryRate}
              label="Delivery Rate"
              color="bg-emerald-500"
            />
            <RateGauge
              value={overview.openRate}
              label="Open Rate"
              color="bg-sky-500"
            />
            <RateGauge
              value={overview.clickRate}
              label="Click-Through Rate"
              color="bg-violet-500"
            />
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By Type Breakdown */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <BarChart3 size={16} className="text-violet-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              By Type
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : byType.length === 0 ? (
            <div className="px-5 py-10 text-center text-body-sm text-navy-400">
              No data available
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800">
              {byType.map((item) => {
                const Icon = typeIcons[item.type] || Bell;
                return (
                  <div
                    key={item.type}
                    className="px-5 py-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-navy-100 dark:bg-navy-800 flex items-center justify-center">
                        <Icon size={14} className="text-navy-500" />
                      </div>
                      <div>
                        <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 capitalize">
                          {item.type}
                        </p>
                        <p className="text-caption text-navy-400">
                          {item.campaigns} campaigns
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-body-sm font-bold text-navy-900 dark:text-navy-100 tabular-nums">
                        {item.recipients.toLocaleString("en-IN")}
                      </p>
                      <p className="text-caption text-navy-400">recipients</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Best Performing */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <TrendingUp size={16} className="text-emerald-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Best Performing
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : bestPerforming.length === 0 ? (
            <div className="px-5 py-10 text-center text-body-sm text-navy-400">
              No data available
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800">
              {bestPerforming.map((item, i) => (
                <div key={i} className="px-5 py-3 flex items-center gap-3">
                  <span className="text-body-sm font-bold text-navy-300 w-6 tabular-nums">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-caption text-navy-400">
                      {item.type} |{" "}
                      {new Date(item.sentAt).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <span className="text-body-sm font-bold text-accent-600 dark:text-accent-400 tabular-nums">
                    {item.recipients.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Performance Over Time */}
        <motion.div
          variants={staggerItem}
          className="card overflow-hidden lg:col-span-2"
        >
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <TrendingUp size={16} className="text-sky-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Performance Over Time
            </h2>
          </div>
          {loading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : dailyPerformance.length === 0 ? (
            <div className="px-5 py-10 text-center text-body-sm text-navy-400">
              No data available for this period
            </div>
          ) : (
            <div className="p-5">
              <VerticalBarChart
                data={dailyPerformance}
                labelKey="date"
                valueKey="recipients"
                color="bg-accent-500"
              />
            </div>
          )}
        </motion.div>

        {/* Best Send Times */}
        <motion.div
          variants={staggerItem}
          className="card overflow-hidden lg:col-span-2"
        >
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Clock size={16} className="text-amber-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Best Send Times
            </h2>
            <span className="text-caption text-navy-400 ml-auto">
              Hours with highest recipient counts
            </span>
          </div>
          {loading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <div className="p-5">
              <VerticalBarChart
                data={hourlyPerformance}
                labelKey="hour"
                valueKey="recipients"
                color="bg-amber-500"
              />
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

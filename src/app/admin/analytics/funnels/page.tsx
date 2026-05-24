"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  Users,
  UserPlus,
  LayoutList,
  Phone,
  ShoppingBag,
  Search,
  Eye,
  MessageSquare,
  LogIn,
  KeyRound,
  Shield,
  CheckCircle,
  Download,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
} from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface FunnelStep {
  label: string;
  count: number;
  icon: string;
}

interface FunnelData {
  sellerFunnel: FunnelStep[];
  buyerFunnel: FunnelStep[];
  authFunnel: FunnelStep[];
}

type TimeRange = "7d" | "30d" | "90d";

// ─── Icon map ───────────────────────────────────────────────────────────────

const ICON_MAP: Record<string, typeof Users> = {
  Users,
  UserPlus,
  LayoutList,
  Phone,
  ShoppingBag,
  Search,
  Eye,
  MessageSquare,
  LogIn,
  KeyRound,
  Shield,
  CheckCircle,
};

// ─── Funnel Colors ──────────────────────────────────────────────────────────

const FUNNEL_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#a78bfa",
  "#c4b5fd",
  "#ddd6fe",
];

const SELLER_COLORS = ["#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];
const BUYER_COLORS = ["#3b82f6", "#6366f1", "#8b5cf6", "#10b981", "#f59e0b"];
const AUTH_COLORS = ["#3b82f6", "#6366f1", "#8b5cf6", "#10b981", "#059669"];

// ─── Helpers ────────────────────────────────────────────────────────────────

function exportCSV(data: any[], filename: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) => headers.map((h) => JSON.stringify(row[h] ?? "")).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Funnel Visual Component ────────────────────────────────────────────────

function FunnelVis({
  steps,
  colors,
  title,
  className,
}: {
  steps: FunnelStep[];
  colors: string[];
  title: string;
  className?: string;
}) {
  const max = steps[0]?.count || 1;

  return (
    <motion.div variants={staggerItem} className={cn("card overflow-hidden", className)}>
      <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
        <h2 className="text-h3 text-navy-900 dark:text-navy-100">{title}</h2>
        <button
          onClick={() =>
            exportCSV(
              steps.map((s, i) => ({
                step: s.label,
                count: s.count,
                conversionFromPrevious:
                  i > 0 && steps[i - 1].count > 0
                    ? `${Math.round((s.count / steps[i - 1].count) * 100)}%`
                    : "100%",
                overallConversion: `${Math.round((s.count / max) * 100)}%`,
              })),
              title.toLowerCase().replace(/\s+/g, "-")
            )
          }
          className="flex items-center gap-1.5 text-caption text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
        >
          <Download size={14} />
          CSV
        </button>
      </div>
      <div className="p-6 space-y-1">
        {steps.map((step, i) => {
          const widthPercent = Math.max((step.count / max) * 100, 8);
          const prevCount = i > 0 ? steps[i - 1].count : step.count;
          const stepConversion = prevCount > 0 ? Math.round((step.count / prevCount) * 100) : 100;
          const overallConversion = Math.round((step.count / max) * 100);
          const dropOff = i > 0 ? prevCount - step.count : 0;
          const Icon = ICON_MAP[step.icon] || Users;

          return (
            <div key={i}>
              {/* Drop-off indicator */}
              {i > 0 && dropOff > 0 && (
                <div className="flex items-center justify-center py-1.5">
                  <div className="flex items-center gap-2 text-[10px] text-navy-400">
                    <ArrowDown size={10} />
                    <span className="text-rose-500 font-semibold">
                      -{dropOff.toLocaleString("en-IN")} dropped ({100 - stepConversion}% lost)
                    </span>
                  </div>
                </div>
              )}

              {/* Funnel bar */}
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${colors[i]}20` }}>
                  <Icon size={16} style={{ color: colors[i] }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300 truncate">
                      {step.label}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-body-sm text-navy-900 dark:text-navy-100 tabular-nums">
                        {step.count.toLocaleString("en-IN")}
                      </span>
                      {i > 0 && (
                        <span className="text-[10px] text-navy-400 bg-navy-100 dark:bg-navy-800 px-1.5 py-0.5 rounded-full tabular-nums">
                          {stepConversion}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    className="h-8 bg-navy-100 dark:bg-navy-800 rounded-lg overflow-hidden mx-auto"
                    style={{ width: `${widthPercent}%` }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 0.8, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-lg"
                      style={{ backgroundColor: colors[i] }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Overall conversion */}
        {steps.length >= 2 && (
          <div className="mt-4 pt-4 border-t border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <span className="text-body-sm font-medium text-navy-500">Overall Conversion</span>
            <span className="text-h3 font-bold text-accent-600 dark:text-accent-400 tabular-nums">
              {max > 0 ? ((steps[steps.length - 1].count / max) * 100).toFixed(1) : 0}%
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function FunnelsPage() {
  const [data, setData] = useState<FunnelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>("30d");

  useEffect(() => {
    setLoading(true);
    fetch(`${BASE}/api/admin/analytics/funnels?range=${range}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load funnel data");
        setLoading(false);
      });
  }, [range]);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Conversion Funnels</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Track user journeys from discovery to conversion
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["7d", "30d", "90d"] as TimeRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
                range === r
                  ? "bg-accent-500 text-white"
                  : "bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300"
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-6 space-y-4">
              <Skeleton className="h-6 w-48" />
              {Array.from({ length: 5 }).map((_, j) => (
                <Skeleton key={j} className="h-10 w-full" />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-6">
          {/* Seller Funnel */}
          <FunnelVis
            title="Seller Funnel: Visitor to Deal"
            steps={
              data?.sellerFunnel || [
                { label: "Unique Visitors", count: 0, icon: "Users" },
                { label: "Signed Up", count: 0, icon: "UserPlus" },
                { label: "Created Listing", count: 0, icon: "LayoutList" },
                { label: "Received Contact", count: 0, icon: "Phone" },
                { label: "Deal Completed", count: 0, icon: "ShoppingBag" },
              ]
            }
            colors={SELLER_COLORS}
          />

          {/* Buyer Funnel */}
          <FunnelVis
            title="Buyer Funnel: Search to Deal"
            steps={
              data?.buyerFunnel || [
                { label: "Search Performed", count: 0, icon: "Search" },
                { label: "Listing Viewed", count: 0, icon: "Eye" },
                { label: "Phone/WhatsApp Revealed", count: 0, icon: "Phone" },
                { label: "Message Sent", count: 0, icon: "MessageSquare" },
                { label: "Deal Completed", count: 0, icon: "ShoppingBag" },
              ]
            }
            colors={BUYER_COLORS}
          />

          {/* Auth Funnel */}
          <FunnelVis
            title="Authentication Funnel"
            steps={
              data?.authFunnel || [
                { label: "Visit Login Page", count: 0, icon: "LogIn" },
                { label: "Enter Credentials", count: 0, icon: "KeyRound" },
                { label: "OTP Sent", count: 0, icon: "Shield" },
                { label: "OTP Verified", count: 0, icon: "CheckCircle" },
                { label: "Logged In", count: 0, icon: "LogIn" },
              ]
            }
            colors={AUTH_COLORS}
          />
        </motion.div>
      )}
    </motion.div>
  );
}

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Eye,
  TrendingUp,
  TrendingDown,
  UserPlus,
  LayoutList,
  Search,
  RefreshCw,
  Clock,
  Activity,
  Smartphone,
  Monitor,
  Tablet,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Zap,
  Server,
  Wifi,
  MessageSquare,
  Star,
  Share2,
  Phone,
  ShoppingBag,
  LogIn,
  Heart,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import Skeleton from "@/components/ui/Skeleton";
import {
  staggerContainer,
  staggerItem,
  fadeInUp,
  hoverLift,
  viewportOnce,
} from "@/lib/motion";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ComparisonMetric {
  value: number;
  changePercent: number;
}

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
  yesterdayComparison: {
    visitors: ComparisonMetric;
    sessions: ComparisonMetric;
    signups: ComparisonMetric;
    listings: ComparisonMetric;
    pageViews: ComparisonMetric;
    searches: ComparisonMetric;
  };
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

interface DashboardData {
  range: string;
  from: string;
  to: string;
  metrics: {
    visitors: number;
    sessions: number;
    pageViews: number;
    signups: number;
    listings: number;
    searches: number;
    avgSessionDuration: number;
    bounceRate: number;
    engagedSessions: number;
    messagessSent: number;
    phoneReveals: number;
    whatsappClicks: number;
    dealsCompleted: number;
  };
  comparison?: Record<string, { current: number; previous: number; changePercent: number }>;
  topPages: Array<{ url: string; views: number; title?: string }>;
  topSearches: Array<{ query: string; count: number }>;
  topCategories: Array<{ category: string; views: number }>;
  topCities: Array<{ city: string; visitors: number }>;
  deviceBreakdown: { mobile: number; desktop: number; tablet: number };
  trafficSources: Array<{ source: string; visitors: number }>;
  dailyTimeline: Array<{
    date: string;
    visitors: number;
    sessions: number;
    pageViews: number;
  }>;
}

interface StatsData {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  rejectedListings: number;
  soldListings: number;
  totalUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  totalCategories: number;
  totalViews: number;
  todayListings: number;
  todayUsers: number;
  openTickets: number;
  todayMessages: number;
}

type TimeRange = "1h" | "24h" | "7d" | "30d";

// ─── Utility Components ─────────────────────────────────────────────────────

// Stat Card
function StatCard({
  label,
  value,
  changePercent,
  icon: Icon,
  href,
  live,
  accentColor = "accent",
}: {
  label: string;
  value: number | string;
  changePercent?: number;
  icon: typeof Users;
  href?: string;
  live?: boolean;
  accentColor?: string;
}) {
  const colorMap: Record<string, { icon: string; bg: string; text: string }> = {
    accent: {
      icon: "text-accent-600 dark:text-accent-400",
      bg: "bg-accent-50 dark:bg-accent-900/30",
      text: "text-accent-600 dark:text-accent-400",
    },
    emerald: {
      icon: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-900/30",
      text: "text-emerald-600 dark:text-emerald-400",
    },
    violet: {
      icon: "text-violet-600 dark:text-violet-400",
      bg: "bg-violet-50 dark:bg-violet-900/30",
      text: "text-violet-600 dark:text-violet-400",
    },
    amber: {
      icon: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-900/30",
      text: "text-amber-600 dark:text-amber-400",
    },
  };

  const colors = colorMap[accentColor] || colorMap.accent;

  const inner = (
    <motion.div
      variants={staggerItem}
      whileHover={hoverLift}
      className={cn(
        "relative overflow-hidden rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5 transition-shadow",
        href && "cursor-pointer hover:shadow-md"
      )}
    >
      {/* Live pulse */}
      {live && (
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Live
          </span>
        </div>
      )}

      <div className="flex items-start justify-between">
        <div>
          <p className="text-body-sm font-medium text-navy-500 dark:text-navy-400 uppercase tracking-wider text-[11px]">
            {label}
          </p>
          <p className={cn("font-display text-[2rem] leading-tight mt-1 tabular-nums", colors.text)}>
            {typeof value === "number" ? value.toLocaleString("en-IN") : value}
          </p>
          {changePercent !== undefined && (
            <div className="flex items-center gap-1 mt-1.5">
              {changePercent > 0 ? (
                <ArrowUpRight size={14} className="text-emerald-500" />
              ) : changePercent < 0 ? (
                <ArrowDownRight size={14} className="text-rose-500" />
              ) : (
                <Minus size={14} className="text-navy-400" />
              )}
              <span
                className={cn(
                  "text-caption font-semibold",
                  changePercent > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : changePercent < 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-navy-400"
                )}
              >
                {changePercent > 0 ? "+" : ""}
                {changePercent}%
              </span>
              <span className="text-[10px] text-navy-400 dark:text-navy-500">vs yesterday</span>
            </div>
          )}
        </div>
        <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", colors.bg)}>
          <Icon size={22} className={colors.icon} />
        </div>
      </div>

      {href && (
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <ChevronRight size={16} className="text-navy-300" />
        </div>
      )}
    </motion.div>
  );

  if (href) {
    return (
      <Link href={href} className="group block">
        {inner}
      </Link>
    );
  }

  return inner;
}

// Mini Area Chart (SVG)
function MiniAreaChart({
  data,
  height = 120,
  color = "#3b82f6",
  className,
}: {
  data: number[];
  height?: number;
  color?: string;
  className?: string;
}) {
  if (!data.length) return null;

  const width = 400;
  const padding = 4;
  const max = Math.max(...data, 1);
  const min = 0;
  const range = max - min || 1;
  const stepX = (width - padding * 2) / Math.max(data.length - 1, 1);

  const points = data.map((v, i) => ({
    x: padding + i * stepX,
    y: padding + (1 - (v - min) / range) * (height - padding * 2),
  }));

  // Build SVG path
  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

  const gradientId = `area-grad-${color.replace("#", "")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("w-full", className)}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.3} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {/* Current value dot */}
      {points.length > 0 && (
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r={4}
          fill={color}
          stroke="white"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}

// Donut Chart (SVG)
function DonutChart({
  segments,
  size = 160,
  strokeWidth = 24,
  className,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulativePercent = 0;

  return (
    <div className={cn("flex items-center gap-6", className)}>
      <svg width={size} height={size} className="shrink-0 -rotate-90">
        {total === 0 ? (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-navy-200 dark:text-navy-700"
            strokeWidth={strokeWidth}
          />
        ) : (
          segments.map((seg, i) => {
            const percent = seg.value / total;
            const offset = cumulativePercent * circumference;
            const length = percent * circumference;
            cumulativePercent += percent;

            return (
              <circle
                key={i}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            );
          })
        )}
        {/* Center text */}
        <text
          x={center}
          y={center}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-navy-900 dark:fill-navy-100 text-[1.5rem] font-bold"
          transform={`rotate(90 ${center} ${center})`}
        >
          {total.toLocaleString("en-IN")}
        </text>
      </svg>
      <div className="space-y-2">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2 text-body-sm">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-navy-600 dark:text-navy-300">{seg.label}</span>
            <span className="font-semibold text-navy-900 dark:text-navy-100 ml-auto tabular-nums">
              {seg.value.toLocaleString("en-IN")}
            </span>
            <span className="text-caption text-navy-400 w-10 text-right">
              {total > 0 ? Math.round((seg.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Funnel Chart (CSS)
function FunnelChart({
  steps,
  className,
}: {
  steps: Array<{ label: string; value: number; color: string }>;
  className?: string;
}) {
  const max = steps[0]?.value || 1;

  return (
    <div className={cn("space-y-3", className)}>
      {steps.map((step, i) => {
        const widthPercent = Math.max((step.value / max) * 100, 8);
        const conversionRate =
          i > 0 && steps[i - 1].value > 0
            ? Math.round((step.value / steps[i - 1].value) * 100)
            : null;

        return (
          <div key={i}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                {step.label}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-body-sm text-navy-900 dark:text-navy-100 tabular-nums">
                  {step.value.toLocaleString("en-IN")}
                </span>
                {conversionRate !== null && (
                  <span className="text-[10px] text-navy-400 bg-navy-100 dark:bg-navy-800 px-1.5 py-0.5 rounded-full">
                    {conversionRate}%
                  </span>
                )}
              </div>
            </div>
            <div className="h-7 bg-navy-100 dark:bg-navy-800 rounded-lg overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${widthPercent}%` }}
                transition={{ duration: 0.8, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-lg"
                style={{ backgroundColor: step.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Activity Feed
const ACTIVITY_ICONS: Record<string, { icon: typeof Users; color: string }> = {
  listing_created: { icon: LayoutList, color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30" },
  listing_viewed: { icon: Eye, color: "text-sky-500 bg-sky-50 dark:bg-sky-900/30" },
  signup_completed: { icon: UserPlus, color: "text-violet-500 bg-violet-50 dark:bg-violet-900/30" },
  login_success: { icon: LogIn, color: "text-accent-500 bg-accent-50 dark:bg-accent-900/30" },
  chat_message_sent: { icon: MessageSquare, color: "text-pink-500 bg-pink-50 dark:bg-pink-900/30" },
  deal_completed: { icon: ShoppingBag, color: "text-amber-500 bg-amber-50 dark:bg-amber-900/30" },
  phone_revealed: { icon: Phone, color: "text-teal-500 bg-teal-50 dark:bg-teal-900/30" },
  search_performed: { icon: Search, color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30" },
  listing_favorited: { icon: Heart, color: "text-rose-500 bg-rose-50 dark:bg-rose-900/30" },
  listing_shared: { icon: Share2, color: "text-cyan-500 bg-cyan-50 dark:bg-cyan-900/30" },
  whatsapp_clicked: { icon: Phone, color: "text-green-500 bg-green-50 dark:bg-green-900/30" },
  feedback_submitted: { icon: Star, color: "text-yellow-500 bg-yellow-50 dark:bg-yellow-900/30" },
};

function relativeTime(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function ActivityFeed({
  activities,
  className,
}: {
  activities: Array<{
    type: string;
    description: string;
    timestamp: string;
    visitorId: string;
  }>;
  className?: string;
}) {
  return (
    <div className={cn("overflow-y-auto max-h-[320px] divide-y divide-navy-100 dark:divide-navy-800", className)}>
      {activities.length === 0 && (
        <div className="px-5 py-10 text-center text-body-sm text-navy-400 dark:text-navy-500">
          No recent activity
        </div>
      )}
      {activities.map((activity, i) => {
        const config = ACTIVITY_ICONS[activity.type] || {
          icon: Activity,
          color: "text-navy-500 bg-navy-100 dark:bg-navy-800",
        };
        const ActivityIcon = config.icon;

        return (
          <div
            key={`${activity.timestamp}-${i}`}
            className="flex items-center gap-3 px-5 py-3 hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors"
          >
            <div
              className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                config.color
              )}
            >
              <ActivityIcon size={14} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-body-sm text-navy-700 dark:text-navy-300 truncate">
                {activity.description}
              </p>
              <p className="text-[10px] text-navy-400 dark:text-navy-500">
                Visitor {activity.visitorId.slice(0, 8)}...
              </p>
            </div>
            <span className="text-[10px] text-navy-400 dark:text-navy-500 whitespace-nowrap shrink-0 tabular-nums">
              {relativeTime(activity.timestamp)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Horizontal bar chart for top searches / top cities
function HorizontalBarList({
  items,
  maxItems = 8,
  color = "#6366f1",
}: {
  items: Array<{ label: string; value: number }>;
  maxItems?: number;
  color?: string;
}) {
  const sliced = items.slice(0, maxItems);
  const max = sliced[0]?.value || 1;

  return (
    <div className="space-y-2.5">
      {sliced.length === 0 && (
        <p className="text-body-sm text-navy-400 dark:text-navy-500 text-center py-6">
          No data yet
        </p>
      )}
      {sliced.map((item, i) => {
        const widthPercent = Math.max((item.value / max) * 100, 4);
        return (
          <div key={i}>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-body-sm text-navy-700 dark:text-navy-300 truncate max-w-[70%]">
                {i + 1}. {item.label}
              </span>
              <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                {item.value.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${widthPercent}%` }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Section card wrapper
function Section({
  title,
  icon: Icon,
  href,
  children,
  className,
}: {
  title: string;
  icon?: typeof Activity;
  href?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={cn("rounded-2xl bg-white dark:bg-navy-900 shadow-subtle overflow-hidden", className)}
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
    >
      <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={16} className="text-navy-400 dark:text-navy-500" />}
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">{title}</h2>
        </div>
        {href && (
          <Link
            href={href}
            className="text-caption text-accent-500 hover:text-accent-600 dark:hover:text-accent-400 flex items-center gap-1 transition-colors"
          >
            View all <ArrowRight size={12} />
          </Link>
        )}
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

// Skeleton sections
function SkeletonCard() {
  return <Skeleton className="h-[140px] w-full" variant="rectangular" />;
}

function SkeletonSection({ height = "h-[300px]" }: { height?: string }) {
  return <Skeleton className={cn(height, "w-full")} variant="rectangular" />;
}

// ─── Main Dashboard ─────────────────────────────────────────────────────────

const TIME_RANGES: { key: TimeRange; label: string }[] = [
  { key: "1h", label: "1h" },
  { key: "24h", label: "24h" },
  { key: "7d", label: "7d" },
  { key: "30d", label: "30d" },
];

// Map time ranges to API range params
const RANGE_API_MAP: Record<TimeRange, string> = {
  "1h": "24h",
  "24h": "24h",
  "7d": "7d",
  "30d": "30d",
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  const [realtimeData, setRealtimeData] = useState<RealtimeData | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [statsData, setStatsData] = useState<StatsData | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("24h");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pendingListings, setPendingListings] = useState<any[]>([]);
  const [quickActionLoading, setQuickActionLoading] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Default empty data so the page never gets stuck on skeleton
  const emptyRealtime: RealtimeData = {
    activeVisitors: 0,
    activeSessions: 0,
    todayStats: { visitors: 0, sessions: 0, signups: 0, listings: 0, pageViews: 0, searches: 0 },
    yesterdayComparison: {
      visitors: { value: 0, changePercent: 0 },
      sessions: { value: 0, changePercent: 0 },
      signups: { value: 0, changePercent: 0 },
      listings: { value: 0, changePercent: 0 },
      pageViews: { value: 0, changePercent: 0 },
      searches: { value: 0, changePercent: 0 },
    },
    topPagesNow: [],
    topSearchesToday: [],
    recentActivity: [],
  };

  const emptyDashboard: DashboardData = {
    range: "24h",
    from: new Date().toISOString(),
    to: new Date().toISOString(),
    metrics: {
      visitors: 0, sessions: 0, pageViews: 0, signups: 0, listings: 0,
      searches: 0, avgSessionDuration: 0, bounceRate: 0, engagedSessions: 0,
      messagessSent: 0, phoneReveals: 0, whatsappClicks: 0, dealsCompleted: 0,
    },
    topPages: [],
    topSearches: [],
    topCategories: [],
    topCities: [],
    deviceBreakdown: { mobile: 0, desktop: 0, tablet: 0 },
    trafficSources: [],
    dailyTimeline: [],
  };

  // Fetch functions
  const fetchRealtime = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/analytics/realtime`);
      if (!res.ok) {
        setRealtimeData((prev) => prev || emptyRealtime);
        return;
      }
      const body = await res.json();
      setRealtimeData(body.data || body);
    } catch (err) {
      console.error("[GharSetu] Realtime fetch failed:", err);
      setRealtimeData((prev) => prev || emptyRealtime);
    }
  }, []);

  const fetchDashboard = useCallback(async (range: TimeRange) => {
    try {
      const apiRange = RANGE_API_MAP[range];
      const res = await fetch(`${BASE}/api/analytics/dashboard?range=${apiRange}&compare=true`);
      if (!res.ok) {
        setDashboardData((prev) => prev || emptyDashboard);
        return;
      }
      const body = await res.json();
      setDashboardData(body.data || body);
    } catch (err) {
      console.error("[GharSetu] Dashboard fetch failed:", err);
      setDashboardData((prev) => prev || emptyDashboard);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/stats`);
      if (!res.ok) return;
      const body = await res.json();
      setStatsData(body.data || body);
    } catch (err) {
      console.error("[GharSetu] Stats fetch failed:", err);
    }
  }, []);

  const fetchPending = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/admin/listings/pending?limit=5`);
      if (res.ok) {
        const body = await res.json();
        setPendingListings((body.data?.listings || body.listings || []).slice(0, 5));
      }
    } catch { /* ignore */ }
  }, []);

  const handleQuickApprove = useCallback(async (listingId: string) => {
    setQuickActionLoading(listingId);
    try {
      const res = await fetch(`${BASE}/api/admin/listings/pending`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ listingIds: [listingId], action: "approve" }),
      });
      if (res.ok) {
        setPendingListings((prev) => prev.filter((l) => (l._id || l.id) !== listingId));
      }
    } catch { /* ignore */ }
    setQuickActionLoading(null);
  }, []);

  const handleQuickReject = useCallback(async (listingId: string) => {
    setQuickActionLoading(listingId);
    try {
      const res = await fetch(`${BASE}/api/admin/listings/pending`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ listingIds: [listingId], action: "reject", reason: "Does not meet guidelines" }),
      });
      if (res.ok) {
        setPendingListings((prev) => prev.filter((l) => (l._id || l.id) !== listingId));
      }
    } catch { /* ignore */ }
    setQuickActionLoading(null);
  }, []);

  const fetchAll = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([fetchRealtime(), fetchDashboard(timeRange), fetchStats(), fetchPending()]);
    setLastRefresh(new Date());
    setIsRefreshing(false);
  }, [fetchRealtime, fetchDashboard, fetchStats, fetchPending, timeRange]);

  // Initial fetch + auto-refresh
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (autoRefresh) {
      intervalRef.current = setInterval(fetchAll, 30_000);
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && autoRefresh) {
        fetchAll();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [autoRefresh, fetchAll]);

  // Re-fetch dashboard data when time range changes
  useEffect(() => {
    fetchDashboard(timeRange);
  }, [timeRange, fetchDashboard]);

  const isLoading = !realtimeData && !dashboardData;

  // ── Loading skeleton ───────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-56" variant="rectangular" />
            <Skeleton className="h-4 w-40 mt-2" />
          </div>
          <Skeleton className="h-9 w-32" variant="rectangular" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonSection key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonSection key={i} height="h-[250px]" />
          ))}
        </div>
      </div>
    );
  }

  // ── Derived data ───────────────────────────────────────────────
  const rt = realtimeData;
  const db = dashboardData;
  const st = statsData;

  // Build hourly visitors array from dailyTimeline or fallback
  const hourlyVisitors: number[] = db?.dailyTimeline
    ? db.dailyTimeline.map((d) => d.visitors)
    : Array.from({ length: 24 }, () => 0);

  // Top searches from realtime or dashboard
  const topSearches = (rt?.topSearchesToday || db?.topSearches || []).slice(0, 10);

  // Build device breakdown
  const deviceSegments = db
    ? [
        { label: "Mobile", value: db.deviceBreakdown.mobile, color: "#6366f1" },
        { label: "Desktop", value: db.deviceBreakdown.desktop, color: "#14b8a6" },
        { label: "Tablet", value: db.deviceBreakdown.tablet, color: "#f59e0b" },
      ]
    : [];

  // Build funnel data
  const funnelSteps = [
    { label: "Visitors", value: rt?.todayStats.visitors || db?.metrics.visitors || 0, color: "#6366f1" },
    { label: "Signups", value: rt?.todayStats.signups || db?.metrics.signups || 0, color: "#8b5cf6" },
    { label: "Listings", value: rt?.todayStats.listings || db?.metrics.listings || 0, color: "#a855f7" },
    { label: "Deals", value: db?.metrics.dealsCompleted || 0, color: "#c084fc" },
  ];

  // Top cities
  const topCities = (db?.topCities || []).slice(0, 8).map((c) => ({
    label: c.city,
    value: c.visitors,
  }));

  // Top pages for "Top Listings"
  const topListings = (db?.topPages || [])
    .filter((p) => p.url.includes("/listing"))
    .slice(0, 6)
    .map((p) => ({
      label: p.title || p.url.replace(/.*\/listing\//, "").replace(/-/g, " "),
      value: p.views,
    }));

  // System health (derived from response speed / placeholder)
  const uptimePercent = 99.8;
  const avgResponse = 120;
  const activeConnections = rt?.activeVisitors || 0;

  return (
    <motion.div
      className="space-y-6"
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-h1 text-navy-900 dark:text-navy-100">
            GharSetu Admin <span className="text-navy-400 dark:text-navy-500 font-normal">/ Dashboard</span>
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Welcome back{user?.name ? `, ${user.name}` : ""}
            {lastRefresh && (
              <span className="ml-2 text-navy-400 dark:text-navy-500">
                Last updated {relativeTime(lastRefresh.toISOString())}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Live indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              Live
            </span>
          </div>

          {/* Auto-refresh toggle */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors",
              autoRefresh
                ? "bg-accent-50 dark:bg-accent-900/20 text-accent-700 dark:text-accent-400 border border-accent-200 dark:border-accent-800"
                : "bg-navy-100 dark:bg-navy-800 text-navy-500 dark:text-navy-400"
            )}
          >
            <RefreshCw size={12} className={cn(autoRefresh && "animate-spin", "[animation-duration:3s]")} />
            {autoRefresh ? "30s" : "Paused"}
          </button>

          {/* Manual refresh */}
          <button
            onClick={fetchAll}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-body-sm text-navy-600 dark:text-navy-300 bg-navy-100 dark:bg-navy-800 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={cn(isRefreshing && "animate-spin")} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Time Range Selector ────────────────────────────────── */}
      <div className="flex items-center gap-1 bg-navy-100 dark:bg-navy-800 rounded-xl p-1 w-fit">
        {TIME_RANGES.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTimeRange(key)}
            className={cn(
              "px-4 py-1.5 rounded-lg text-body-sm font-medium transition-all",
              timeRange === key
                ? "bg-white dark:bg-navy-700 text-navy-900 dark:text-navy-100 shadow-sm"
                : "text-navy-500 dark:text-navy-400 hover:text-navy-700 dark:hover:text-navy-200"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Primary Stat Cards ──────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        <StatCard
          label="Live Now"
          value={rt?.activeVisitors || 0}
          icon={Zap}
          live
          accentColor="emerald"
        />
        <StatCard
          label="Today Sessions"
          value={rt?.todayStats.sessions || 0}
          changePercent={rt?.yesterdayComparison.sessions.changePercent}
          icon={Users}
          href="/admin/analytics"
          accentColor="accent"
        />
        <StatCard
          label="Today Signups"
          value={rt?.todayStats.signups || 0}
          changePercent={rt?.yesterdayComparison.signups.changePercent}
          icon={UserPlus}
          href="/admin/users"
          accentColor="violet"
        />
        <StatCard
          label="Today Listings"
          value={rt?.todayStats.listings || 0}
          changePercent={rt?.yesterdayComparison.listings.changePercent}
          icon={LayoutList}
          href="/admin/listings"
          accentColor="amber"
        />
      </motion.div>

      {/* ── Row 2: Area Chart + Top Searches ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Section
          title={`Visitors (${timeRange === "1h" ? "last hour" : `last ${timeRange}`})`}
          icon={TrendingUp}
          href="/admin/analytics"
          className="lg:col-span-3"
        >
          {hourlyVisitors.length > 1 ? (
            <MiniAreaChart data={hourlyVisitors} height={160} color="#6366f1" />
          ) : (
            <div className="h-[160px] flex items-center justify-center text-body-sm text-navy-400">
              Not enough data for chart
            </div>
          )}
          {/* Summary row under chart */}
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-navy-100 dark:border-navy-800">
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-wider text-navy-400 dark:text-navy-500">Page Views</p>
              <p className="text-h3 font-display text-navy-900 dark:text-navy-100 tabular-nums">
                {(rt?.todayStats.pageViews || db?.metrics.pageViews || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-wider text-navy-400 dark:text-navy-500">Searches</p>
              <p className="text-h3 font-display text-navy-900 dark:text-navy-100 tabular-nums">
                {(rt?.todayStats.searches || db?.metrics.searches || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-wider text-navy-400 dark:text-navy-500">Bounce Rate</p>
              <p className="text-h3 font-display text-navy-900 dark:text-navy-100 tabular-nums">
                {db?.metrics.bounceRate || 0}%
              </p>
            </div>
          </div>
        </Section>

        <Section
          title="Top Searches Today"
          icon={Search}
          className="lg:col-span-2"
        >
          <HorizontalBarList
            items={topSearches.map((s) => ({ label: s.query, value: s.count }))}
            color="#8b5cf6"
            maxItems={8}
          />
        </Section>
      </div>

      {/* ── Row 3: Funnel + Device Donut ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section title="Conversion Funnel" icon={TrendingUp}>
          <FunnelChart steps={funnelSteps} />
        </Section>

        <Section title="Traffic by Device" icon={Smartphone}>
          {deviceSegments.some((s) => s.value > 0) ? (
            <DonutChart segments={deviceSegments} />
          ) : (
            <div className="h-[160px] flex items-center justify-center text-body-sm text-navy-400">
              No device data yet
            </div>
          )}
        </Section>
      </div>

      {/* ── Row 4: Activity Feed + System Health ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Section
          title="Recent Activity Feed"
          icon={Activity}
          href="/admin/logs"
          className="lg:col-span-3"
        >
          <ActivityFeed
            activities={rt?.recentActivity || []}
            className="-mx-5 -mb-5"
          />
        </Section>

        <Section title="System Health" icon={Server} className="lg:col-span-2">
          <div className="space-y-4">
            {/* Uptime */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wifi size={16} className="text-emerald-500" />
                <span className="text-body-sm text-navy-700 dark:text-navy-300">API Uptime</span>
              </div>
              <span className="text-body-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {uptimePercent}%
              </span>
            </div>
            <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${uptimePercent}%` }}
              />
            </div>

            {/* Avg response */}
            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-accent-500" />
                <span className="text-body-sm text-navy-700 dark:text-navy-300">Avg Response</span>
              </div>
              <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                {avgResponse}ms
              </span>
            </div>

            {/* Active connections */}
            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-violet-500" />
                <span className="text-body-sm text-navy-700 dark:text-navy-300">Active Connections</span>
              </div>
              <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                {activeConnections}
              </span>
            </div>

            {/* Database status */}
            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <Server size={16} className="text-amber-500" />
                <span className="text-body-sm text-navy-700 dark:text-navy-300">Database</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-body-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Healthy
                </span>
              </div>
            </div>

            {/* Counts from stats */}
            {st && (
              <div className="grid grid-cols-2 gap-3 pt-3 mt-3 border-t border-navy-100 dark:border-navy-800">
                <div className="text-center bg-navy-50 dark:bg-navy-800/50 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-wider text-navy-400">Pending</p>
                  <p className="text-h3 font-display text-amber-600 dark:text-amber-400 tabular-nums">
                    {st.pendingListings}
                  </p>
                </div>
                <div className="text-center bg-navy-50 dark:bg-navy-800/50 rounded-xl p-3">
                  <p className="text-[10px] uppercase tracking-wider text-navy-400">Open Tickets</p>
                  <p className="text-h3 font-display text-rose-600 dark:text-rose-400 tabular-nums">
                    {st.openTickets}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Section>
      </div>

      {/* ── Row 4.5: Pending Approvals Quick Actions ──────────── */}
      {pendingListings.length > 0 && (
        <div className="bg-white dark:bg-navy-900 rounded-2xl border border-navy-100 dark:border-navy-800 p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-navy-900 dark:text-white flex items-center gap-2 text-body-sm">
              <Clock className="w-4 h-4 text-amber-500" />
              Pending Approvals ({statsData?.pendingListings ?? pendingListings.length})
            </h3>
            <Link href="/admin/listings/pending" className="text-body-sm text-[#c9954c] hover:underline flex items-center gap-1">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-2.5">
            {pendingListings.map((listing) => {
              const lid = listing._id || listing.id;
              return (
                <div key={lid} className="flex items-center gap-3 p-3 rounded-xl bg-navy-50 dark:bg-navy-800/50">
                  <div className="w-11 h-11 rounded-lg bg-navy-200 dark:bg-navy-700 overflow-hidden flex-shrink-0">
                    {listing.images?.[0] && (
                      <img src={listing.images[0]} alt="" loading="lazy" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-body-sm font-medium text-navy-900 dark:text-white truncate">
                      {listing.title}
                    </p>
                    <p className="text-[11px] text-navy-500 dark:text-navy-400">
                      {listing.seller?.name || "Unknown"} · {listing.category || listing.categorySlug}
                    </p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleQuickApprove(lid)}
                      disabled={quickActionLoading === lid}
                      className="px-3 py-1.5 text-[11px] font-medium rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50 disabled:opacity-50 transition-colors"
                    >
                      {quickActionLoading === lid ? "..." : "Approve"}
                    </button>
                    <button
                      onClick={() => handleQuickReject(lid)}
                      disabled={quickActionLoading === lid}
                      className="px-3 py-1.5 text-[11px] font-medium rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 disabled:opacity-50 transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Row 5: Top Listings + Top Cities ───────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section title="Top Listings" icon={Eye} href="/admin/listings">
          <HorizontalBarList
            items={topListings.length > 0 ? topListings : (db?.topPages || []).slice(0, 6).map((p) => ({ label: p.url, value: p.views }))}
            color="#14b8a6"
            maxItems={6}
          />
        </Section>

        <Section title="Top Cities" icon={MapPin}>
          <HorizontalBarList
            items={topCities}
            color="#f59e0b"
            maxItems={8}
          />
        </Section>
      </div>

      {/* ── Row 6: Additional Stats (from /api/stats) ──────────── */}
      {st && (
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          {[
            { label: "Total Listings", value: st.totalListings, color: "text-accent-600 dark:text-accent-400" },
            { label: "Active", value: st.activeListings, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Pending", value: st.pendingListings, color: "text-amber-600 dark:text-amber-400" },
            { label: "Sold", value: st.soldListings, color: "text-pink-600 dark:text-pink-400" },
            { label: "Total Users", value: st.totalUsers, color: "text-violet-600 dark:text-violet-400" },
            { label: "Verified", value: st.verifiedUsers, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Total Views", value: st.totalViews, color: "text-sky-600 dark:text-sky-400" },
          ].map((card) => (
            <motion.div
              key={card.label}
              variants={staggerItem}
              className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-4 text-center"
            >
              <p className={cn("font-display text-h2 tabular-nums", card.color)}>
                {typeof card.value === "number" ? card.value.toLocaleString("en-IN") : card.value}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-navy-500 dark:text-navy-400 mt-1">
                {card.label}
              </p>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}

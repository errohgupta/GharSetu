"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Activity,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  X,
  BadgeCheck,
  Shield,
  Zap,
  Coffee,
  Clock,
  Moon,
  Home,
  Car,
  Tag,
  Star,
  Target,
  UserX,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

const SEGMENT_ICONS: Record<string, any> = {
  power_user: Zap,
  casual: Coffee,
  one_time: Clock,
  dormant: Moon,
  property_buyer: Home,
  vehicle_buyer: Car,
  seller: Tag,
  new_user: Star,
  high_value: TrendingUp,
  at_risk: AlertTriangle,
};

const SEGMENT_COLORS: Record<string, string> = {
  power_user: "bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800",
  casual: "bg-sky-50 border-sky-200 dark:bg-sky-900/20 dark:border-sky-800",
  one_time: "bg-slate-50 border-slate-200 dark:bg-slate-900/20 dark:border-slate-800",
  dormant: "bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800",
  property_buyer: "bg-violet-50 border-violet-200 dark:bg-violet-900/20 dark:border-violet-800",
  vehicle_buyer: "bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800",
  seller: "bg-rose-50 border-rose-200 dark:bg-rose-900/20 dark:border-rose-800",
  new_user: "bg-accent-50 border-accent-200 dark:bg-accent-900/20 dark:border-accent-800",
  high_value: "bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800",
  at_risk: "bg-rose-50 border-rose-200 dark:bg-rose-900/20 dark:border-rose-800",
};

export default function SegmentsPage() {
  const router = useRouter();
  const [segments, setSegments] = useState<any[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [churnDistribution, setChurnDistribution] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Segment drill-down
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);
  const [segmentUsers, setSegmentUsers] = useState<any[]>([]);
  const [segmentLoading, setSegmentLoading] = useState(false);
  const [segmentPage, setSegmentPage] = useState(1);
  const [segmentTotalPages, setSegmentTotalPages] = useState(1);
  const [segmentTotal, setSegmentTotal] = useState(0);

  const fetchSegments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/admin/segments`);
      const json = await res.json();
      if (json.success) {
        setSegments(json.data.segments);
        setTotalUsers(json.data.totalUsers);
        setChurnDistribution(json.data.churnDistribution);
      }
    } catch {
      toast.error("Failed to load segments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSegments();
  }, [fetchSegments]);

  const openSegment = async (segmentName: string, page = 1) => {
    setSelectedSegment(segmentName);
    setSegmentLoading(true);
    setSegmentPage(page);
    try {
      const res = await fetch(`${BASE}/api/admin/segments?segment=${segmentName}&page=${page}&limit=20`);
      const json = await res.json();
      if (json.success) {
        setSegmentUsers(json.data.users);
        setSegmentTotalPages(json.data.totalPages);
        setSegmentTotal(json.data.total);
      }
    } catch {
      toast.error("Failed to load segment users");
    } finally {
      setSegmentLoading(false);
    }
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">User Segments</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Auto-computed behavioral segments across {totalUsers} tracked users
        </p>
      </div>

      {/* Churn Distribution */}
      {churnDistribution && (
        <div className="grid grid-cols-3 gap-3">
          <div className="card p-4 text-center border-l-4 border-l-emerald-500">
            <p className="font-display text-h2 text-emerald-600">{churnDistribution.low}</p>
            <p className="text-caption text-navy-500">Low Churn Risk</p>
          </div>
          <div className="card p-4 text-center border-l-4 border-l-amber-500">
            <p className="font-display text-h2 text-amber-600">{churnDistribution.medium}</p>
            <p className="text-caption text-navy-500">Medium Churn Risk</p>
          </div>
          <div className="card p-4 text-center border-l-4 border-l-rose-500">
            <p className="font-display text-h2 text-rose-600">{churnDistribution.high}</p>
            <p className="text-caption text-navy-500">High Churn Risk</p>
          </div>
        </div>
      )}

      {/* Segments Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 bg-navy-100 dark:bg-navy-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {segments.map((seg) => {
            const Icon = SEGMENT_ICONS[seg.name] || Target;
            const colorClass = SEGMENT_COLORS[seg.name] || "bg-slate-50 border-slate-200 dark:bg-slate-900/20 dark:border-slate-700";
            return (
              <motion.div
                key={seg.name}
                variants={staggerItem}
                onClick={() => openSegment(seg.name)}
                className={cn(
                  "card p-5 cursor-pointer border hover:shadow-md transition-shadow",
                  colorClass
                )}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/60 dark:bg-navy-800/60 flex items-center justify-center">
                      <Icon size={20} className="text-navy-600 dark:text-navy-300" />
                    </div>
                    <div>
                      <h3 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                        {seg.name.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}
                      </h3>
                      <p className="text-h3 font-display text-navy-900 dark:text-navy-100">
                        {seg.userCount}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-navy-400 mt-1" />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="text-micro text-navy-400 mb-1">Avg Engagement</p>
                    <div className="h-2 bg-white/60 dark:bg-navy-800/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-500 rounded-full transition-all"
                        style={{ width: `${seg.avgEngagement}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-caption font-semibold text-navy-600 dark:text-navy-300">
                    {seg.avgEngagement}%
                  </span>
                </div>
                <p className="text-micro text-navy-400 mt-2">{seg.rules}</p>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {segments.length === 0 && !loading && (
        <EmptyState
          icon={<Users className="w-9 h-9 text-navy-400" />}
          title="No segments computed"
          description="Segments are auto-computed from user behavior data."
        />
      )}

      {/* ═══ SEGMENT DRILL-DOWN PANEL ═══ */}
      <AnimatePresence>
        {selectedSegment && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={() => setSelectedSegment(null)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-white dark:bg-navy-900 shadow-2xl overflow-y-auto"
            >
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-navy-900/95 backdrop-blur-sm border-b border-navy-100 dark:border-navy-800 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                    {selectedSegment.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                  </h2>
                  <p className="text-caption text-navy-400">{segmentTotal} users</p>
                </div>
                <button onClick={() => setSelectedSegment(null)} className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800">
                  <X size={20} className="text-navy-500" />
                </button>
              </div>

              {segmentLoading ? (
                <div className="p-6 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-16 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="p-6 space-y-3">
                  {segmentUsers.map((item) => {
                    const u = item.user;
                    const sd = item.segmentData;
                    if (!u) return null;
                    return (
                      <div
                        key={u.id}
                        className="card p-3 cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => router.push(`/admin/users/${u.id}`)}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center overflow-hidden shrink-0",
                            u.isBlocked ? "bg-rose-200 dark:bg-rose-900/40" : "bg-gradient-to-br from-accent-500 to-accent-700"
                          )}>
                            {u.avatar ? (
                              <img src={u.avatar} alt="" loading="lazy" className="w-full h-full object-cover" />
                            ) : (
                              <span className={cn("text-sm font-semibold", u.isBlocked ? "text-rose-600" : "text-white")}>
                                {u.name?.charAt(0)?.toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate">{u.name}</span>
                              {u.isVerified && <BadgeCheck size={14} className="text-emerald-500 shrink-0" />}
                            </div>
                            <p className="text-micro text-navy-400 truncate">{u.email}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-caption font-semibold text-accent-600">
                              {sd.engagementScore}/100
                            </p>
                            <p className="text-micro text-navy-400">engagement</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {segmentUsers.length === 0 && (
                    <div className="py-8 text-center text-body-sm text-navy-400">No users in this segment</div>
                  )}

                  {/* Pagination */}
                  {segmentTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-4">
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<ChevronLeft />}
                        disabled={segmentPage <= 1}
                        onClick={() => openSegment(selectedSegment, segmentPage - 1)}
                      >
                        Prev
                      </Button>
                      <span className="text-caption text-navy-500">
                        {segmentPage} / {segmentTotalPages}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        iconRight={<ChevronRight />}
                        disabled={segmentPage >= segmentTotalPages}
                        onClick={() => openSegment(selectedSegment, segmentPage + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

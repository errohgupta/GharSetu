"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Eye,
  Monitor,
  Globe,
  Calendar,
  Clock,
  Activity,
  Fingerprint,
  ScrollText,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  Smartphone,
  Laptop,
  Tablet,
  Filter,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

function relativeTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

const EVENT_TYPE_COLORS: Record<string, string> = {
  navigation: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  engagement: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  conversion: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  system: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  search: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  listing: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  auth: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  chat: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
};

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterCity, setFilterCity] = useState("");
  const [filterDevice, setFilterDevice] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Detail panel
  const [detailVisitor, setDetailVisitor] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<"identity" | "activity" | "timeline">("identity");

  const fetchVisitors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (filterCity) params.set("city", filterCity);
      if (filterDevice) params.set("deviceType", filterDevice);
      if (filterDateFrom) params.set("dateFrom", filterDateFrom);
      if (filterDateTo) params.set("dateTo", filterDateTo);

      const res = await fetch(`${BASE}/api/admin/visitors?${params}`);
      const json = await res.json();
      if (json.success) {
        setVisitors(json.data.visitors);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
      }
    } catch {
      toast.error("Failed to load visitors");
    } finally {
      setLoading(false);
    }
  }, [page, filterCity, filterDevice, filterDateFrom, filterDateTo]);

  useEffect(() => {
    fetchVisitors();
  }, [fetchVisitors]);

  const openDetail = async (visitorId: string) => {
    setDetailLoading(true);
    setDetailVisitor(null);
    setDetailTab("identity");
    try {
      const res = await fetch(`${BASE}/api/admin/visitors?visitorId=${visitorId}`);
      const json = await res.json();
      if (json.success) {
        setDetailVisitor(json.data);
      }
    } catch {
      toast.error("Failed to load visitor details");
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Anonymous Visitors</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Track anonymous visitors who have not signed up yet
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{total}</p>
          <p className="text-caption text-navy-500">Total Anonymous</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-accent-600">
            {visitors.filter((v) => {
              const diff = Date.now() - new Date(v.lastSeenAt).getTime();
              return diff < 24 * 3600000;
            }).length}
          </p>
          <p className="text-caption text-navy-500">Active Today</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">
            {visitors.reduce((sum, v) => sum + (v.totalSessions || 0), 0)}
          </p>
          <p className="text-caption text-navy-500">Total Sessions</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">
            {visitors.reduce((sum, v) => sum + (v.totalPageViews || 0), 0)}
          </p>
          <p className="text-caption text-navy-500">Total Page Views</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button size="sm" variant="outline" icon={<Filter />} onClick={() => setShowFilters(!showFilters)}>
          Filters
        </Button>
        {showFilters && (
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="City..."
              value={filterCity}
              onChange={(e) => { setFilterCity(e.target.value); setPage(1); }}
              className="h-8 px-3 rounded-lg text-caption bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
            />
            <select
              value={filterDevice}
              onChange={(e) => { setFilterDevice(e.target.value); setPage(1); }}
              className="h-8 px-3 rounded-lg text-caption bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
            >
              <option value="">All Devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => { setFilterDateFrom(e.target.value); setPage(1); }}
              className="h-8 px-3 rounded-lg text-caption bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
            />
            <span className="text-caption text-navy-400 self-center">to</span>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => { setFilterDateTo(e.target.value); setPage(1); }}
              className="h-8 px-3 rounded-lg text-caption bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
            />
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                    <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Visitor ID</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">First Seen</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Last Seen</th>
                    <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Sessions</th>
                    <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Pages</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Device</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">City</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Fingerprint</th>
                  </tr>
                </thead>
                <motion.tbody variants={staggerContainer} initial="hidden" animate="visible" className="divide-y divide-navy-50 dark:divide-navy-800">
                  {visitors.map((v) => (
                    <motion.tr
                      key={v.visitorId || v.id}
                      variants={staggerItem}
                      className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20 transition-colors cursor-pointer"
                      onClick={() => openDetail(v.visitorId)}
                    >
                      <td className="px-4 py-2.5">
                        <span className="text-body-sm font-mono text-accent-600 truncate block max-w-[120px]">
                          {v.visitorId?.slice(0, 12)}...
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-caption text-navy-400">{formatDate(v.firstSeenAt)}</td>
                      <td className="px-3 py-2.5 text-caption text-navy-400">{relativeTime(v.lastSeenAt)}</td>
                      <td className="px-3 py-2.5 text-center text-caption text-navy-500 font-semibold">{v.totalSessions || 0}</td>
                      <td className="px-3 py-2.5 text-center text-caption text-navy-500">{v.totalPageViews || 0}</td>
                      <td className="px-3 py-2.5 text-caption text-navy-500">{v.deviceType || "--"}</td>
                      <td className="px-3 py-2.5 text-caption text-navy-500">{v.city || "--"}</td>
                      <td className="px-3 py-2.5">
                        <span className="text-micro font-mono text-navy-400 truncate block max-w-[80px]">
                          {v.deviceFingerprint?.slice(0, 10) || "--"}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </motion.tbody>
              </table>
              {visitors.length === 0 && (
                <EmptyState icon={<Users className="w-9 h-9 text-navy-400" />} title="No visitors found" description="No anonymous visitors match your filters." />
              )}
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button size="sm" variant="outline" icon={<ChevronLeft />} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Prev
              </Button>
              <span className="text-caption text-navy-500">
                Page {page} of {totalPages}
              </span>
              <Button size="sm" variant="outline" iconRight={<ChevronRight />} disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* ═══ DETAIL PANEL ═══ */}
      <AnimatePresence>
        {(detailVisitor || detailLoading) && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={() => { setDetailVisitor(null); setDetailLoading(false); }}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-white dark:bg-navy-900 shadow-2xl overflow-y-auto"
            >
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-navy-900/95 backdrop-blur-sm border-b border-navy-100 dark:border-navy-800 px-6 py-4 flex items-center justify-between">
                <h2 className="text-h3 text-navy-900 dark:text-navy-100">Visitor Detail</h2>
                <button onClick={() => { setDetailVisitor(null); setDetailLoading(false); }} className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800">
                  <X size={20} className="text-navy-500" />
                </button>
              </div>

              {detailLoading ? (
                <div className="p-6 space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-24 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : detailVisitor ? (
                <div className="p-6 space-y-5">
                  {/* Visitor Header */}
                  <div className="card p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-navy-200 dark:bg-navy-700 flex items-center justify-center">
                        <Fingerprint size={24} className="text-navy-500" />
                      </div>
                      <div>
                        <p className="text-body-sm font-mono text-navy-700 dark:text-navy-300">{detailVisitor.visitor.visitorId}</p>
                        <p className="text-micro text-navy-400">
                          {detailVisitor.visitor.deviceType} &middot; {detailVisitor.visitor.osName} &middot; {detailVisitor.visitor.browserName}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-3">
                      <div className="text-center">
                        <p className="font-display text-h3 text-navy-900 dark:text-navy-100">{detailVisitor.visitor.totalSessions}</p>
                        <p className="text-micro text-navy-500">Sessions</p>
                      </div>
                      <div className="text-center">
                        <p className="font-display text-h3 text-navy-900 dark:text-navy-100">{detailVisitor.visitor.totalPageViews}</p>
                        <p className="text-micro text-navy-500">Pages</p>
                      </div>
                      <div className="text-center">
                        <p className="font-display text-h3 text-navy-900 dark:text-navy-100">{detailVisitor.visitor.totalEvents}</p>
                        <p className="text-micro text-navy-500">Events</p>
                      </div>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex gap-1">
                    {(["identity", "activity", "timeline"] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setDetailTab(tab)}
                        className={cn(
                          "px-3 py-2 rounded-lg text-caption font-medium transition-colors",
                          detailTab === tab
                            ? "bg-accent-500 text-white"
                            : "bg-white dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-slate-100 dark:hover:bg-navy-700"
                        )}
                      >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      </button>
                    ))}
                  </div>

                  {/* Identity */}
                  {detailTab === "identity" && (
                    <div className="card p-4 space-y-2 text-body-sm">
                      {[
                        ["Visitor ID", detailVisitor.visitor.visitorId],
                        ["First Seen", formatDate(detailVisitor.visitor.firstSeenAt)],
                        ["Last Seen", relativeTime(detailVisitor.visitor.lastSeenAt)],
                        ["Device", detailVisitor.visitor.deviceType || "--"],
                        ["OS", detailVisitor.visitor.osName || "--"],
                        ["Browser", detailVisitor.visitor.browserName || "--"],
                        ["City", detailVisitor.visitor.city || "--"],
                        ["State", detailVisitor.visitor.state || "--"],
                        ["Country", detailVisitor.visitor.country || "--"],
                        ["IP", detailVisitor.visitor.ipAddress || "--"],
                        ["Fingerprint", detailVisitor.visitor.deviceFingerprint || "--"],
                        ["Referrer", detailVisitor.visitor.firstReferrer || "Direct"],
                        ["UTM Source", detailVisitor.visitor.firstUtmSource || "--"],
                        ["Consent", detailVisitor.visitor.consentGiven ? "Yes" : "No"],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between">
                          <span className="text-navy-400">{label}</span>
                          <span className="text-navy-700 dark:text-navy-200 truncate max-w-[250px] text-right font-mono text-caption">{value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Activity (sessions) */}
                  {detailTab === "activity" && (
                    <div className="card overflow-hidden">
                      <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                        <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">
                          Sessions ({detailVisitor.sessions?.length || 0})
                        </h4>
                      </div>
                      <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-96 overflow-y-auto">
                        {detailVisitor.sessions?.map((s: any) => (
                          <div key={s.sessionId || s.id} className="px-4 py-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-body-sm text-navy-700 dark:text-navy-300">{formatDate(s.startedAt)}</span>
                              <span className="text-caption text-navy-400">{formatDuration(s.durationSeconds || 0)}</span>
                            </div>
                            <p className="text-micro text-navy-400">
                              {s.pageCount} pages &middot; Entry: {s.entryPage || "--"} &middot; {s.bounce ? "Bounced" : "Engaged"}
                            </p>
                          </div>
                        ))}
                        {(!detailVisitor.sessions || detailVisitor.sessions.length === 0) && (
                          <div className="px-4 py-5 text-center text-body-sm text-navy-400">No sessions</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Timeline */}
                  {detailTab === "timeline" && (
                    <div className="card overflow-hidden">
                      <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                        <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">
                          Events ({detailVisitor.events?.length || 0})
                        </h4>
                      </div>
                      <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-96 overflow-y-auto">
                        {detailVisitor.events?.map((e: any, i: number) => (
                          <div key={e.id || i} className="px-4 py-2 flex items-start gap-3">
                            <span className={cn("inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold mt-0.5", EVENT_TYPE_COLORS[e.eventCategory] || "bg-slate-100 text-slate-600")}>
                              {e.eventType}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-body-sm text-navy-700 dark:text-navy-300 truncate">{e.pageTitle || e.pageUrl || e.eventType}</p>
                            </div>
                            <span className="text-micro text-navy-400 shrink-0">{relativeTime(e.timestamp)}</span>
                          </div>
                        ))}
                        {(!detailVisitor.events || detailVisitor.events.length === 0) && (
                          <div className="px-4 py-5 text-center text-body-sm text-navy-400">No events</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Eye,
  Heart,
  Phone,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Package,
  Trophy,
  AlertTriangle,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function ListingPerformancePage() {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("views");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [topPerforming, setTopPerforming] = useState<any[]>([]);
  const [worstPerforming, setWorstPerforming] = useState<any[]>([]);

  const fetchPerformance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${BASE}/api/admin/listings/performance?page=${page}&limit=30&sort=${sortBy}&order=${sortOrder}`
      );
      const json = await res.json();
      if (json.success) {
        setListings(json.data.listings);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
        setTopPerforming(json.data.topPerforming || []);
        setWorstPerforming(json.data.worstPerforming || []);
      }
    } catch {
      toast.error("Failed to load performance data");
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder]);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "desc" ? "asc" : "desc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy !== field) return <ArrowUpDown size={12} className="text-navy-300" />;
    return sortOrder === "desc" ? (
      <ArrowDown size={12} className="text-accent-500" />
    ) : (
      <ArrowUp size={12} className="text-accent-500" />
    );
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Listing Performance</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Track views, engagement, and conversions across {total} active listings
        </p>
      </div>

      {/* Top / Worst Charts */}
      {!loading && (topPerforming.length > 0 || worstPerforming.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Top Performing */}
          {topPerforming.length > 0 && (
            <div className="card p-4">
              <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Trophy size={14} className="text-amber-500" /> Top Performing
              </h4>
              <div className="space-y-2">
                {topPerforming.slice(0, 5).map((l, i) => {
                  const maxViews = topPerforming[0]?.views || 1;
                  return (
                    <div key={l.id} className="flex items-center gap-3">
                      <span className="text-caption font-semibold text-navy-400 w-5 text-right">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-caption text-navy-700 dark:text-navy-300 truncate">
                          {l.title}
                        </p>
                        <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden mt-0.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(l.views / maxViews) * 100}%` }}
                            transition={{ duration: 0.6, delay: i * 0.1 }}
                            className="h-full bg-emerald-500 rounded-full"
                          />
                        </div>
                      </div>
                      <span className="text-caption font-semibold text-navy-700 dark:text-navy-200 w-16 text-right">
                        {l.views} views
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Worst Performing */}
          {worstPerforming.length > 0 && (
            <div className="card p-4">
              <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <AlertTriangle size={14} className="text-rose-500" /> Needs Optimization
              </h4>
              <div className="space-y-2">
                {worstPerforming.slice(0, 5).map((l, i) => (
                  <div key={l.id} className="flex items-center gap-3">
                    <span className="text-caption font-semibold text-navy-400 w-5 text-right">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-caption text-navy-700 dark:text-navy-300 truncate">
                        {l.title}
                      </p>
                      <p className="text-micro text-navy-400">
                        {l.category} &middot; {formatIndianPrice(l.price)}
                      </p>
                    </div>
                    <Badge variant="danger" size="sm">
                      {l.views} views
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Performance Table */}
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
                    <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">
                      Listing
                    </th>
                    <th
                      className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide cursor-pointer hover:text-accent-500 text-center"
                      onClick={() => handleSort("views")}
                    >
                      <span className="inline-flex items-center gap-1">
                        Views <SortIcon field="views" />
                      </span>
                    </th>
                    <th
                      className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide cursor-pointer hover:text-accent-500 text-center"
                      onClick={() => handleSort("favorites")}
                    >
                      <span className="inline-flex items-center gap-1">
                        Saves <SortIcon field="favorites" />
                      </span>
                    </th>
                    <th className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide text-center">
                      Phone
                    </th>
                    <th className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide text-center">
                      WhatsApp
                    </th>
                    <th className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide text-center">
                      Contacts
                    </th>
                    <th className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide text-center">
                      Conv %
                    </th>
                    <th
                      className="px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide cursor-pointer hover:text-accent-500 text-right"
                      onClick={() => handleSort("price")}
                    >
                      <span className="inline-flex items-center gap-1">
                        Price <SortIcon field="price" />
                      </span>
                    </th>
                  </tr>
                </thead>
                <motion.tbody
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  className="divide-y divide-navy-50 dark:divide-navy-800"
                >
                  {listings.map((l) => (
                    <motion.tr
                      key={l.id}
                      variants={staggerItem}
                      className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {(l.thumbnail || l.images?.[0]) && (
                            <img src={l.thumbnail || l.images[0]} alt="" loading="lazy" className="w-8 h-8 rounded object-cover shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate max-w-[200px]">
                              {l.title}
                            </p>
                            <p className="text-micro text-navy-400">
                              {l.category} &middot; {l.seller?.name}
                            </p>
                          </div>
                          {l.isFeatured && (
                            <Badge variant="warm" size="sm">Featured</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-body-sm font-semibold text-navy-700 dark:text-navy-200">
                          {l.views || 0}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-caption text-navy-500">{l.favorites || 0}</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-caption text-navy-500">{l.engagement?.phoneReveals || 0}</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-caption text-navy-500">{l.engagement?.whatsappClicks || 0}</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="text-caption text-navy-500">{l.engagement?.contacts || 0}</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={cn(
                            "text-caption font-semibold",
                            l.conversionRate >= 5
                              ? "text-emerald-600"
                              : l.conversionRate >= 2
                                ? "text-amber-600"
                                : "text-navy-400"
                          )}
                        >
                          {l.conversionRate}%
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right text-body-sm font-semibold text-navy-700 dark:text-navy-200">
                        {formatIndianPrice(l.price)}
                      </td>
                    </motion.tr>
                  ))}
                </motion.tbody>
              </table>
              {listings.length === 0 && (
                <EmptyState icon={<Package className="w-9 h-9 text-navy-400" />} title="No listings" description="No active listings to show." />
              )}
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button size="sm" variant="outline" icon={<ChevronLeft />} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Prev
              </Button>
              <span className="text-caption text-navy-500">Page {page} of {totalPages}</span>
              <Button size="sm" variant="outline" iconRight={<ChevronRight />} disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

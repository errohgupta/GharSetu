"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  MapPin,
  Search,
  Download,
  RefreshCw,
  AlertTriangle,
  Package,
  Users,
  TrendingUp,
  Tag,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface AreaRow {
  area: string;
  pincode: string;
  city: string;
  listingCount: number;
  userCount: number;
  avgPrice: number;
  categories: string[];
  searchDemand: number;
  isCoverageGap: boolean;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function exportCSV(data: any[], filename: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => {
      const val = row[h];
      return JSON.stringify(Array.isArray(val) ? val.join("; ") : val ?? "");
    }).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function formatPrice(price: number): string {
  if (price >= 100000) return `${(price / 100000).toFixed(1)}L`;
  if (price >= 1000) return `${(price / 1000).toFixed(1)}K`;
  return price.toLocaleString("en-IN");
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function AreaAnalyticsPage() {
  const [areas, setAreas] = useState<AreaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchAreas = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        type: "areas",
        page: String(page),
        limit: "50",
      });
      if (search) params.set("search", search);

      const res = await fetch(`${BASE}/api/admin/geography?${params}`);
      if (res.ok) {
        const json = await res.json();
        setAreas(json.data.areas);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchAreas();
  }, [fetchAreas]);

  const coverageGaps = areas.filter((a) => a.isCoverageGap);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Area/Pincode Analytics</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Listing distribution and coverage by area and pincode
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAreas}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => exportCSV(areas, "area-analytics")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          { label: "Total Areas", value: total, icon: MapPin },
          { label: "Coverage Gaps", value: coverageGaps.length, icon: AlertTriangle },
          { label: "Total Listings", value: areas.reduce((s, a) => s + a.listingCount, 0), icon: Package },
          { label: "Avg Price", value: `Rs ${formatPrice(areas.length ? Math.round(areas.reduce((s, a) => s + a.avgPrice, 0) / areas.length) : 0)}`, icon: Tag },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div key={stat.label} variants={staggerItem} className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={14} className="text-navy-400" />
                <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  {stat.label}
                </span>
              </div>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {typeof stat.value === "number" ? stat.value.toLocaleString("en-IN") : stat.value}
                </p>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      {/* Coverage Gaps Alert */}
      {!loading && coverageGaps.length > 0 && (
        <motion.div
          variants={staggerItem}
          className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-body-sm font-semibold text-amber-800 dark:text-amber-300">
                {coverageGaps.length} Coverage Gap{coverageGaps.length !== 1 ? "s" : ""} Detected
              </h3>
              <p className="text-caption text-amber-600 dark:text-amber-400 mt-1">
                These areas have high search demand but few listings. Consider targeting sellers in these areas.
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                {coverageGaps.slice(0, 5).map((gap) => (
                  <span
                    key={`${gap.area}-${gap.pincode}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                  >
                    <MapPin size={9} />
                    {gap.area}, {gap.city}
                  </span>
                ))}
                {coverageGaps.length > 5 && (
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 self-center">
                    +{coverageGaps.length - 5} more
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by pincode or area name..."
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-navy-50 dark:bg-navy-800/60 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500/20 transition-colors"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Area</th>
                    <th className="text-left px-5 py-3">Pincode</th>
                    <th className="text-left px-5 py-3">City</th>
                    <th className="text-left px-5 py-3">Listings</th>
                    <th className="text-left px-5 py-3">Users</th>
                    <th className="text-left px-5 py-3">Avg Price</th>
                    <th className="text-left px-5 py-3">Categories</th>
                    <th className="text-left px-5 py-3">Search Demand</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {areas.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-body-sm text-navy-400">
                        No area data available
                      </td>
                    </tr>
                  ) : (
                    areas.map((area, idx) => (
                      <tr
                        key={`${area.area}-${area.pincode}-${idx}`}
                        className={cn(
                          "hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors",
                          area.isCoverageGap && "bg-amber-50/60 dark:bg-amber-900/10"
                        )}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            {area.isCoverageGap && (
                              <AlertTriangle size={11} className="text-amber-500 shrink-0" />
                            )}
                            <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">
                              {area.area}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className="text-body-sm text-navy-600 dark:text-navy-400 font-mono text-[11px]">
                            {area.pincode || "N/A"}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            <MapPin size={10} className="text-accent-500" />
                            <span className="text-body-sm text-navy-600 dark:text-navy-400">
                              {area.city}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                          {area.listingCount}
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                          {area.userCount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                          Rs {formatPrice(area.avgPrice)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {area.categories.slice(0, 3).map((cat) => (
                              <span
                                key={cat}
                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-navy-100 dark:bg-navy-800 text-navy-500 dark:text-navy-400"
                              >
                                {cat}
                              </span>
                            ))}
                            {area.categories.length > 3 && (
                              <span className="text-[9px] text-navy-400">+{area.categories.length - 3}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <TrendingUp size={11} className={cn(
                              area.searchDemand > 10 ? "text-emerald-500" : "text-navy-400"
                            )} />
                            <span className="text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                              {area.searchDemand}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-navy-100 dark:border-navy-800">
                <span className="text-caption text-navy-400">Page {page} of {totalPages}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 rounded-lg text-body-sm font-medium bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 disabled:opacity-40 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 rounded-lg text-body-sm font-medium bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 disabled:opacity-40 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

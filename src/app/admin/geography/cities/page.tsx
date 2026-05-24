"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Search,
  Download,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Users,
  Package,
  Clock,
  ArrowUpDown,
  BarChart3,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface CityRow {
  city: string;
  totalVisitors: number;
  registeredUsers: number;
  activeVisitors: number;
  listings: number;
  avgSessionDuration: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  if (!seconds) return "0s";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function exportCSV(data: any[], filename: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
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

type SortKey = "city" | "totalVisitors" | "registeredUsers" | "activeVisitors" | "listings" | "avgSessionDuration";

// ─── Component ──────────────────────────────────────────────────────────────

export default function CityBreakdownPage() {
  const [cities, setCities] = useState<CityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("totalVisitors");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedCity, setExpandedCity] = useState<string | null>(null);
  const [compareCities, setCompareCities] = useState<string[]>([]);

  const fetchCities = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        type: "cities",
        page: String(page),
        limit: "50",
        sortBy,
        sortDir,
      });
      if (search) params.set("search", search);

      const res = await fetch(`${BASE}/api/admin/geography?${params}`);
      if (res.ok) {
        const json = await res.json();
        setCities(json.data.cities);
        setTotalPages(json.data.totalPages);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [page, search, sortBy, sortDir]);

  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortBy(key);
      setSortDir("desc");
    }
    setPage(1);
  };

  const toggleCompare = (city: string) => {
    setCompareCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : prev.length < 4 ? [...prev, city] : prev
    );
  };

  const comparedData = cities.filter((c) => compareCities.includes(c.city));
  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortBy !== col) return <ArrowUpDown size={10} className="text-navy-400 ml-1" />;
    return sortDir === "asc" ? <ChevronUp size={10} className="text-accent-500 ml-1" /> : <ChevronDown size={10} className="text-accent-500 ml-1" />;
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">City Breakdown</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Detailed statistics for each city
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchCities}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => exportCSV(cities, "city-breakdown")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search cities..."
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-navy-50 dark:bg-navy-800/60 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:border-accent-500 focus:ring-1 focus:ring-accent-500/20 transition-colors"
        />
      </div>

      {/* Comparison bar */}
      {compareCities.length > 0 && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300">
              Comparing {compareCities.length} cities
            </h3>
            <button
              onClick={() => setCompareCities([])}
              className="text-caption text-accent-500 hover:text-accent-600 transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {comparedData.map((city) => (
              <div key={city.city} className="rounded-xl bg-navy-50 dark:bg-navy-800/60 p-3">
                <p className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-2">{city.city}</p>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div><span className="text-navy-400">Visitors:</span> <span className="font-semibold text-navy-700 dark:text-navy-300">{city.totalVisitors}</span></div>
                  <div><span className="text-navy-400">Active:</span> <span className="font-semibold text-navy-700 dark:text-navy-300">{city.activeVisitors}</span></div>
                  <div><span className="text-navy-400">Listings:</span> <span className="font-semibold text-navy-700 dark:text-navy-300">{city.listings}</span></div>
                  <div><span className="text-navy-400">Avg Session:</span> <span className="font-semibold text-navy-700 dark:text-navy-300">{formatDuration(city.avgSessionDuration)}</span></div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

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
                    <th className="text-left px-5 py-3 w-8">
                      <BarChart3 size={12} className="text-navy-400" />
                    </th>
                    {[
                      { key: "city" as SortKey, label: "City" },
                      { key: "totalVisitors" as SortKey, label: "Total Visitors" },
                      { key: "registeredUsers" as SortKey, label: "Registered" },
                      { key: "activeVisitors" as SortKey, label: "Active" },
                      { key: "listings" as SortKey, label: "Listings" },
                      { key: "avgSessionDuration" as SortKey, label: "Avg Session" },
                    ].map((col) => (
                      <th
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        className="text-left px-5 py-3 cursor-pointer hover:text-navy-700 dark:hover:text-navy-200 transition-colors select-none"
                      >
                        <div className="flex items-center">
                          {col.label}
                          <SortIcon col={col.key} />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {cities.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-body-sm text-navy-400">
                        No cities found
                      </td>
                    </tr>
                  ) : (
                    cities.map((city) => (
                      <tr
                        key={city.city}
                        className={cn(
                          "hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors",
                          compareCities.includes(city.city) && "bg-accent-50/30 dark:bg-accent-900/10"
                        )}
                      >
                        <td className="px-5 py-3">
                          <input
                            type="checkbox"
                            checked={compareCities.includes(city.city)}
                            onChange={() => toggleCompare(city.city)}
                            className="w-3.5 h-3.5 rounded border-navy-300 text-accent-500 focus:ring-accent-500"
                          />
                        </td>
                        <td className="px-5 py-3">
                          <button
                            onClick={() => setExpandedCity(expandedCity === city.city ? null : city.city)}
                            className="flex items-center gap-1.5 text-body-sm font-medium text-navy-700 dark:text-navy-300 hover:text-accent-500 transition-colors"
                          >
                            <MapPin size={12} className="text-accent-500" />
                            {city.city}
                          </button>
                        </td>
                        <td className="px-5 py-3 text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                          {city.totalVisitors.toLocaleString("en-IN")}
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                          {city.registeredUsers.toLocaleString("en-IN")}
                        </td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1 text-body-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {city.activeVisitors.toLocaleString("en-IN")}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                          {city.listings.toLocaleString("en-IN")}
                        </td>
                        <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                          {formatDuration(city.avgSessionDuration)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Expanded city detail */}
            <AnimatePresence>
              {expandedCity && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-navy-100 dark:border-navy-800 overflow-hidden"
                >
                  {(() => {
                    const city = cities.find((c) => c.city === expandedCity);
                    if (!city) return null;
                    const maxMetric = Math.max(city.totalVisitors, city.listings, 1);
                    return (
                      <div className="px-5 py-4 bg-navy-50/50 dark:bg-navy-800/20">
                        <h3 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-3">
                          {city.city} - Detailed Stats
                        </h3>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          {[
                            { label: "Total Visitors", value: city.totalVisitors, icon: Users, color: "accent" },
                            { label: "Registered Users", value: city.registeredUsers, icon: Users, color: "violet" },
                            { label: "Active Users", value: city.activeVisitors, icon: Eye, color: "emerald" },
                            { label: "Listings", value: city.listings, icon: Package, color: "amber" },
                          ].map((stat) => {
                            const Icon = stat.icon;
                            const pct = Math.max((stat.value / maxMetric) * 100, 3);
                            return (
                              <div key={stat.label} className="rounded-xl bg-white dark:bg-navy-900 p-3 border border-navy-100 dark:border-navy-800">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Icon size={12} className="text-navy-400" />
                                  <span className="text-[10px] text-navy-500 font-medium">{stat.label}</span>
                                </div>
                                <p className="text-lg font-display text-navy-900 dark:text-navy-100 tabular-nums">{stat.value.toLocaleString("en-IN")}</p>
                                <div className="h-1.5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden mt-1">
                                  <div
                                    className={cn(
                                      "h-full rounded-full",
                                      stat.color === "accent" && "bg-accent-500",
                                      stat.color === "violet" && "bg-violet-500",
                                      stat.color === "emerald" && "bg-emerald-500",
                                      stat.color === "amber" && "bg-amber-500"
                                    )}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </motion.div>
              )}
            </AnimatePresence>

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

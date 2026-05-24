"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  IndianRupee,
  ArrowUpDown,
  MapPin,
  Tag,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function PricingAnalyticsPage() {
  const [categoryStats, setCategoryStats] = useState<any[]>([]);
  const [histogram, setHistogram] = useState<any[]>([]);
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [trends, setTrends] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const fetchPricing = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.set("category", selectedCategory);
      const res = await fetch(`${BASE}/api/admin/listings/pricing?${params}`);
      const json = await res.json();
      if (json.success) {
        setCategoryStats(json.data.categoryStats);
        setHistogram(json.data.histogram);
        setAnomalies(json.data.priceAnomalies);
        setTrends(json.data.trends);
      }
    } catch {
      toast.error("Failed to load pricing data");
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchPricing();
  }, [fetchPricing]);

  // Find max for bar chart scaling
  const maxAvgPrice = Math.max(...categoryStats.map((c) => c.avgPrice), 1);
  const maxHistCount = Math.max(...histogram.map((h) => h.count), 1);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Price Analytics</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Pricing trends, distributions, and anomalies across categories
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-48 bg-navy-100 dark:bg-navy-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Average Price by Category (bar chart) */}
          <div className="card p-5">
            <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-4 flex items-center gap-2">
              <BarChart3 size={14} /> Average Price by Category
            </h4>
            {categoryStats.length === 0 ? (
              <p className="text-body-sm text-navy-400 text-center py-6">No pricing data available</p>
            ) : (
              <div className="space-y-3">
                {categoryStats.map((c) => (
                  <div
                    key={c.categorySlug}
                    className={cn(
                      "flex items-center gap-3 cursor-pointer group",
                      selectedCategory === c.categorySlug && "ring-2 ring-accent-500 rounded-lg p-1 -m-1"
                    )}
                    onClick={() => setSelectedCategory(selectedCategory === c.categorySlug ? "" : c.categorySlug)}
                  >
                    <span className="text-caption text-navy-500 w-32 truncate text-right group-hover:text-accent-600">
                      {c.category}
                    </span>
                    <div className="flex-1 h-7 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden relative">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(c.avgPrice / maxAvgPrice) * 100}%` }}
                        transition={{ duration: 0.6 }}
                        className="h-full bg-gradient-to-r from-accent-500 to-accent-600 rounded-full"
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-navy-700 dark:text-navy-200 mix-blend-difference">
                        {formatIndianPrice(c.avgPrice)}
                      </span>
                    </div>
                    <div className="text-right w-20 shrink-0">
                      <p className="text-micro text-navy-400">{c.count} listings</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Price Distribution Histogram (if category selected) */}
          {selectedCategory && histogram.length > 0 && (
            <div className="card p-5">
              <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-4 flex items-center gap-2">
                <IndianRupee size={14} /> Price Distribution:{" "}
                {categoryStats.find((c) => c.categorySlug === selectedCategory)?.category || selectedCategory}
              </h4>
              <div className="flex items-end gap-1 h-40">
                {histogram.map((bucket, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[9px] text-navy-400">{bucket.count}</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${(bucket.count / maxHistCount) * 100}%` }}
                      transition={{ duration: 0.4, delay: i * 0.03 }}
                      className="w-full bg-accent-500 rounded-t min-h-[2px]"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[9px] text-navy-400">{formatIndianPrice(histogram[0]?.min || 0)}</span>
                <span className="text-[9px] text-navy-400">{formatIndianPrice(histogram[histogram.length - 1]?.max || 0)}</span>
              </div>
            </div>
          )}

          {/* Category Stats Table */}
          <div className="card rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
              <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">
                Category Price Summary
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                    <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Category</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Avg</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Median</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Min</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Max</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Std Dev</th>
                    <th className="text-center px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-50 dark:divide-navy-800">
                  {categoryStats.map((c) => (
                    <tr
                      key={c.categorySlug}
                      className={cn(
                        "hover:bg-navy-50/50 dark:hover:bg-navy-800/20 transition-colors cursor-pointer",
                        selectedCategory === c.categorySlug && "bg-accent-50/50 dark:bg-accent-900/10"
                      )}
                      onClick={() => setSelectedCategory(selectedCategory === c.categorySlug ? "" : c.categorySlug)}
                    >
                      <td className="px-4 py-2.5 text-body-sm font-medium text-navy-900 dark:text-navy-100">{c.category}</td>
                      <td className="px-3 py-2.5 text-right text-body-sm font-semibold text-accent-600">{formatIndianPrice(c.avgPrice)}</td>
                      <td className="px-3 py-2.5 text-right text-caption text-navy-500">{formatIndianPrice(c.medianPrice)}</td>
                      <td className="px-3 py-2.5 text-right text-caption text-navy-400">{formatIndianPrice(c.minPrice)}</td>
                      <td className="px-3 py-2.5 text-right text-caption text-navy-400">{formatIndianPrice(c.maxPrice)}</td>
                      <td className="px-3 py-2.5 text-right text-caption text-navy-400">{formatIndianPrice(c.stdDev)}</td>
                      <td className="px-3 py-2.5 text-center text-caption text-navy-500">{c.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Price Anomalies */}
          <div className="card rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
              <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                <AlertTriangle size={14} className="text-rose-500" /> Price Anomalies
              </h4>
              <Badge variant="danger" size="sm">{anomalies.length} flagged</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                    <th className="text-left px-4 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Listing</th>
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Category</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Price</th>
                    <th className="text-right px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Cat Avg</th>
                    <th className="text-center px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Deviation</th>
                    <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Seller</th>
                  </tr>
                </thead>
                <motion.tbody variants={staggerContainer} initial="hidden" animate="visible" className="divide-y divide-navy-50 dark:divide-navy-800">
                  {anomalies.map((a) => (
                    <motion.tr
                      key={a.id}
                      variants={staggerItem}
                      className={cn(
                        "transition-colors",
                        a.direction === "above"
                          ? "bg-rose-50/30 dark:bg-rose-950/10"
                          : "bg-amber-50/30 dark:bg-amber-950/10"
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate max-w-[200px]">{a.title}</p>
                      </td>
                      <td className="px-3 py-2.5 text-caption text-navy-500">{a.category}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span className={cn(
                          "text-body-sm font-semibold",
                          a.direction === "above" ? "text-rose-600" : "text-amber-600"
                        )}>
                          {formatIndianPrice(a.price)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-caption text-navy-400">
                        {formatIndianPrice(a.categoryAvg)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <Badge
                          variant={a.direction === "above" ? "danger" : "warning"}
                          size="sm"
                          icon={a.direction === "above" ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                        >
                          {a.deviation > 0 ? "+" : ""}{a.deviation} SD
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-caption text-navy-500">{a.seller?.name || "--"}</td>
                    </motion.tr>
                  ))}
                </motion.tbody>
              </table>
              {anomalies.length === 0 && (
                <div className="px-4 py-8 text-center text-body-sm text-navy-400">
                  No price anomalies detected
                </div>
              )}
            </div>
          </div>

          {/* Price Trends Over Time */}
          {Object.keys(trends).length > 0 && (
            <div className="card p-5">
              <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-4 flex items-center gap-2">
                <TrendingUp size={14} /> Price Trends (Last 6 Months)
              </h4>
              <div className="space-y-4">
                {Object.entries(trends)
                  .slice(0, 6)
                  .map(([catSlug, dataPoints]) => {
                    if (dataPoints.length < 2) return null;
                    const first = dataPoints[0]?.avgPrice || 0;
                    const last = dataPoints[dataPoints.length - 1]?.avgPrice || 0;
                    const change = first > 0 ? ((last - first) / first) * 100 : 0;
                    const isUp = change >= 0;
                    const maxPrice = Math.max(...dataPoints.map((d: any) => d.avgPrice));

                    return (
                      <div key={catSlug} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-body-sm font-medium text-navy-700 dark:text-navy-200">
                            {dataPoints[0]?.category || catSlug}
                          </span>
                          <span className={cn("text-caption font-semibold", isUp ? "text-emerald-600" : "text-rose-600")}>
                            {isUp ? "+" : ""}{change.toFixed(1)}%
                          </span>
                        </div>
                        {/* Mini sparkline */}
                        <div className="flex items-end gap-0.5 h-8">
                          {dataPoints.map((dp: any, i: number) => (
                            <div key={i} className="flex-1 flex flex-col items-center">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${(dp.avgPrice / maxPrice) * 100}%` }}
                                transition={{ duration: 0.3, delay: i * 0.05 }}
                                className={cn("w-full rounded-sm min-h-[2px]", isUp ? "bg-emerald-400" : "bg-rose-400")}
                              />
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between text-[9px] text-navy-400">
                          {dataPoints.map((dp: any) => (
                            <span key={dp.month}>{dp.month}</span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

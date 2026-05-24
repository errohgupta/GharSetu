"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Monitor,
  Smartphone,
  Download,
  RefreshCw,
  Maximize,
  RotateCcw,
  Grid,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ───────���──────────────────���───────────────────────────────────────

interface ScreenData {
  viewports: Array<{ width: number; height: number; count: number }>;
  topResolutions: Array<{ resolution: string; width: number; height: number; count: number }>;
  orientation: { portrait: number; landscape: number; portraitPercent: number; landscapePercent: number };
  pixelRatios: Array<{ ratio: number; count: number }>;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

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

// ─── Component ────���──────────────────────��──────────────────────────────────

export default function ScreenSizesPage() {
  const [data, setData] = useState<ScreenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/api/admin/devices?type=screens&days=${days}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalOrientation = (data?.orientation?.portrait || 0) + (data?.orientation?.landscape || 0);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Screen Sizes</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Viewport dimensions, orientation, and pixel ratios
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 px-3 pr-8 rounded-lg bg-navy-100 dark:bg-navy-800 border border-navy-200 dark:border-navy-700 text-body-sm text-navy-700 dark:text-navy-300 focus:outline-none focus:border-accent-500 transition-colors appearance-none"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button onClick={fetchData} className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors">
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => data && exportCSV(data.topResolutions, "screen-sizes")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-body-sm font-medium text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700 transition-colors"
          >
            <Download size={14} />
            CSV
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div variants={staggerItem} className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Grid size={14} className="text-navy-400" />
            <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">Unique Viewports</span>
          </div>
          {loading ? <Skeleton className="h-8 w-12" /> : (
            <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
              {data?.viewports?.length || 0}
            </p>
          )}
        </motion.div>
        <motion.div variants={staggerItem} className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Smartphone size={14} className="text-navy-400" />
            <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">Portrait</span>
          </div>
          {loading ? <Skeleton className="h-8 w-12" /> : (
            <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
              {data?.orientation?.portraitPercent || 0}%
            </p>
          )}
        </motion.div>
        <motion.div variants={staggerItem} className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Monitor size={14} className="text-navy-400" />
            <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">Landscape</span>
          </div>
          {loading ? <Skeleton className="h-8 w-12" /> : (
            <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
              {data?.orientation?.landscapePercent || 0}%
            </p>
          )}
        </motion.div>
        <motion.div variants={staggerItem} className="card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Maximize size={14} className="text-navy-400" />
            <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">Pixel Ratios</span>
          </div>
          {loading ? <Skeleton className="h-8 w-12" /> : (
            <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
              {data?.pixelRatios?.length || 0}
            </p>
          )}
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Viewport scatter/grid visualization */}
        <motion.div variants={staggerItem} className="card overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Viewport Distribution</h2>
            <Grid size={16} className="text-navy-400" />
          </div>
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[300px] w-full" variant="rectangular" />
            ) : (
              <div className="relative">
                <svg viewBox="0 0 500 300" className="w-full" style={{ maxHeight: "350px" }}>
                  {/* Grid lines */}
                  {[0, 100, 200, 300, 400, 500].map((x) => (
                    <line key={`x-${x}`} x1={x} y1={0} x2={x} y2={300} stroke="currentColor" strokeWidth="0.5" className="text-navy-200 dark:text-navy-700" opacity={0.3} />
                  ))}
                  {[0, 75, 150, 225, 300].map((y) => (
                    <line key={`y-${y}`} x1={0} y1={y} x2={500} y2={y} stroke="currentColor" strokeWidth="0.5" className="text-navy-200 dark:text-navy-700" opacity={0.3} />
                  ))}

                  {/* Axis labels */}
                  <text x="250" y={295} textAnchor="middle" className="fill-navy-400" style={{ fontSize: "8px" }}>Width (px)</text>
                  <text x={10} y={150} textAnchor="middle" className="fill-navy-400" style={{ fontSize: "8px", transform: "rotate(-90deg)", transformOrigin: "10px 150px" }}>Height (px)</text>

                  {/* Width scale labels */}
                  {[0, 500, 1000, 1500, 2000].map((w, i) => (
                    <text key={w} x={i * 125} y={290} textAnchor="middle" className="fill-navy-400" style={{ fontSize: "6px" }}>{w}</text>
                  ))}

                  {/* Height scale labels */}
                  {[0, 500, 1000, 1500].map((h, i) => (
                    <text key={h} x={15} y={270 - i * 80} textAnchor="start" className="fill-navy-400" style={{ fontSize: "6px" }}>{h}</text>
                  ))}

                  {/* Dots */}
                  {(data?.viewports || []).map((vp, i) => {
                    const maxCount = Math.max(...(data?.viewports || []).map((v) => v.count), 1);
                    const x = Math.min((vp.width / 2000) * 480, 490) + 10;
                    const y = Math.max(270 - (vp.height / 1500) * 240, 10);
                    const r = Math.max(2, (vp.count / maxCount) * 12);
                    const opacity = Math.max(0.3, vp.count / maxCount);

                    return (
                      <g key={i}>
                        <circle
                          cx={x}
                          cy={y}
                          r={r}
                          fill="#f97316"
                          opacity={opacity}
                          className="cursor-pointer"
                        >
                          <title>{`${vp.width}x${vp.height} (${vp.count} sessions)`}</title>
                        </circle>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </div>
        </motion.div>

        {/* Top 10 Resolutions */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top 10 Screen Resolutions</h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    <th className="text-left px-5 py-3">Rank</th>
                    <th className="text-left px-5 py-3">Resolution</th>
                    <th className="text-left px-5 py-3">Sessions</th>
                    <th className="text-left px-5 py-3">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                  {(data?.topResolutions || []).length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-10 text-center text-body-sm text-navy-400">No data</td></tr>
                  ) : (
                    (() => {
                      const totalRes = (data?.topResolutions || []).reduce((s, r) => s + r.count, 0);
                      return (data?.topResolutions || []).map((res, i) => (
                        <tr key={res.resolution} className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors">
                          <td className="px-5 py-3">
                            <span className={cn(
                              "inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold",
                              i < 3 ? "bg-accent-100 dark:bg-accent-900/30 text-accent-600" : "bg-navy-100 dark:bg-navy-800 text-navy-500"
                            )}>
                              {i + 1}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              {res.height > res.width ? (
                                <Smartphone size={12} className="text-navy-400" />
                              ) : (
                                <Monitor size={12} className="text-navy-400" />
                              )}
                              <span className="text-body-sm font-mono text-navy-700 dark:text-navy-300">
                                {res.resolution}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                            {res.count.toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3 w-32">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-accent-500"
                                  style={{ width: `${totalRes ? (res.count / totalRes) * 100 : 0}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-navy-400 tabular-nums w-8">
                                {totalRes ? Math.round((res.count / totalRes) * 100) : 0}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        <div className="space-y-6">
          {/* Portrait vs Landscape */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <RotateCcw size={16} className="text-navy-400" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">Portrait vs Landscape</h2>
            </div>
            <div className="p-5">
              {loading ? (
                <Skeleton className="h-20 w-full" variant="rectangular" />
              ) : (
                <div className="space-y-4">
                  <div className="flex h-8 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${data?.orientation?.portraitPercent || 0}%` }}
                      transition={{ duration: 0.7 }}
                      className="h-full bg-orange-500 flex items-center justify-center"
                    >
                      {(data?.orientation?.portraitPercent || 0) > 15 && (
                        <span className="text-[10px] font-bold text-white">{data?.orientation?.portraitPercent}%</span>
                      )}
                    </motion.div>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${data?.orientation?.landscapePercent || 0}%` }}
                      transition={{ duration: 0.7, delay: 0.1 }}
                      className="h-full bg-indigo-500 flex items-center justify-center"
                    >
                      {(data?.orientation?.landscapePercent || 0) > 15 && (
                        <span className="text-[10px] font-bold text-white">{data?.orientation?.landscapePercent}%</span>
                      )}
                    </motion.div>
                  </div>
                  <div className="flex justify-between">
                    <div className="flex items-center gap-1.5">
                      <Smartphone size={14} className="text-orange-500" />
                      <span className="text-body-sm text-navy-600 dark:text-navy-400">
                        Portrait: {data?.orientation?.portrait || 0}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Monitor size={14} className="text-indigo-500" />
                      <span className="text-body-sm text-navy-600 dark:text-navy-400">
                        Landscape: {data?.orientation?.landscape || 0}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Pixel Ratio Distribution */}
          <motion.div variants={staggerItem} className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
              <Maximize size={16} className="text-navy-400" />
              <h2 className="text-h3 text-navy-900 dark:text-navy-100">Pixel Ratio Distribution</h2>
            </div>
            <div className="p-5">
              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-5 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(data?.pixelRatios || []).length === 0 ? (
                    <p className="text-body-sm text-navy-400 text-center py-4">No data</p>
                  ) : (
                    (() => {
                      const maxPR = Math.max(...(data?.pixelRatios || []).map((p) => p.count), 1);
                      const totalPR = (data?.pixelRatios || []).reduce((s, p) => s + p.count, 0);
                      return (data?.pixelRatios || []).map((pr, i) => {
                        const pct = Math.max((pr.count / maxPR) * 100, 3);
                        return (
                          <div key={pr.ratio} className="flex items-center gap-3">
                            <span className="text-[11px] font-mono text-navy-500 w-10 text-right shrink-0">
                              {pr.ratio}x
                            </span>
                            <div className="flex-1 h-5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.5, delay: i * 0.05 }}
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-violet-400"
                              />
                            </div>
                            <span className="text-[10px] text-navy-400 tabular-nums w-12">
                              {pr.count} ({totalPR ? Math.round((pr.count / totalPR) * 100) : 0}%)
                            </span>
                          </div>
                        );
                      });
                    })()
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

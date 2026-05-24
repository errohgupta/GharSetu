"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  MapPin,
  Globe,
  Users,
  Download,
  RefreshCw,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface CityData {
  city: string;
  totalVisitors: number;
  activeVisitors: number;
  registeredUsers: number;
}

// ─── Indian city approximate SVG positions (normalized 0-100) ───────────────

const CITY_POSITIONS: Record<string, { x: number; y: number }> = {
  Mumbai: { x: 32, y: 60 },
  Delhi: { x: 42, y: 24 },
  Bangalore: { x: 40, y: 78 },
  Chennai: { x: 48, y: 78 },
  Kolkata: { x: 65, y: 42 },
  Hyderabad: { x: 43, y: 65 },
  Pune: { x: 34, y: 62 },
  Ahmedabad: { x: 30, y: 42 },
  Jaipur: { x: 38, y: 30 },
  Lucknow: { x: 50, y: 30 },
  Chandigarh: { x: 40, y: 18 },
  Bhopal: { x: 42, y: 45 },
  Patna: { x: 58, y: 32 },
  Kochi: { x: 38, y: 88 },
  Indore: { x: 37, y: 45 },
  Nagpur: { x: 43, y: 52 },
  Surat: { x: 30, y: 50 },
  Visakhapatnam: { x: 52, y: 62 },
  Coimbatore: { x: 40, y: 84 },
  Guwahati: { x: 72, y: 30 },
};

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

function getDensityColor(ratio: number): string {
  if (ratio >= 0.8) return "#ef4444";
  if (ratio >= 0.6) return "#f97316";
  if (ratio >= 0.4) return "#f59e0b";
  if (ratio >= 0.2) return "#84cc16";
  return "#22d3ee";
}

function getDensityBg(ratio: number): string {
  if (ratio >= 0.8) return "bg-rose-500";
  if (ratio >= 0.6) return "bg-orange-500";
  if (ratio >= 0.4) return "bg-amber-500";
  if (ratio >= 0.2) return "bg-lime-500";
  return "bg-cyan-500";
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function HeatMapPage() {
  const [cities, setCities] = useState<CityData[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/api/admin/geography?type=heatmap&days=${days}`);
      if (res.ok) {
        const json = await res.json();
        setCities(json.data.cities);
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

  const maxVisitors = Math.max(...cities.map((c) => c.totalVisitors), 1);
  const totalVisitors = cities.reduce((s, c) => s + c.totalVisitors, 0);
  const totalActive = cities.reduce((s, c) => s + c.activeVisitors, 0);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">User Heat Map</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Geographic distribution of visitors across India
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
          <button
            onClick={fetchData}
            className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => exportCSV(cities, "heatmap-cities")}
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
        className="grid grid-cols-3 gap-4"
      >
        {[
          { label: "Total Visitors", value: totalVisitors, icon: Users },
          { label: "Active (24h)", value: totalActive, icon: Activity },
          { label: "Cities", value: cities.length, icon: Globe },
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
                  {stat.value.toLocaleString("en-IN")}
                </p>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SVG India Map */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">India - City Distribution</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center h-[400px]">
                <Skeleton className="h-[380px] w-[300px]" variant="rectangular" />
              </div>
            ) : (
              <div className="relative">
                <svg viewBox="0 0 100 100" className="w-full max-w-[400px] mx-auto" style={{ aspectRatio: "1" }}>
                  {/* Simplified India outline */}
                  <path
                    d="M35,8 L42,5 L52,8 L58,12 L65,15 L72,20 L78,28 L75,32 L70,35 L68,42 L65,48 L60,52 L55,58 L52,62 L50,68 L48,72 L46,78 L44,82 L42,86 L40,90 L38,92 L35,88 L32,82 L30,76 L28,70 L26,64 L25,58 L24,52 L23,46 L22,40 L24,34 L26,28 L28,22 L30,16 L32,12 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                    className="text-navy-300 dark:text-navy-600"
                    opacity={0.5}
                  />

                  {/* City dots */}
                  {cities.map((city) => {
                    const pos = CITY_POSITIONS[city.city];
                    if (!pos) return null;
                    const ratio = city.totalVisitors / maxVisitors;
                    const radius = Math.max(1.2, ratio * 4);
                    const color = getDensityColor(ratio);
                    const isHovered = hoveredCity === city.city;

                    return (
                      <g key={city.city}>
                        {/* Pulse ring for top city */}
                        {ratio >= 0.8 && (
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r={radius + 2}
                            fill="none"
                            stroke={color}
                            strokeWidth="0.3"
                            opacity={0.4}
                          >
                            <animate
                              attributeName="r"
                              from={String(radius + 1)}
                              to={String(radius + 4)}
                              dur="2s"
                              repeatCount="indefinite"
                            />
                            <animate
                              attributeName="opacity"
                              from="0.4"
                              to="0"
                              dur="2s"
                              repeatCount="indefinite"
                            />
                          </circle>
                        )}
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={isHovered ? radius + 1.5 : radius}
                          fill={color}
                          opacity={isHovered ? 0.9 : 0.7}
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredCity(city.city)}
                          onMouseLeave={() => setHoveredCity(null)}
                        />
                        {/* Label for top cities or hovered */}
                        {(ratio >= 0.4 || isHovered) && (
                          <text
                            x={pos.x}
                            y={pos.y - radius - 1.5}
                            textAnchor="middle"
                            className="text-navy-700 dark:text-navy-200 pointer-events-none"
                            style={{ fontSize: "2.5px", fontWeight: 600 }}
                          >
                            {city.city}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Tooltip */}
                {hoveredCity && (
                  <div className="absolute bottom-2 left-2 right-2 bg-white dark:bg-navy-900 shadow-elevated rounded-xl p-3 border border-navy-100 dark:border-navy-800">
                    {(() => {
                      const city = cities.find((c) => c.city === hoveredCity);
                      if (!city) return null;
                      return (
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">{city.city}</p>
                            <p className="text-caption text-navy-400">{city.totalVisitors} visitors</p>
                          </div>
                          <div className="text-right">
                            <p className="text-caption text-navy-400">{city.activeVisitors} active</p>
                            <p className="text-caption text-navy-400">{city.registeredUsers} registered</p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Legend */}
                <div className="flex items-center justify-center gap-3 mt-4">
                  <span className="text-[10px] text-navy-400">Low</span>
                  {["bg-cyan-500", "bg-lime-500", "bg-amber-500", "bg-orange-500", "bg-rose-500"].map((bg, i) => (
                    <div key={i} className={cn("w-5 h-2 rounded-sm", bg)} />
                  ))}
                  <span className="text-[10px] text-navy-400">High</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* City density table */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top 20 Cities by User Density</h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[500px] overflow-y-auto">
              {cities.length === 0 ? (
                <div className="px-5 py-10 text-center text-body-sm text-navy-400">
                  No city data available
                </div>
              ) : (
                cities.map((city, i) => {
                  const ratio = city.totalVisitors / maxVisitors;
                  const pct = Math.max(ratio * 100, 3);
                  return (
                    <div
                      key={city.city}
                      className={cn(
                        "px-5 py-3 transition-colors",
                        hoveredCity === city.city && "bg-accent-50/30 dark:bg-accent-900/10"
                      )}
                      onMouseEnter={() => setHoveredCity(city.city)}
                      onMouseLeave={() => setHoveredCity(null)}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-body-sm font-bold text-navy-400 w-5 tabular-nums">{i + 1}</span>
                          <MapPin size={12} className="text-accent-500" />
                          <span className="text-body-sm font-medium text-navy-700 dark:text-navy-300">{city.city}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-[10px] text-navy-400">
                            {city.activeVisitors} active
                          </span>
                          <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                            {city.totalVisitors.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden ml-7">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, delay: i * 0.04 }}
                          className={cn("h-full rounded-full", getDensityBg(ratio))}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

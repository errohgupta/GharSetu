"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { MapPin, Package, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import { getAllListings } from "@/lib/api-client";
import EmptyState from "@/components/ui/EmptyState";
import type { Listing } from "@/types";

const JAIPUR_AREAS = [
  "Mansarovar", "Malviya Nagar", "Vaishali Nagar", "Jagatpura", "C-Scheme",
  "Raja Park", "Tonk Road", "Jhotwara", "Sanganer", "Sodala",
  "Bani Park", "Ajmer Road", "Sitapura", "Pratap Nagar", "Durgapura",
  "Murlipura", "Vidhyadhar Nagar", "Amber", "Shyam Nagar", "Lal Kothi",
  "Gopalpura", "Amer Road", "Kalwar Road", "New Sanganer Road", "Nirman Nagar",
];

export default function LocationManagement() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    getAllListings()
      .then(setListings)
      .finally(() => setLoading(false));
  }, []);

  const areaData = useMemo(() => {
    const map: Record<string, { count: number; active: number; pincodes: Set<string> }> = {};
    listings.forEach((l) => {
      const area = l.location?.area || "Other";
      if (!map[area]) map[area] = { count: 0, active: 0, pincodes: new Set() };
      map[area].count++;
      if (l.status === "active") map[area].active++;
      if (l.location.pincode) map[area].pincodes.add(l.location.pincode);
    });
    return Object.entries(map)
      .map(([area, data]) => ({
        area,
        total: data.count,
        active: data.active,
        pincodes: Array.from(data.pincodes),
      }))
      .sort((a, b) => b.total - a.total);
  }, [listings]);

  const filtered = search
    ? areaData.filter((a) => a.area.toLowerCase().includes(search.toLowerCase()))
    : areaData;

  const maxCount = areaData[0]?.total || 1;

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-56 bg-navy-200 dark:bg-navy-700 rounded animate-pulse" />
          <div className="h-4 w-80 bg-navy-100 dark:bg-navy-800 rounded animate-pulse mt-2" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-10 w-64 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Location Management</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Jaipur areas and neighborhoods with listing distribution
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{areaData.length}</p>
          <p className="text-caption text-navy-500">Active Areas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{listings.length}</p>
          <p className="text-caption text-navy-500">Total Listings</p>
        </div>
        <div className="card p-4 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">
            {new Set(listings.map((l) => l.location.pincode)).size}
          </p>
          <p className="text-caption text-navy-500">Unique Pincodes</p>
        </div>
        <div className="card p-4 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">
            {new Set(listings.map((l) => l.location.city)).size}
          </p>
          <p className="text-caption text-navy-500">Cities</p>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-md relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
        <input
          type="text"
          placeholder="Search areas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-10 pl-10 pr-4 rounded-xl text-body-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
        />
      </div>

      {/* Area Distribution */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Area Distribution</h2>
        </div>
        <div className="divide-y divide-navy-100 dark:divide-navy-800">
          {filtered.map((area) => (
            <div key={area.area} className="px-5 py-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-accent-500" />
                  <span className="text-body-sm font-medium text-navy-900 dark:text-navy-100">{area.area}</span>
                </div>
                <div className="flex items-center gap-3 text-caption text-navy-500">
                  <span>{area.total} total</span>
                  <span className="text-emerald-600">{area.active} active</span>
                </div>
              </div>
              <div className="w-full h-1.5 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-500 rounded-full transition-all duration-500"
                  style={{ width: `${(area.total / maxCount) * 100}%` }}
                />
              </div>
              {area.pincodes.length > 0 && (
                <p className="text-[10px] text-navy-400 mt-1">
                  Pincodes: {area.pincodes.join(", ")}
                </p>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <EmptyState
              icon={<MapPin className="w-9 h-9 text-navy-400" />}
              title="No areas found"
              description="No listings in this area yet."
            />
          )}
        </div>
      </div>

      {/* Service Areas */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">Jaipur Service Areas</h2>
          <p className="text-caption text-navy-400 mt-0.5">Known neighborhoods in Jaipur</p>
        </div>
        <div className="p-5 flex flex-wrap gap-2">
          {JAIPUR_AREAS.map((area) => {
            const hasListings = areaData.some((a) => a.area.toLowerCase() === area.toLowerCase());
            return (
              <span
                key={area}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-body-sm",
                  hasListings
                    ? "bg-accent-50 dark:bg-accent-900/30 text-accent-700 dark:text-accent-400 border border-accent-200 dark:border-accent-800"
                    : "bg-navy-50 dark:bg-navy-800 text-navy-400 dark:text-navy-500"
                )}
              >
                {area}
              </span>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

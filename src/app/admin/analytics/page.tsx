"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  Users,
  Package,
  Eye,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn, formatDate } from "@/lib/utils";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import { getDashboardStats, getAllListings, getUsers, getCategories } from "@/lib/api-client";
import type { DashboardStats, Listing, User, Category } from "@/types";

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    getDashboardStats().then(setStats).catch(() => toast.error("Failed to load dashboard stats"));
    getAllListings().then(setListings).catch(() => toast.error("Failed to load listings"));
    getUsers().then(setUsers).catch(() => toast.error("Failed to load users"));
    getCategories().then(setCategories).catch(() => toast.error("Failed to load categories"));
  }, []);

  // Listings by category
  const listingsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    listings.forEach((l) => {
      map[l.category] = (map[l.category] || 0) + 1;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [listings]);

  // Listings by status
  const listingsByStatus = useMemo(() => {
    const map: Record<string, number> = {};
    listings.forEach((l) => {
      map[l.status] = (map[l.status] || 0) + 1;
    });
    return Object.entries(map);
  }, [listings]);

  // Top sellers
  const topSellers = useMemo(() => {
    const map: Record<string, { name: string; count: number; views: number }> = {};
    listings.forEach((l) => {
      if (!map[l.seller.id]) {
        map[l.seller.id] = { name: l.seller.name, count: 0, views: 0 };
      }
      map[l.seller.id].count++;
      map[l.seller.id].views += l.views;
    });
    return Object.values(map)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [listings]);

  // Listings by location
  const listingsByArea = useMemo(() => {
    const map: Record<string, number> = {};
    listings.forEach((l) => {
      const area = l.location.area || l.location.city;
      map[area] = (map[area] || 0) + 1;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [listings]);

  const maxCatCount = listingsByCategory[0]?.[1] || 1;
  const maxAreaCount = listingsByArea[0]?.[1] || 1;

  const STATUS_COLORS: Record<string, string> = {
    active: "bg-emerald-500",
    pending: "bg-amber-500",
    rejected: "bg-red-500",
    sold: "bg-blue-500",
    expired: "bg-navy-400",
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Analytics</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Platform insights and performance metrics
        </p>
      </div>

      {/* Overview Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-50 dark:bg-accent-900/40 flex items-center justify-center">
                <Package size={20} className="text-accent-600 dark:text-accent-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.totalListings}</p>
                <p className="text-caption text-navy-500">Total Listings</p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-900/40 flex items-center justify-center">
                <Users size={20} className="text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.totalUsers}</p>
                <p className="text-caption text-navy-500">Total Users</p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center">
                <Eye size={20} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.totalViews.toLocaleString("en-IN")}</p>
                <p className="text-caption text-navy-500">Total Views</p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-900/40 flex items-center justify-center">
                <TrendingUp size={20} className="text-sky-600 dark:text-sky-400" />
              </div>
              <div>
                <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{stats.verifiedUsers}</p>
                <p className="text-caption text-navy-500">Verified Users</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Listings by Category */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Listings by Category</h2>
          </div>
          <div className="p-5 space-y-3">
            {listingsByCategory.map(([cat, count]) => (
              <div key={cat}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-body-sm text-navy-700 dark:text-navy-300">{cat}</span>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">{count}</span>
                </div>
                <div className="w-full h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent-500 rounded-full transition-all duration-500"
                    style={{ width: `${(count / maxCatCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {listingsByCategory.length === 0 && (
              <p className="text-body-sm text-navy-400 text-center py-4">No data yet</p>
            )}
          </div>
        </div>

        {/* Listings by Status */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Listings by Status</h2>
          </div>
          <div className="p-5">
            <div className="flex items-end gap-4 h-48 justify-center">
              {listingsByStatus.map(([status, count]) => {
                const total = listings.length || 1;
                const pct = (count / total) * 100;
                return (
                  <div key={status} className="flex flex-col items-center gap-2">
                    <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">{count}</span>
                    <div
                      className={cn("w-12 rounded-t-lg transition-all duration-500", STATUS_COLORS[status] || "bg-navy-400")}
                      style={{ height: `${Math.max(pct * 1.5, 8)}px` }}
                    />
                    <span className="text-[10px] text-navy-500 capitalize">{status}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Sellers */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Top Sellers</h2>
          </div>
          <div className="divide-y divide-navy-100 dark:divide-navy-800">
            {topSellers.map((seller, i) => (
              <div key={i} className="px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-body-sm font-bold text-navy-400 w-5">{i + 1}</span>
                  <span className="text-body-sm text-navy-700 dark:text-navy-300">{seller.name}</span>
                </div>
                <div className="flex items-center gap-4 text-caption text-navy-500">
                  <span>{seller.count} listings</span>
                  <span>{seller.views} views</span>
                </div>
              </div>
            ))}
            {topSellers.length === 0 && (
              <div className="px-5 py-8 text-center text-body-sm text-navy-400">No data</div>
            )}
          </div>
        </div>

        {/* Listings by Area */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800">
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">Listings by Area (Jaipur)</h2>
          </div>
          <div className="p-5 space-y-3">
            {listingsByArea.map(([area, count]) => (
              <div key={area}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-body-sm text-navy-700 dark:text-navy-300">{area}</span>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">{count}</span>
                </div>
                <div className="w-full h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-500 rounded-full transition-all duration-500"
                    style={{ width: `${(count / maxAreaCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {listingsByArea.length === 0 && (
              <p className="text-body-sm text-navy-400 text-center py-4">No data yet</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

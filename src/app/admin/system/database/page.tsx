"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Database,
  HardDrive,
  Layers,
  RefreshCw,
  Search,
  Server,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface CollectionStat {
  name: string;
  documentCount: number;
  size: number;
  sizeFormatted: string;
  avgObjSize: number;
  avgObjSizeFormatted: string;
  storageSize: number;
  storageSizeFormatted: string;
  indexCount: number;
  totalIndexSize: number;
  totalIndexSizeFormatted: string;
  indexes: Array<{
    name: string;
    keys: Record<string, number>;
    unique: boolean;
  }>;
}

interface DatabaseInfo {
  name: string;
  collections: number;
  dataSize: number;
  dataSizeFormatted: string;
  storageSize: number;
  storageSizeFormatted: string;
  indexSize: number;
  indexSizeFormatted: string;
  totalSize: number;
  totalSizeFormatted: string;
  objects: number;
}

interface ConnectionPool {
  current: number;
  available: number;
  totalCreated: number;
}

interface SlowQuery {
  timestamp: string;
  operation: string;
  namespace: string;
  duration: number;
  query: any;
}

// ─── Horizontal Bar Chart ───────────────────────────────────────────────────

function CollectionSizeChart({ collections }: { collections: CollectionStat[] }) {
  const top10 = collections.slice(0, 10);
  const maxSize = Math.max(...top10.map((c) => c.size), 1);

  return (
    <div className="space-y-3">
      {top10.map((col, i) => {
        const pct = Math.max((col.size / maxSize) * 100, 2);
        return (
          <div key={col.name}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-body-sm text-navy-700 dark:text-navy-300 font-medium">
                {col.name}
              </span>
              <span className="text-caption text-navy-400 tabular-nums">
                {col.sizeFormatted}
              </span>
            </div>
            <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, delay: i * 0.05 }}
                className="h-full rounded-full bg-accent-500"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function DatabaseStatsPage() {
  const [collections, setCollections] = useState<CollectionStat[]>([]);
  const [database, setDatabase] = useState<DatabaseInfo | null>(null);
  const [connectionPool, setConnectionPool] = useState<ConnectionPool | null>(null);
  const [slowQueries, setSlowQueries] = useState<SlowQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCollection, setExpandedCollection] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/admin/system/database`);
      if (res.ok) {
        const json = await res.json();
        setCollections(json.data.collections);
        setDatabase(json.data.database);
        setConnectionPool(json.data.connectionPool);
        setSlowQueries(json.data.slowQueries);
      }
    } catch {
      toast.error("Failed to load database stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredCollections = collections.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">
            Database Stats
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            MongoDB collection and index statistics
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors self-start"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Database Overview Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {[
            {
              label: "Collections",
              value: database?.collections || 0,
              icon: Layers,
              color: "text-accent-500",
            },
            {
              label: "Total Objects",
              value: (database?.objects || 0).toLocaleString("en-IN"),
              icon: Database,
              color: "text-violet-500",
            },
            {
              label: "Data Size",
              value: database?.dataSizeFormatted || "0 B",
              icon: HardDrive,
              color: "text-sky-500",
            },
            {
              label: "Index Size",
              value: database?.indexSizeFormatted || "0 B",
              icon: Zap,
              color: "text-amber-500",
            },
            {
              label: "Connections",
              value: `${connectionPool?.current || 0} / ${connectionPool?.available || 0}`,
              icon: Server,
              color: "text-emerald-500",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                variants={staggerItem}
                className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={14} className={stat.color} />
                  <span className="text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                    {stat.label}
                  </span>
                </div>
                <p className="font-display text-xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {stat.value}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Largest Collections Chart */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <HardDrive size={16} className="text-accent-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Largest Collections
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : (
            <div className="p-5">
              <CollectionSizeChart collections={collections} />
            </div>
          )}
        </motion.div>

        {/* Connection Pool */}
        <motion.div variants={staggerItem} className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
            <Server size={16} className="text-emerald-500" />
            <h2 className="text-h3 text-navy-900 dark:text-navy-100">
              Connection Pool
            </h2>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {[
                {
                  label: "Active Connections",
                  value: connectionPool?.current || 0,
                  max: (connectionPool?.current || 0) + (connectionPool?.available || 1),
                  color: "bg-emerald-500",
                },
                {
                  label: "Available Connections",
                  value: connectionPool?.available || 0,
                  max: (connectionPool?.current || 0) + (connectionPool?.available || 1),
                  color: "bg-sky-500",
                },
              ].map((item) => {
                const pct = Math.round((item.value / item.max) * 100) || 0;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-body-sm text-navy-600 dark:text-navy-400">
                        {item.label}
                      </span>
                      <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                        {item.value}
                      </span>
                    </div>
                    <div className="h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8 }}
                        className={cn("h-full rounded-full", item.color)}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="pt-2 border-t border-navy-100 dark:border-navy-800">
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-navy-500 dark:text-navy-400">
                    Total Created
                  </span>
                  <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 tabular-nums">
                    {(connectionPool?.totalCreated || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Slow Queries Section */}
          {slowQueries.length > 0 && (
            <>
              <div className="px-5 py-3 border-t border-navy-100 dark:border-navy-800">
                <h3 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300">
                  Slow Queries
                </h3>
              </div>
              <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-[200px] overflow-y-auto">
                {slowQueries.map((q, i) => (
                  <div key={i} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-caption text-navy-500 font-mono">
                        {q.operation} {q.namespace}
                      </span>
                      <span className="text-caption font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {q.duration}ms
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* Collections Table */}
      <motion.div variants={staggerItem} className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-h3 text-navy-900 dark:text-navy-100">
            All Collections
          </h2>
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search collections..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 w-64"
            />
          </div>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 dark:border-navy-800 text-[11px] font-medium text-navy-500 uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Collection</th>
                  <th className="text-right px-5 py-3">Documents</th>
                  <th className="text-right px-5 py-3">Avg Doc Size</th>
                  <th className="text-right px-5 py-3">Data Size</th>
                  <th className="text-right px-5 py-3">Storage Size</th>
                  <th className="text-right px-5 py-3">Indexes</th>
                  <th className="text-right px-5 py-3">Index Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {filteredCollections.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-body-sm text-navy-400"
                    >
                      No collections found
                    </td>
                  </tr>
                )}
                {filteredCollections.map((col) => (
                  <>
                    <tr
                      key={col.name}
                      className="hover:bg-navy-50/50 dark:hover:bg-navy-800/30 transition-colors cursor-pointer"
                      onClick={() =>
                        setExpandedCollection(
                          expandedCollection === col.name ? null : col.name
                        )
                      }
                    >
                      <td className="px-5 py-3">
                        <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                          {col.name}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {col.documentCount.toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {col.avgObjSizeFormatted}
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {col.sizeFormatted}
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {col.storageSizeFormatted}
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {col.indexCount}
                      </td>
                      <td className="px-5 py-3 text-right text-body-sm text-navy-600 dark:text-navy-400 tabular-nums">
                        {col.totalIndexSizeFormatted}
                      </td>
                    </tr>
                    {/* Expanded indexes */}
                    {expandedCollection === col.name && col.indexes.length > 0 && (
                      <tr key={`${col.name}-indexes`}>
                        <td colSpan={7}>
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="px-8 py-3 bg-navy-50 dark:bg-navy-800/50"
                          >
                            <p className="text-[11px] font-semibold text-navy-500 uppercase tracking-wider mb-2">
                              Indexes
                            </p>
                            <div className="space-y-1">
                              {col.indexes.map((idx) => (
                                <div
                                  key={idx.name}
                                  className="flex items-center gap-3 text-caption"
                                >
                                  <span className="font-mono text-navy-600 dark:text-navy-400">
                                    {idx.name}
                                  </span>
                                  <span className="text-navy-400">
                                    {JSON.stringify(idx.keys)}
                                  </span>
                                  {idx.unique && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400">
                                      UNIQUE
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Fingerprint,
  Monitor,
  Globe,
  Clock,
  GitMerge,
  User,
  Smartphone,
  Laptop,
  Tablet,
  Eye,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

interface VisitorNode {
  visitorId: string;
  deviceFingerprint?: string;
  deviceType?: string;
  osName?: string;
  browserName?: string;
  firstSeenAt: string;
  lastSeenAt: string;
  totalSessions: number;
  totalPageViews: number;
  totalEvents: number;
  mergedInto?: string;
}

interface DeviceEntry {
  fingerprint: string;
  deviceType?: string;
  osName?: string;
  browserName?: string;
  visitorIds: string[];
}

interface MergeEntry {
  fromVisitorId: string;
  toVisitorId: string;
  mergeReason: string;
  confidence: number;
  mergedAt: string;
}

interface IdentityGraph {
  user: { userId: string };
  visitors: VisitorNode[];
  devices: DeviceEntry[];
  merges: MergeEntry[];
  ips: string[];
}

function getDeviceIcon(type?: string) {
  if (type === "mobile") return Smartphone;
  if (type === "tablet") return Tablet;
  return Laptop;
}

function getMergeReasonLabel(reason: string) {
  const labels: Record<string, string> = {
    same_fingerprint: "Same Device Fingerprint",
    same_ip_device: "Same IP + Device Profile",
    same_phone: "Same Phone Number",
    same_email: "Same Email Address",
  };
  return labels[reason] || reason;
}

export default function IdentityGraphPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [graph, setGraph] = useState<IdentityGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const searchUser = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(
        `${BASE}/api/analytics/identity?userId=${encodeURIComponent(searchQuery.trim())}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        setGraph(json.data);
      } else {
        setGraph(null);
      }
    } catch (err) {
      console.error("[GharSetu] Identity graph fetch failed:", err);
      toast.error("Failed to load identity graph");
      setGraph(null);
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Identity Graph</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Explore user identity resolution: linked visitors, devices, IPs, and merge history
        </p>
      </div>

      {/* Search */}
      <div className="card p-5">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              placeholder="Enter User ID to explore identity graph..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchUser()}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
            />
          </div>
          <Button variant="primary" onClick={searchUser} loading={loading} icon={<Fingerprint />}>
            Resolve
          </Button>
        </div>
      </div>

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-48 rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      )}

      {!loading && searched && !graph && (
        <div className="card p-12 text-center">
          <User size={40} className="mx-auto text-navy-300 dark:text-navy-600 mb-3" />
          <p className="text-body-sm text-navy-500">No identity graph found for this user ID</p>
          <p className="text-caption text-navy-400 mt-1">
            Make sure you entered a valid user ID from the database
          </p>
        </div>
      )}

      <AnimatePresence>
        {!loading && graph && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="space-y-6"
          >
            {/* Identity Overview */}
            <div className="card p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-accent-100 dark:bg-accent-900/30 flex items-center justify-center">
                  <User size={24} className="text-accent-600 dark:text-accent-400" />
                </div>
                <div>
                  <p className="text-h3 text-navy-900 dark:text-navy-100 font-mono">
                    {graph.user.userId}
                  </p>
                  <p className="text-caption text-navy-500">Identity Root</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-navy-50 dark:bg-navy-800/50 rounded-xl p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {graph.visitors.length}
                  </p>
                  <p className="text-micro text-navy-500">Visitor IDs</p>
                </div>
                <div className="bg-navy-50 dark:bg-navy-800/50 rounded-xl p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {graph.devices.length}
                  </p>
                  <p className="text-micro text-navy-500">Devices</p>
                </div>
                <div className="bg-navy-50 dark:bg-navy-800/50 rounded-xl p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {graph.ips.length}
                  </p>
                  <p className="text-micro text-navy-500">IP Addresses</p>
                </div>
                <div className="bg-navy-50 dark:bg-navy-800/50 rounded-xl p-3 text-center">
                  <p className="font-display text-h3 text-navy-900 dark:text-navy-100">
                    {graph.merges.length}
                  </p>
                  <p className="text-micro text-navy-500">Merges</p>
                </div>
              </div>
            </div>

            {/* Visual Identity Graph */}
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
                <Fingerprint size={16} className="text-accent-500" />
                <h2 className="text-h3 text-navy-900 dark:text-navy-100">Visitor Nodes</h2>
              </div>
              <div className="p-5">
                {/* Center node (user) with connected visitor nodes */}
                <div className="relative flex flex-col items-center">
                  {/* User Node */}
                  <div className="w-20 h-20 rounded-full bg-accent-500 text-white flex items-center justify-center shadow-lg mb-6 z-10">
                    <User size={28} />
                  </div>

                  {/* Visitor nodes around */}
                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full"
                  >
                    {graph.visitors.map((visitor) => {
                      const DevIcon = getDeviceIcon(visitor.deviceType);
                      const isMerged = !!visitor.mergedInto;
                      return (
                        <motion.div
                          key={visitor.visitorId}
                          variants={staggerItem}
                          className={cn(
                            "border rounded-xl p-4 transition-colors",
                            isMerged
                              ? "border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800/30"
                              : "border-accent-200 dark:border-accent-800 bg-accent-50/30 dark:bg-accent-900/10"
                          )}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <DevIcon size={16} className="text-navy-500" />
                            <span className="text-micro font-mono text-navy-600 dark:text-navy-400 truncate">
                              {visitor.visitorId.slice(0, 16)}...
                            </span>
                            {isMerged && (
                              <Badge variant="default" size="sm">merged</Badge>
                            )}
                            {!isMerged && (
                              <Badge variant="primary" size="sm">primary</Badge>
                            )}
                          </div>
                          <div className="space-y-1 text-caption text-navy-500">
                            <p>
                              <span className="text-navy-400">Device:</span>{" "}
                              {visitor.deviceType || "unknown"} &middot; {visitor.osName || "?"} &middot; {visitor.browserName || "?"}
                            </p>
                            <p>
                              <span className="text-navy-400">First seen:</span> {formatDate(visitor.firstSeenAt)}
                            </p>
                            <p>
                              <span className="text-navy-400">Last seen:</span> {formatDate(visitor.lastSeenAt)}
                            </p>
                            <p>
                              <span className="text-navy-400">Sessions:</span> {visitor.totalSessions} &middot;{" "}
                              <span className="text-navy-400">Events:</span> {visitor.totalEvents}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>

                  {graph.visitors.length === 0 && (
                    <div className="text-center py-8 text-body-sm text-navy-400">
                      No visitor nodes found for this user
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Merge History Timeline */}
              <div className="card overflow-hidden">
                <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
                  <GitMerge size={16} className="text-violet-500" />
                  <h2 className="text-h3 text-navy-900 dark:text-navy-100">Merge History</h2>
                </div>
                <div className="p-5">
                  {graph.merges.length === 0 ? (
                    <div className="text-center py-8 text-body-sm text-navy-400">
                      No identity merges recorded
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-px bg-navy-200 dark:bg-navy-700" />
                      <div className="space-y-4">
                        {graph.merges.map((merge, idx) => (
                          <div key={idx} className="relative pl-10">
                            <div className="absolute left-2.5 top-1.5 w-3 h-3 rounded-full bg-violet-500 ring-4 ring-white dark:ring-navy-900" />
                            <div>
                              <p className="text-body-sm text-navy-700 dark:text-navy-300">
                                Merged <span className="font-mono text-micro">{merge.fromVisitorId.slice(0, 12)}</span>
                                {" "}into{" "}
                                <span className="font-mono text-micro">{merge.toVisitorId.slice(0, 12)}</span>
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="info" size="sm">{getMergeReasonLabel(merge.mergeReason)}</Badge>
                                <span className="text-micro text-navy-400">
                                  {Math.round(merge.confidence * 100)}% confidence
                                </span>
                              </div>
                              <p className="text-micro text-navy-400 mt-0.5">
                                {formatDate(merge.mergedAt)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Connected Devices */}
              <div className="card overflow-hidden">
                <div className="px-5 py-4 border-b border-navy-100 dark:border-navy-800 flex items-center gap-2">
                  <Monitor size={16} className="text-emerald-500" />
                  <h2 className="text-h3 text-navy-900 dark:text-navy-100">Connected Devices</h2>
                </div>
                <div className="divide-y divide-navy-100 dark:divide-navy-800">
                  {graph.devices.length === 0 ? (
                    <div className="px-5 py-8 text-center text-body-sm text-navy-400">
                      No device fingerprints recorded
                    </div>
                  ) : (
                    graph.devices.map((device) => {
                      const DevIcon = getDeviceIcon(device.deviceType);
                      return (
                        <div key={device.fingerprint} className="px-5 py-3">
                          <div className="flex items-center gap-2 mb-1">
                            <DevIcon size={16} className="text-navy-500" />
                            <span className="text-body-sm font-mono text-navy-700 dark:text-navy-300">
                              {device.fingerprint.slice(0, 16)}...
                            </span>
                          </div>
                          <p className="text-caption text-navy-500">
                            {device.deviceType || "unknown"} &middot; {device.osName || "?"} &middot; {device.browserName || "?"}
                          </p>
                          <p className="text-micro text-navy-400 mt-0.5">
                            {device.visitorIds.length} visitor{device.visitorIds.length !== 1 ? "s" : ""} linked
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* IP Addresses */}
                {graph.ips.length > 0 && (
                  <>
                    <div className="px-5 py-3 border-t border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30 flex items-center gap-2">
                      <Globe size={14} className="text-navy-500" />
                      <span className="text-[10px] font-semibold text-navy-500 uppercase tracking-wide">IP Addresses</span>
                    </div>
                    <div className="px-5 py-3">
                      <div className="flex flex-wrap gap-2">
                        {graph.ips.map((ip) => (
                          <span
                            key={ip}
                            className="text-micro font-mono bg-navy-100 dark:bg-navy-800 px-2 py-1 rounded-lg text-navy-600 dark:text-navy-400"
                          >
                            {ip}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

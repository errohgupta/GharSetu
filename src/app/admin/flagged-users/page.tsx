"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Search,
  UserX,
  Shield,
  Eye,
  Ban,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  XCircle,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

interface FlaggedUser {
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  userAvatar: string;
  isBlocked: boolean;
  isVerified: boolean;
  lastLoginAt?: string;
  fraudScore: number;
  suspiciousFlags: string[];
  segments: string[];
  engagementScore: number;
  daysSinceLastActive: number;
  lastComputedAt: string;
}

const FLAG_LABELS: Record<string, string> = {
  multiple_accounts: "Multiple Accounts",
  vpn_usage: "VPN Usage",
  rapid_listing: "Spam Listings",
  device_switching: "Device Switching",
  impossible_travel: "Impossible Travel",
  fake_images: "Fake Images",
  price_manipulation: "Price Manipulation",
  bot_behavior: "Bot Behavior",
  stolen_content: "Stolen Content",
};

function FraudScoreBadge({ score }: { score: number }) {
  const variant = score >= 70 ? "danger" : score >= 30 ? "warning" : "success";
  return (
    <Badge variant={variant} size="sm">
      {score}
    </Badge>
  );
}

export default function FlaggedUsersPage() {
  const [users, setUsers] = useState<FlaggedUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [minScore, setMinScore] = useState(20);
  const [maxScore, setMaxScore] = useState(100);
  const [flagFilter, setFlagFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const limit = 20;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        minScore: String(minScore),
        maxScore: String(maxScore),
      });
      if (flagFilter) params.set("flagType", flagFilter);

      const res = await fetch(`${BASE}/api/admin/flagged-users?${params}`);
      const json = await res.json();
      if (json.success && json.data) {
        setUsers(json.data.flaggedUsers || []);
        setTotal(json.data.total || 0);
      }
    } catch (err) {
      console.error("[GharSetu] Flagged users fetch failed:", err);
      toast.error("Failed to load flagged users");
    } finally {
      setLoading(false);
    }
  }, [page, minScore, maxScore, flagFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleAction = async (userId: string, action: string) => {
    setActionLoading(`${userId}-${action}`);
    try {
      const res = await fetch(`${BASE}/api/admin/flagged-users`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(
          action === "clear_flags"
            ? "Flags cleared"
            : action === "ban"
            ? "User banned"
            : action === "suspend"
            ? "User suspended"
            : "Action completed"
        );
        fetchUsers();
      } else {
        toast.error(json.error || "Action failed");
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.ceil(total / limit);

  if (loading && users.length === 0) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-12 rounded-2xl" />
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Flagged Accounts</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Users flagged by the fraud detection system for review
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-body-sm text-navy-700 dark:text-navy-300 hover:text-accent-600 transition-colors"
          >
            <Filter size={16} />
            Filters
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-caption text-navy-500">{total} flagged users</span>
          </div>
        </div>

        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="mt-4 pt-4 border-t border-navy-100 dark:border-navy-800 grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                Min Fraud Score
              </label>
              <input
                type="number"
                value={minScore}
                onChange={(e) => { setMinScore(Number(e.target.value) || 0); setPage(1); }}
                min={0}
                max={100}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                Max Fraud Score
              </label>
              <input
                type="number"
                value={maxScore}
                onChange={(e) => { setMaxScore(Number(e.target.value) || 100); setPage(1); }}
                min={0}
                max={100}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                Flag Type
              </label>
              <select
                value={flagFilter}
                onChange={(e) => { setFlagFilter(e.target.value); setPage(1); }}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
              >
                <option value="">All flags</option>
                {Object.entries(FLAG_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </motion.div>
        )}
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                <th className="text-left px-5 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">User</th>
                <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Fraud Score</th>
                <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Flags</th>
                <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Last Active</th>
                <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Status</th>
                <th className="text-right px-5 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50 dark:divide-navy-800">
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center text-body-sm text-navy-400">
                    No flagged users found with these filters
                  </td>
                </tr>
              )}
              {users.map((user) => (
                <motion.tr
                  key={user.userId}
                  variants={staggerItem}
                  className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-navy-200 dark:bg-navy-700 flex items-center justify-center text-caption font-semibold text-navy-600 dark:text-navy-300 shrink-0">
                        {user.userName?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate">
                          {user.userName}
                        </p>
                        <p className="text-micro text-navy-400 truncate">{user.userEmail}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <FraudScoreBadge score={user.fraudScore} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {user.suspiciousFlags.slice(0, 3).map((flag) => (
                        <span
                          key={flag}
                          className="text-micro bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 rounded-full"
                        >
                          {FLAG_LABELS[flag] || flag}
                        </span>
                      ))}
                      {user.suspiciousFlags.length > 3 && (
                        <span className="text-micro text-navy-400">
                          +{user.suspiciousFlags.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-caption text-navy-500">
                    {user.daysSinceLastActive === 0
                      ? "Today"
                      : `${user.daysSinceLastActive}d ago`}
                  </td>
                  <td className="px-4 py-3">
                    {user.isBlocked ? (
                      <Badge variant="danger" size="sm">Blocked</Badge>
                    ) : user.isVerified ? (
                      <Badge variant="success" size="sm">Verified</Badge>
                    ) : (
                      <Badge variant="default" size="sm">Active</Badge>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <a
                        href={`/admin/users/${user.userId}`}
                        className="p-1.5 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-800 text-navy-500 hover:text-accent-600 transition-colors"
                        title="Investigate"
                      >
                        <Eye size={14} />
                      </a>
                      {!user.isBlocked && (
                        <>
                          <button
                            onClick={() => handleAction(user.userId, "suspend")}
                            disabled={actionLoading === `${user.userId}-suspend`}
                            className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-navy-500 hover:text-amber-600 transition-colors disabled:opacity-50"
                            title="Suspend"
                          >
                            <UserX size={14} />
                          </button>
                          <button
                            onClick={() => handleAction(user.userId, "ban")}
                            disabled={actionLoading === `${user.userId}-ban`}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 text-navy-500 hover:text-rose-600 transition-colors disabled:opacity-50"
                            title="Ban"
                          >
                            <Ban size={14} />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleAction(user.userId, "clear_flags")}
                        disabled={actionLoading === `${user.userId}-clear_flags`}
                        className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-navy-500 hover:text-emerald-600 transition-colors disabled:opacity-50"
                        title="Clear Flags"
                      >
                        <CheckCircle size={14} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-navy-100 dark:border-navy-800 flex items-center justify-between">
            <p className="text-caption text-navy-500">
              Page {page} of {totalPages} ({total} total)
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-800 text-navy-500 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-800 text-navy-500 disabled:opacity-30 transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

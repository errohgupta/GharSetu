"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Users,
  Shield,
  BadgeCheck,
  X,
  Monitor,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Eye,
  Package,
  ScrollText,
  Ban,
  FileText,
  Globe,
  ChevronRight,
  ExternalLink,
  UserX,
  UserCheck,
  Activity,
  Clock,
  LogIn,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import { useAuth } from "@/lib/auth-context";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import { getUsers, getAdminUserFull, updateUser, addActivityLog } from "@/lib/api-client";
import toast from "react-hot-toast";
import type { User } from "@/types";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const STATUS_BADGE: Record<string, { variant: "success" | "warning" | "danger" | "info" | "default"; label: string }> = {
  active: { variant: "success", label: "Active" },
  pending: { variant: "warning", label: "Pending" },
  rejected: { variant: "danger", label: "Rejected" },
  sold: { variant: "info", label: "Sold" },
};

export default function ManageUsers() {
  const { user: adminUser } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<"all" | "admin" | "user" | "blocked">("all");
  const [detailData, setDetailData] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [blockModal, setBlockModal] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: "", userName: "" });
  const [blockReason, setBlockReason] = useState("");
  const [unblockModal, setUnblockModal] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: "", userName: "" });
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadUsers = () => {
    setLoading(true);
    getUsers()
      .then(setUsers)
      .catch(() => toast.error("Failed to load users"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const debouncedSearch = useDebounce(search, 300);

  const filtered = useMemo(() => {
    let list = users;
    if (filterRole === "admin") list = list.filter((u) => u.role === "admin");
    else if (filterRole === "user") list = list.filter((u) => u.role !== "admin" && !u.isBlocked);
    else if (filterRole === "blocked") list = list.filter((u) => u.isBlocked);

    if (!debouncedSearch.trim()) return list;
    const q = debouncedSearch.toLowerCase();
    return list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
    );
  }, [users, debouncedSearch, filterRole]);

  const openDetail = async (userId: string) => {
    setDetailLoading(true);
    setDetailData(null);
    try {
      const data = await getAdminUserFull(userId);
      setDetailData(data);
    } catch {
      toast.error("Failed to load user details");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleVerify = async (userId: string) => {
    setActionLoading(`verify-${userId}`);
    try {
      await updateUser(userId, { isVerified: true } as any);
      toast.success("User verified");
      loadUsers();
      if (detailData?.user?.id === userId) {
        setDetailData({ ...detailData, user: { ...detailData.user, isVerified: true } });
      }
    } catch {
      toast.error("Failed to verify user");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleBlock = (userId: string, currentlyBlocked: boolean) => {
    const userName = users.find((u) => u.id === userId)?.name || detailData?.user?.name || userId;

    if (!currentlyBlocked) {
      setBlockReason("");
      setBlockModal({ open: true, userId, userName });
    } else {
      setUnblockModal({ open: true, userId, userName });
    }
  };

  const handleBlockConfirm = async () => {
    const { userId, userName } = blockModal;
    setActionLoading(`block-${userId}`);
    try {
      await updateUser(userId, { isBlocked: true, blockedReason: blockReason || "" } as any);
      addActivityLog({
        action: "block",
        entity: "user",
        entityName: userName,
        details: `Blocked user. Reason: ${blockReason || "N/A"}`,
        performedBy: adminUser?.name || "Admin",
      }).catch(() => {});
      toast.success("User blocked — all active ads deactivated");
      loadUsers();
      if (detailData?.user?.id === userId) {
        setDetailData({ ...detailData, user: { ...detailData.user, isBlocked: true } });
      }
    } catch {
      toast.error("Failed to block user");
    } finally {
      setActionLoading(null);
      setBlockModal((prev) => ({ ...prev, open: false }));
    }
  };

  const handleUnblockConfirm = async (reactivate: boolean) => {
    const { userId, userName } = unblockModal;
    setActionLoading(`unblock-${userId}`);
    try {
      const reactivateVal = reactivate ? "all" : undefined;
      await updateUser(userId, {
        isBlocked: false,
        reactivateListings: reactivateVal,
      } as any);
      addActivityLog({
        action: "unblock",
        entity: "user",
        entityName: userName,
        details: `Unblocked user. Listings: ${reactivate ? "All reactivated" : "Kept inactive"}`,
        performedBy: adminUser?.name || "Admin",
      }).catch(() => {});
      toast.success(reactivate ? "User unblocked — all ads reactivated" : "User unblocked — ads remain inactive");
      loadUsers();
      if (detailData?.user?.id === userId) {
        setDetailData({ ...detailData, user: { ...detailData.user, isBlocked: false } });
      }
    } catch {
      toast.error("Failed to unblock user");
    } finally {
      setActionLoading(null);
      setUnblockModal((prev) => ({ ...prev, open: false }));
    }
  };

  const blockedCount = users.filter((u) => u.isBlocked).length;

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Manage Users</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          View, manage, and monitor all users
        </p>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl text-body-sm bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40 transition-shadow"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "user", "admin", "blocked"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterRole(f)}
              className={cn(
                "px-3 py-2 rounded-lg text-caption font-medium transition-colors",
                filterRole === f
                  ? "bg-accent-500 text-white"
                  : "bg-white dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-slate-100 dark:hover:bg-navy-700"
              )}
            >
              {f === "all" ? "All" : f === "blocked" ? `Blocked (${blockedCount})` : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-navy-900 dark:text-navy-100">{users.length}</p>
          <p className="text-caption text-navy-500">Total</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-emerald-600">{users.filter((u) => u.isVerified).length}</p>
          <p className="text-caption text-navy-500">Verified</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-amber-600">{users.filter((u) => !u.isVerified && !u.isBlocked).length}</p>
          <p className="text-caption text-navy-500">Unverified</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-rose-600">{blockedCount}</p>
          <p className="text-caption text-navy-500">Blocked</p>
        </div>
        <div className="card p-3 text-center">
          <p className="font-display text-h2 text-violet-600">{users.filter((u) => u.role === "admin").length}</p>
          <p className="text-caption text-navy-500">Admins</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block card rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                  <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">User</th>
                  <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Contact</th>
                  <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Status</th>
                  <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Ads</th>
                  <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Logins</th>
                  <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Joined</th>
                  <th className="text-right px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <motion.tbody variants={staggerContainer} initial="hidden" animate="visible" className="divide-y divide-navy-50 dark:divide-navy-800">
                {filtered.map((u) => (
                  <motion.tr
                    key={u.id}
                    variants={staggerItem}
                    className={cn(
                      "hover:bg-navy-50/50 dark:hover:bg-navy-800/20 transition-colors cursor-pointer",
                      u.isBlocked && "bg-rose-50/30 dark:bg-rose-950/10"
                    )}
                    onClick={() => router.push(`/admin/users/${u.id}`)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-9 h-9 rounded-full flex items-center justify-center overflow-hidden shrink-0",
                          u.isBlocked
                            ? "bg-rose-200 dark:bg-rose-900/40"
                            : "bg-gradient-to-br from-accent-500 to-accent-700"
                        )}>
                          {u.avatar ? (
                            <img src={u.avatar} alt="" loading="lazy" className="w-full h-full object-cover" />
                          ) : (
                            <span className={cn("text-sm font-semibold", u.isBlocked ? "text-rose-600" : "text-white")}>
                              {u.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate">{u.name}</span>
                            {u.isVerified && <BadgeCheck size={14} className="text-emerald-500 shrink-0" />}
                          </div>
                          <span className="text-micro text-navy-400">{u.role}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-caption text-navy-600 dark:text-navy-300 truncate max-w-[180px]">{u.email}</p>
                      <p className="text-micro text-navy-400">{u.phone || "—"}</p>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {u.isBlocked ? (
                        <Badge variant="danger" size="sm">Blocked</Badge>
                      ) : u.isVerified ? (
                        <Badge variant="success" size="sm">Active</Badge>
                      ) : (
                        <Badge variant="warning" size="sm">Unverified</Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/admin/listings?seller=${u.id}`);
                        }}
                        className="text-body-sm font-semibold text-accent-600 hover:text-accent-700 hover:underline"
                        title="View user's ads"
                      >
                        {u.listingCount || 0}
                        {u.activeListingCount > 0 && (
                          <span className="text-micro text-emerald-500 ml-0.5">({u.activeListingCount})</span>
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center text-caption text-navy-400">
                      {u.loginCount || 0}
                    </td>
                    <td className="px-3 py-3 text-caption text-navy-400">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-accent-500 hover:text-accent-600 text-body-sm font-medium">
                        View <ChevronRight size={14} className="inline" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
            {filtered.length === 0 && (
              <EmptyState icon={<Users className="w-9 h-9 text-navy-400" />} title="No users found" description="Try a different search or filter." />
            )}
          </div>

          {/* Mobile cards */}
          <div className="lg:hidden space-y-2">
            {filtered.map((u) => (
              <div
                key={u.id}
                className={cn(
                  "card p-3 cursor-pointer",
                  u.isBlocked && "border-rose-200 dark:border-rose-900/40"
                )}
                onClick={() => router.push(`/admin/users/${u.id}`)}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center overflow-hidden shrink-0",
                    u.isBlocked ? "bg-rose-200 dark:bg-rose-900/40" : "bg-gradient-to-br from-accent-500 to-accent-700"
                  )}>
                    {u.avatar ? (
                      <img src={u.avatar} alt="" loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <span className={cn("text-sm font-semibold", u.isBlocked ? "text-rose-600" : "text-white")}>
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 truncate">{u.name}</p>
                      {u.isVerified && <BadgeCheck size={14} className="text-emerald-500 shrink-0" />}
                    </div>
                    <p className="text-micro text-navy-400 truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-caption font-semibold text-accent-600">{u.listingCount || 0} ads</span>
                    {u.isBlocked ? (
                      <Badge variant="danger" size="sm">Blocked</Badge>
                    ) : (
                      <Badge variant={u.role === "admin" ? "info" : "default"} size="sm">{u.role}</Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ======= USER DETAIL PANEL ======= */}
      <AnimatePresence>
        {(detailData || detailLoading) && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={() => { setDetailData(null); setDetailLoading(false); }}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-white dark:bg-navy-900 shadow-2xl overflow-y-auto"
            >
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-navy-900/95 backdrop-blur-sm border-b border-navy-100 dark:border-navy-800 px-6 py-4 flex items-center justify-between">
                <h2 className="text-h3 text-navy-900 dark:text-navy-100">User Profile</h2>
                <button onClick={() => { setDetailData(null); setDetailLoading(false); }} className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800">
                  <X size={20} className="text-navy-500" />
                </button>
              </div>

              {detailLoading ? (
                <div className="p-6 space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-24 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : detailData ? (
                <div className="p-6 space-y-5">
                  {/* User header */}
                  <div className={cn("card p-5", detailData.user.isBlocked && "border-rose-300 dark:border-rose-800")}>
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-14 h-14 rounded-full flex items-center justify-center overflow-hidden shrink-0",
                        detailData.user.isBlocked ? "bg-rose-200 dark:bg-rose-900/40" : "bg-gradient-to-br from-accent-500 to-accent-700"
                      )}>
                        {detailData.user.avatar ? (
                          <img src={detailData.user.avatar} alt="" loading="lazy" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-lg font-semibold text-white">{detailData.user.name?.charAt(0)?.toUpperCase()}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-h3 text-navy-900 dark:text-navy-100">{detailData.user.name}</h3>
                          {detailData.user.isVerified && <BadgeCheck size={16} className="text-emerald-500" />}
                          <Badge variant={detailData.user.role === "admin" ? "info" : "default"} size="sm">{detailData.user.role}</Badge>
                          {detailData.user.isBlocked && <Badge variant="danger" size="sm">Blocked</Badge>}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-1 text-body-sm text-navy-500">
                          <span className="flex items-center gap-1"><Mail size={13} /> {detailData.user.email}</span>
                          <span className="flex items-center gap-1"><Phone size={13} /> {detailData.user.phone || "—"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Blocked reason */}
                    {detailData.user.isBlocked && detailData.user.blockedReason && (
                      <div className="mt-3 px-3 py-2 bg-rose-50 dark:bg-rose-950/20 rounded-lg text-caption text-rose-600 dark:text-rose-400">
                        <strong>Block reason:</strong> {detailData.user.blockedReason}
                      </div>
                    )}
                  </div>

                  {/* Quick Info Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="card p-3 text-center">
                      <Package size={16} className="mx-auto text-navy-400 mb-1" />
                      <p className="font-display text-h3 text-navy-900 dark:text-navy-100">{detailData.stats?.totalListings || 0}</p>
                      <p className="text-micro text-navy-500">Total Ads</p>
                    </div>
                    <div className="card p-3 text-center">
                      <Activity size={16} className="mx-auto text-emerald-500 mb-1" />
                      <p className="font-display text-h3 text-emerald-600">{detailData.stats?.activeListings || 0}</p>
                      <p className="text-micro text-navy-500">Active</p>
                    </div>
                    <div className="card p-3 text-center">
                      <LogIn size={16} className="mx-auto text-navy-400 mb-1" />
                      <p className="font-display text-h3 text-navy-900 dark:text-navy-100">{detailData.user.loginCount || 0}</p>
                      <p className="text-micro text-navy-500">Logins</p>
                    </div>
                    <div className="card p-3 text-center">
                      <Globe size={16} className="mx-auto text-navy-400 mb-1" />
                      <p className="font-display text-h3 text-navy-900 dark:text-navy-100">{detailData.stats?.uniqueIPs || 0}</p>
                      <p className="text-micro text-navy-500">IPs</p>
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="card p-4">
                    <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide mb-3">Account Details</h4>
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-body-sm">
                      <div>
                        <span className="text-caption text-navy-400">Language</span>
                        <p className="text-navy-700 dark:text-navy-200">{detailData.user.language === "hi" ? "Hindi" : "English"}</p>
                      </div>
                      <div>
                        <span className="text-caption text-navy-400">Joined</span>
                        <p className="text-navy-700 dark:text-navy-200">{formatDate(detailData.user.createdAt)}</p>
                      </div>
                      <div>
                        <span className="text-caption text-navy-400">Last Login</span>
                        <p className="text-navy-700 dark:text-navy-200">{detailData.user.lastLoginAt ? formatDate(detailData.user.lastLoginAt) : "—"}</p>
                      </div>
                      <div>
                        <span className="text-caption text-navy-400">Last IP</span>
                        <p className="text-navy-700 dark:text-navy-200">{detailData.user.lastLoginIP || "—"}</p>
                      </div>
                      <div className="col-span-2">
                        <span className="text-caption text-navy-400">Last Device</span>
                        <p className="text-navy-700 dark:text-navy-200 text-caption break-all">{detailData.user.lastLoginDevice || "—"}</p>
                      </div>
                      {detailData.user.location?.city && (
                        <div className="col-span-2">
                          <span className="text-caption text-navy-400">Location</span>
                          <p className="text-navy-700 dark:text-navy-200 flex items-center gap-1">
                            <MapPin size={12} /> {detailData.user.location.area}, {detailData.user.location.city} {detailData.user.location.pincode}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Verification */}
                  <div className="card p-4 space-y-2">
                    <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">Verification</h4>
                    {detailData.verification ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={detailData.verification.status === "approved" ? "success" : detailData.verification.status === "rejected" ? "danger" : "warning"} size="sm">
                            {detailData.verification.status}
                          </Badge>
                          <span className="text-caption text-navy-400">ID: {detailData.verification.idType}</span>
                          <span className="text-caption text-navy-400">Score: {detailData.verification.trustScore}/100</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-body-sm text-navy-400">No verification submitted</p>
                    )}
                    {!detailData.user.isVerified && (
                      <Button size="sm" variant="primary" icon={<BadgeCheck />} onClick={() => handleVerify(detailData.user.id)}>
                        Mark as Verified
                      </Button>
                    )}
                  </div>

                  {/* Listings — clickable to admin listings view */}
                  <div className="card overflow-hidden">
                    <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800 flex items-center justify-between">
                      <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">
                        Listings ({detailData.listings?.length || 0})
                      </h4>
                      {detailData.listings?.length > 0 && (
                        <button
                          onClick={() => router.push(`/admin/listings?seller=${detailData.user.id}`)}
                          className="text-micro text-accent-500 hover:text-accent-600 font-medium flex items-center gap-1"
                        >
                          View All <ExternalLink size={10} />
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-52 overflow-y-auto">
                      {detailData.listings?.map((l: any) => (
                        <div key={l.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-body-sm text-navy-700 dark:text-navy-300 truncate">{l.title}</p>
                            <p className="text-micro text-navy-400">{formatIndianPrice(l.price)} &middot; {formatDate(l.createdAt)}</p>
                          </div>
                          <Badge variant={STATUS_BADGE[l.status]?.variant || "default"} size="sm">{l.status}</Badge>
                        </div>
                      ))}
                      {(!detailData.listings || detailData.listings.length === 0) && (
                        <div className="px-4 py-5 text-center text-body-sm text-navy-400">No listings</div>
                      )}
                    </div>
                  </div>

                  {/* Device History */}
                  <div className="card overflow-hidden">
                    <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                      <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                        <Monitor size={14} /> Devices ({detailData.devices?.length || 0})
                      </h4>
                    </div>
                    <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-48 overflow-y-auto">
                      {detailData.devices?.map((d: any, i: number) => (
                        <div key={i} className="px-4 py-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-body-sm text-navy-700 dark:text-navy-300">
                              {d.browserName} {d.browserVersion} &middot; {d.osName} {d.osVersion}
                            </p>
                            <span className="text-micro text-navy-400">{d.sessions} sessions</span>
                          </div>
                          <p className="text-micro text-navy-400 flex items-center gap-2">
                            <span>IP: {d.ipAddress}</span>
                            {d.ipCity && <span>&middot; {d.ipCity}</span>}
                            {d.deviceType && <span>&middot; {d.deviceType}</span>}
                            <span>&middot; Last: {formatDate(d.lastSeen)}</span>
                          </p>
                        </div>
                      ))}
                      {(!detailData.devices || detailData.devices.length === 0) && (
                        <div className="px-4 py-5 text-center text-body-sm text-navy-400">No device data</div>
                      )}
                    </div>
                  </div>

                  {/* Activity Log */}
                  <div className="card overflow-hidden">
                    <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-800">
                      <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide flex items-center gap-2">
                        <ScrollText size={14} /> Activity Log
                      </h4>
                    </div>
                    <div className="divide-y divide-navy-100 dark:divide-navy-800 max-h-48 overflow-y-auto">
                      {detailData.activityLogs?.slice(0, 30).map((log: any) => (
                        <div key={log.id} className="px-4 py-2.5">
                          <p className="text-body-sm text-navy-700 dark:text-navy-300">{log.details}</p>
                          <p className="text-micro text-navy-400">
                            <Badge variant="default" size="sm" className="mr-1">{log.action}</Badge>
                            {formatDate(log.createdAt)}
                          </p>
                        </div>
                      ))}
                      {(!detailData.activityLogs || detailData.activityLogs.length === 0) && (
                        <div className="px-4 py-5 text-center text-body-sm text-navy-400">No activity</div>
                      )}
                    </div>
                  </div>

                  {/* Admin Actions */}
                  <div className="card p-4 space-y-3">
                    <h4 className="text-caption font-semibold text-navy-500 uppercase tracking-wide">Admin Actions</h4>
                    <div className="flex flex-wrap gap-2">
                      {!detailData.user.isVerified && (
                        <Button size="sm" variant="primary" icon={<BadgeCheck />} onClick={() => handleVerify(detailData.user.id)}>
                          Verify User
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant={detailData.user.isBlocked ? "outline" : "danger"}
                        icon={detailData.user.isBlocked ? <UserCheck /> : <UserX />}
                        onClick={() => handleToggleBlock(detailData.user.id, detailData.user.isBlocked)}
                      >
                        {detailData.user.isBlocked ? "Unblock User" : "Block User"}
                      </Button>
                      {detailData.listings?.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<ExternalLink />}
                          onClick={() => router.push(`/admin/listings?seller=${detailData.user.id}`)}
                        >
                          View All Ads
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* Block User Modal */}
      <Modal isOpen={blockModal.open} onClose={() => setBlockModal((prev) => ({ ...prev, open: false }))} title="Block User" size="sm">
        <div className="space-y-4">
          <p className="text-body-sm text-navy-600 dark:text-navy-300">
            Block <strong>{blockModal.userName}</strong>? All their active ads will be deactivated.
          </p>
          <textarea
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            placeholder="Reason for blocking (optional)..."
            rows={3}
            className="w-full rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-4 py-3 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setBlockModal((prev) => ({ ...prev, open: false }))}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={handleBlockConfirm}>
              Block User
            </Button>
          </div>
        </div>
      </Modal>

      {/* Unblock User Modal */}
      <Modal isOpen={unblockModal.open} onClose={() => setUnblockModal((prev) => ({ ...prev, open: false }))} title="Unblock User" size="sm">
        <div className="space-y-4">
          <p className="text-body-sm text-navy-600 dark:text-navy-300">
            Unblock <strong>{unblockModal.userName}</strong>. Would you like to reactivate their listings?
          </p>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setUnblockModal((prev) => ({ ...prev, open: false }))}>
              Cancel
            </Button>
            <Button size="sm" variant="ghost" onClick={() => handleUnblockConfirm(false)}>
              Keep Ads Inactive
            </Button>
            <Button size="sm" variant="primary" onClick={() => handleUnblockConfirm(true)}>
              Reactivate All Ads
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  UserPlus,
  Shield,
  Mail,
  Phone,
  Clock,
  Ban,
  CheckCircle,
  X,
  Loader2,
  UserMinus,
  RefreshCw,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { fadeInUp, staggerContainer, staggerItem, modalVariants, overlayVariants } from "@/lib/motion";
import toast from "react-hot-toast";

interface AdminAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: string;
  isBlocked: boolean;
  lastLoginAt?: string;
  loginCount: number;
  createdAt: string;
}

export default function AdminAccountsPage() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: "", email: "", phone: "" });
  const [inviting, setInviting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  const fetchAdmins = useCallback(async () => {
    try {
      const res = await fetch(`${basePath}/api/admin/settings/accounts`);
      const json = await res.json();
      if (json.success && json.data) {
        setAdmins(json.data);
      }
    } catch (err) {
      console.error("[GharSetu] Admin accounts fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, [basePath]);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const handleInvite = async () => {
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    setInviting(true);
    try {
      const res = await fetch(`${basePath}/api/admin/settings/accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      const json = await res.json();
      if (json.success && json.data) {
        toast.success("Admin account created");
        setTempPassword(json.data.tempPassword);
        setInviteForm({ name: "", email: "", phone: "" });
        fetchAdmins();
      } else {
        toast.error(json.error || "Failed to create admin");
      }
    } catch {
      toast.error("Failed to create admin");
    } finally {
      setInviting(false);
    }
  };

  const handleAction = async (id: string, action: string) => {
    setActionLoading(`${id}-${action}`);
    try {
      const res = await fetch(`${basePath}/api/admin/settings/accounts`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(
          action === "deactivate"
            ? "Admin deactivated"
            : action === "reactivate"
            ? "Admin reactivated"
            : "Admin demoted to user"
        );
        fetchAdmins();
      } else {
        toast.error(json.error || "Action failed");
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-12 rounded-2xl" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Admin Accounts</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Manage admin users, roles, and access
          </p>
        </div>
        <Button
          variant="primary"
          icon={<UserPlus />}
          onClick={() => { setShowInvite(!showInvite); setTempPassword(null); }}
        >
          Invite Admin
        </Button>
      </div>

      {/* Invite Form */}
      <AnimatePresence>
        {showInvite && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-h3 text-navy-900 dark:text-navy-100">Invite New Admin</h3>
                <button
                  onClick={() => setShowInvite(false)}
                  className="p-1 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-800 text-navy-400"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={inviteForm.name}
                    onChange={(e) => setInviteForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Admin name"
                    className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="admin@gharsetu.com"
                    className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1 block">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={inviteForm.phone}
                    onChange={(e) => setInviteForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100 focus:ring-2 focus:ring-accent-500/40 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <Button variant="outline" onClick={() => setShowInvite(false)}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleInvite} loading={inviting} icon={<UserPlus />}>
                  Create Admin
                </Button>
              </div>

              {/* Temp password display */}
              {tempPassword && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                  <p className="text-body-sm font-medium text-emerald-700 dark:text-emerald-300 mb-1">
                    Admin Created Successfully
                  </p>
                  <p className="text-caption text-emerald-600 dark:text-emerald-400">
                    Temporary password (share securely):
                  </p>
                  <p className="font-mono text-body-sm text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-900/40 px-3 py-1.5 rounded-lg mt-1 select-all">
                    {tempPassword}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Admin List */}
      <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-3">
        {admins.map((admin) => (
          <motion.div
            key={admin.id}
            variants={staggerItem}
            className="card p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-accent-100 dark:bg-accent-900/30 flex items-center justify-center text-h3 font-semibold text-accent-600 dark:text-accent-400 shrink-0">
              {admin.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate">
                  {admin.name}
                </p>
                <Badge variant={admin.isBlocked ? "danger" : "success"} size="sm">
                  {admin.isBlocked ? "Deactivated" : "Active"}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-caption text-navy-500 flex-wrap">
                <span className="flex items-center gap-1">
                  <Mail size={12} /> {admin.email}
                </span>
                {admin.phone && (
                  <span className="flex items-center gap-1">
                    <Phone size={12} /> {admin.phone}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {admin.lastLoginAt ? `Last login: ${formatDate(admin.lastLoginAt)}` : "Never logged in"}
                </span>
              </div>
              <p className="text-micro text-navy-400 mt-0.5">
                {admin.loginCount} logins &middot; Joined {formatDate(admin.createdAt)}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {admin.isBlocked ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RefreshCw />}
                  loading={actionLoading === `${admin.id}-reactivate`}
                  onClick={() => handleAction(admin.id, "reactivate")}
                >
                  Reactivate
                </Button>
              ) : (
                <>
                  <button
                    onClick={() => handleAction(admin.id, "deactivate")}
                    disabled={actionLoading === `${admin.id}-deactivate`}
                    className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-navy-500 hover:text-amber-600 transition-colors disabled:opacity-50"
                    title="Deactivate"
                  >
                    <Ban size={16} />
                  </button>
                  <button
                    onClick={() => handleAction(admin.id, "demote")}
                    disabled={actionLoading === `${admin.id}-demote`}
                    className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 text-navy-500 hover:text-rose-600 transition-colors disabled:opacity-50"
                    title="Demote to user"
                  >
                    <UserMinus size={16} />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        ))}

        {admins.length === 0 && (
          <div className="card p-12 text-center">
            <Users size={40} className="mx-auto text-navy-300 dark:text-navy-600 mb-3" />
            <p className="text-body-sm text-navy-500">No admin accounts found</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

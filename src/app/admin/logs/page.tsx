"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  LogIn,
  Pencil,
  Trash2,
  Package,
  User as UserIcon,
  Clock,
  FileText,
  Tag,
} from "lucide-react";
import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { cn, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import { useAuth } from "@/lib/auth-context";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { getActivityLogs } from "@/lib/api-client";
import type { ActivityLog } from "@/types";

const ACTION_CONFIG: Record<string, { icon: typeof Package; color: string; ringColor: string; lineColor: string; badgeVariant: "success" | "info" | "warning" | "danger"; label: string }> = {
  create: { icon: Plus, color: "text-emerald-600 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/40", ringColor: "ring-emerald-200 dark:ring-emerald-800", lineColor: "bg-emerald-200 dark:bg-emerald-800", badgeVariant: "success", label: "Created" },
  login: { icon: LogIn, color: "text-sky-600 bg-sky-100 dark:text-sky-400 dark:bg-sky-900/40", ringColor: "ring-sky-200 dark:ring-sky-800", lineColor: "bg-sky-200 dark:bg-sky-800", badgeVariant: "info", label: "Login" },
  update: { icon: Pencil, color: "text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/40", ringColor: "ring-amber-200 dark:ring-amber-800", lineColor: "bg-amber-200 dark:bg-amber-800", badgeVariant: "warning", label: "Updated" },
  delete: { icon: Trash2, color: "text-rose-600 bg-rose-100 dark:text-rose-400 dark:bg-rose-900/40", ringColor: "ring-rose-200 dark:ring-rose-800", lineColor: "bg-rose-200 dark:bg-rose-800", badgeVariant: "danger", label: "Deleted" },
};

const ENTITY_ICONS: Record<string, typeof Package> = {
  listing: FileText,
  user: UserIcon,
  category: Tag,
  support: Package,
};

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getActivityLogs()
      .then(setLogs)
      .catch((err) => { console.error("[GharSetu] Operation failed:", err?.message); toast.error("Failed to load activity logs"); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-48 bg-navy-200 dark:bg-navy-700 rounded animate-pulse" />
          <div className="h-4 w-64 bg-navy-100 dark:bg-navy-800 rounded animate-pulse mt-2" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 bg-navy-100 dark:bg-navy-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-h2 text-navy-900 dark:text-navy-100">Activity Logs</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          System activity and audit trail
        </p>
      </div>

      {/* Timeline */}
      <motion.div
        className="relative"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        {/* Vertical timeline line */}
        {logs.length > 0 && (
          <div className="absolute left-5 top-6 bottom-6 w-px bg-navy-100 dark:bg-navy-800 hidden sm:block" />
        )}

        <div className="space-y-3">
          {logs.map((log, index) => {
            const config = ACTION_CONFIG[log.action] || ACTION_CONFIG.create;
            const ActionIcon = config.icon;
            const EntityIcon = ENTITY_ICONS[log.entity] || Package;

            return (
              <motion.div
                key={log.id}
                variants={staggerItem}
                className="card relative flex items-start gap-4 p-4 sm:pl-14"
              >
                {/* Timeline circle */}
                <div className={cn(
                  "hidden sm:flex absolute left-2.5 top-5 w-5 h-5 rounded-full items-center justify-center ring-4 ring-white dark:ring-navy-950 z-10",
                  config.color
                )}>
                  <ActionIcon size={10} />
                </div>

                {/* Mobile icon */}
                <div className={cn(
                  "sm:hidden w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                  config.color
                )}>
                  <ActionIcon size={16} />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                      {log.entityName}
                    </p>
                    <Badge variant={config.badgeVariant} size="sm">
                      {config.label}
                    </Badge>
                    <Badge variant="default" size="sm" icon={<EntityIcon size={10} />}>
                      {log.entity}
                    </Badge>
                  </div>
                  <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-0.5">{log.details}</p>
                  <div className="flex items-center gap-3 mt-2 text-caption text-navy-400 dark:text-navy-500">
                    <span className="flex items-center gap-1"><UserIcon size={11} /> {log.performedBy}</span>
                    <span className="flex items-center gap-1"><Clock size={11} /> {formatDate(log.createdAt)}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {logs.length === 0 && (
        <EmptyState
          icon={<Clock size={40} className="text-navy-300 dark:text-navy-600" />}
          title="No activity logs"
          description="Activity will appear here as actions are performed."
        />
      )}
    </div>
  );
}

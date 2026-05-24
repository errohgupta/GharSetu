"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Timer,
  Play,
  Pause,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  ChevronDown,
  ChevronUp,
  Zap,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ScheduledTask {
  id: string;
  name: string;
  description: string;
  schedule: string;
  scheduleHuman: string;
  enabled: boolean;
  lastRun: string | null;
  lastDuration: number | null;
  lastStatus: "success" | "failed" | "running" | "never";
  nextRun: string | null;
  lastLog: string | null;
}

// ─── Status Badge ───────────────────────────────────────────────────────────

function TaskStatusBadge({ status }: { status: string }) {
  const config: Record<string, { icon: typeof CheckCircle; color: string }> = {
    success: {
      icon: CheckCircle,
      color:
        "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    },
    failed: {
      icon: XCircle,
      color:
        "bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
    },
    running: {
      icon: Loader2,
      color:
        "bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400",
    },
    never: {
      icon: Clock,
      color:
        "bg-navy-100 dark:bg-navy-800 text-navy-500",
    },
  };

  const cfg = config[status] || config.never;
  const Icon = cfg.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider",
        cfg.color
      )}
    >
      <Icon size={12} className={status === "running" ? "animate-spin" : ""} />
      {status}
    </span>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function ScheduledTasksPage() {
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/admin/system/tasks`);
      if (res.ok) {
        const json = await res.json();
        setTasks(json.data.tasks);
      }
    } catch {
      toast.error("Failed to load scheduled tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAction = async (taskId: string, action: "run" | "toggle") => {
    setActionLoading(taskId);
    try {
      const res = await fetch(`${BASE}/api/admin/system/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, action }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data.task) {
          setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? json.data.task : t))
          );
        }
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
      // Refresh after a brief delay for run actions
      if (action === "run") {
        setTimeout(fetchData, 1500);
      }
    }
  };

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
            Scheduled Tasks
          </h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Manage background jobs and cron tasks
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-2 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 transition-colors self-start"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Summary Cards */}
      {!loading && (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {[
            {
              label: "Total Tasks",
              value: tasks.length,
              icon: Timer,
              color: "text-accent-500",
            },
            {
              label: "Enabled",
              value: tasks.filter((t) => t.enabled).length,
              icon: Zap,
              color: "text-emerald-500",
            },
            {
              label: "Disabled",
              value: tasks.filter((t) => !t.enabled).length,
              icon: Pause,
              color: "text-navy-400",
            },
            {
              label: "Last Run Failed",
              value: tasks.filter((t) => t.lastStatus === "failed").length,
              icon: XCircle,
              color: "text-rose-500",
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
                <p className="font-display text-2xl text-navy-900 dark:text-navy-100 tabular-nums">
                  {stat.value}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Tasks List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white dark:bg-navy-900 shadow-subtle p-5"
            >
              <Skeleton className="h-6 w-48 mb-3" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {tasks.map((task) => (
            <motion.div
              key={task.id}
              variants={staggerItem}
              className={cn(
                "rounded-2xl bg-white dark:bg-navy-900 shadow-subtle overflow-hidden transition-opacity",
                !task.enabled && "opacity-60"
              )}
            >
              {/* Task Header */}
              <div className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-body-sm font-bold text-navy-900 dark:text-navy-100">
                        {task.name}
                      </h3>
                      <TaskStatusBadge status={task.lastStatus} />
                    </div>
                    <p className="text-caption text-navy-500 dark:text-navy-400">
                      {task.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Run Now Button */}
                    <button
                      onClick={() => handleAction(task.id, "run")}
                      disabled={!task.enabled || actionLoading === task.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-50 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400 text-body-sm font-medium hover:bg-accent-100 dark:hover:bg-accent-900/50 transition-colors disabled:opacity-40"
                    >
                      {actionLoading === task.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Play size={14} />
                      )}
                      Run Now
                    </button>

                    {/* Enable/Disable Toggle */}
                    <button
                      onClick={() => handleAction(task.id, "toggle")}
                      disabled={actionLoading === task.id}
                      className={cn(
                        "relative w-11 h-6 rounded-full transition-colors",
                        task.enabled
                          ? "bg-emerald-500"
                          : "bg-navy-300 dark:bg-navy-600"
                      )}
                    >
                      <motion.div
                        animate={{ x: task.enabled ? 20 : 2 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
                      />
                    </button>

                    {/* Expand */}
                    <button
                      onClick={() =>
                        setExpandedTask(
                          expandedTask === task.id ? null : task.id
                        )
                      }
                      className="p-1.5 rounded-lg bg-navy-100 dark:bg-navy-800 text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 transition-colors"
                    >
                      {expandedTask === task.id ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="flex flex-wrap items-center gap-4 mt-3">
                  <div className="flex items-center gap-1.5 text-caption text-navy-400">
                    <Calendar size={12} />
                    <span className="font-mono">{task.schedule}</span>
                    <span className="text-navy-300">|</span>
                    <span>{task.scheduleHuman}</span>
                  </div>
                  {task.lastRun && (
                    <div className="flex items-center gap-1.5 text-caption text-navy-400">
                      <Clock size={12} />
                      Last:{" "}
                      {new Date(task.lastRun).toLocaleString("en-IN", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                  {task.lastDuration !== null && (
                    <div className="flex items-center gap-1.5 text-caption text-navy-400">
                      <Timer size={12} />
                      Duration: {(task.lastDuration / 1000).toFixed(1)}s
                    </div>
                  )}
                  {task.nextRun && (
                    <div className="flex items-center gap-1.5 text-caption text-emerald-500">
                      <Zap size={12} />
                      Next:{" "}
                      {new Date(task.nextRun).toLocaleString("en-IN", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded Details */}
              <AnimatePresence>
                {expandedTask === task.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-navy-100 dark:border-navy-800"
                  >
                    <div className="p-5 bg-navy-50/50 dark:bg-navy-800/30">
                      <p className="text-[11px] font-semibold text-navy-500 uppercase tracking-wider mb-2">
                        Last Run Log
                      </p>
                      {task.lastLog ? (
                        <pre className="text-body-sm text-navy-600 dark:text-navy-400 font-mono bg-white dark:bg-navy-900 rounded-lg p-3 border border-navy-100 dark:border-navy-800">
                          {task.lastLog}
                        </pre>
                      ) : (
                        <p className="text-body-sm text-navy-400 italic">
                          No log available
                        </p>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                        <div>
                          <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                            Task ID
                          </span>
                          <p className="text-caption font-mono text-navy-600 dark:text-navy-400 mt-0.5">
                            {task.id}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                            Schedule
                          </span>
                          <p className="text-caption font-mono text-navy-600 dark:text-navy-400 mt-0.5">
                            {task.schedule}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                            Status
                          </span>
                          <p className="text-caption text-navy-600 dark:text-navy-400 mt-0.5">
                            {task.enabled ? "Enabled" : "Disabled"}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-medium text-navy-400 uppercase tracking-wider">
                            Last Duration
                          </span>
                          <p className="text-caption text-navy-600 dark:text-navy-400 mt-0.5 tabular-nums">
                            {task.lastDuration
                              ? `${(task.lastDuration / 1000).toFixed(1)}s`
                              : "N/A"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}

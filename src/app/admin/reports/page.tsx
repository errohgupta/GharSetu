"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flag,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  User,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { getReports, updateReportStatus } from "@/lib/api-client";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

const REASON_LABELS: Record<string, string> = {
  spam: "Spam",
  misleading: "Misleading",
  prohibited: "Prohibited Item",
  duplicate: "Duplicate",
  fraud: "Suspected Fraud",
  offensive: "Offensive Content",
  other: "Other",
};

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "reviewed", label: "Reviewed" },
  { key: "dismissed", label: "Dismissed" },
];

interface Report {
  id: string;
  listingId: string;
  listingTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: "pending" | "reviewed" | "dismissed";
  createdAt: string;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("");
  const [counts, setCounts] = useState({ all: 0, pending: 0, reviewed: 0, dismissed: 0 });

  const fetchReports = async (status?: string) => {
    setLoading(true);
    const result = await getReports(status || undefined);
    setReports(result.reports);
    setLoading(false);
  };

  useEffect(() => {
    // Fetch all reports to compute counts
    getReports().then((result) => {
      const all = result.reports;
      setCounts({
        all: all.length,
        pending: all.filter((r: Report) => r.status === "pending").length,
        reviewed: all.filter((r: Report) => r.status === "reviewed").length,
        dismissed: all.filter((r: Report) => r.status === "dismissed").length,
      });
    });
    fetchReports();
  }, []);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    fetchReports(tab);
  };

  const refreshCounts = () => {
    getReports().then((result) => {
      const all = result.reports;
      setCounts({
        all: all.length,
        pending: all.filter((r: Report) => r.status === "pending").length,
        reviewed: all.filter((r: Report) => r.status === "reviewed").length,
        dismissed: all.filter((r: Report) => r.status === "dismissed").length,
      });
    });
  };

  const handleUpdateStatus = async (id: string, status: "reviewed" | "dismissed") => {
    const result = await updateReportStatus(id, status);
    if (result) {
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
      // M7: Re-fetch counts from server after action
      refreshCounts();
      toast.success(`Report marked as ${status}`);
    } else {
      toast.error("Failed to update report");
    }
  };

  const getTabCount = (key: string) => {
    if (key === "") return counts.all;
    return counts[key as keyof typeof counts] || 0;
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">Reports</h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Review reported listings from users
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Reports", value: counts.all, icon: Flag, color: "text-accent-500" },
          { label: "Pending", value: counts.pending, icon: Clock, color: "text-amber-500" },
          { label: "Reviewed", value: counts.reviewed, icon: CheckCircle, color: "text-emerald-500" },
          { label: "Dismissed", value: counts.dismissed, icon: XCircle, color: "text-slate-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-navy-100 dark:bg-navy-800 flex items-center justify-center">
                <Icon className={cn("h-5 w-5", color)} />
              </div>
              <div>
                <p className="text-h3 font-bold text-navy-900 dark:text-white">{value}</p>
                <p className="text-caption text-navy-500 dark:text-navy-400">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-navy-100 dark:border-navy-800 pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleTabChange(tab.key)}
            className={cn(
              "px-4 py-2 text-body-sm font-medium rounded-t-lg transition-colors relative",
              activeTab === tab.key
                ? "text-accent-600 dark:text-accent-400"
                : "text-navy-500 hover:text-navy-700 dark:text-navy-400 dark:hover:text-navy-200"
            )}
          >
            {tab.label}
            {getTabCount(tab.key) > 0 && (
              <span className={cn(
                "ml-1.5 text-micro px-1.5 py-0.5 rounded-full",
                activeTab === tab.key
                  ? "bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400"
                  : "bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-400"
              )}>
                {getTabCount(tab.key)}
              </span>
            )}
            {activeTab === tab.key && (
              <motion.div
                layoutId="reports-tab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-500"
              />
            )}
          </button>
        ))}
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="card rounded-2xl p-12 text-center">
          <Flag className="h-12 w-12 text-navy-300 dark:text-navy-600 mx-auto mb-4" />
          <p className="text-h3 font-semibold text-navy-900 dark:text-navy-100">
            No reports found
          </p>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            {activeTab === "pending"
              ? "No pending reports to review"
              : "No reports match the selected filter"}
          </p>
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="space-y-3">
          {reports.map((report) => (
            <motion.div key={report.id} variants={staggerItem} className="card rounded-2xl overflow-hidden">
              <div className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Header */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={report.status === "pending" ? "warning" : report.status === "reviewed" ? "success" : "default"}
                        size="sm"
                      >
                        {report.status === "pending" && <Clock className="h-3 w-3 mr-1" />}
                        {report.status === "reviewed" && <CheckCircle className="h-3 w-3 mr-1" />}
                        {report.status === "dismissed" && <XCircle className="h-3 w-3 mr-1" />}
                        {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                      </Badge>
                      <Badge variant="danger" size="sm">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {REASON_LABELS[report.reason] || report.reason}
                      </Badge>
                    </div>

                    {/* Listing Title */}
                    <h3 className="mt-2 text-h3 font-semibold text-navy-900 dark:text-navy-100 truncate">
                      {report.listingTitle}
                    </h3>

                    {/* Reporter & Date */}
                    <div className="mt-1.5 flex items-center gap-4 text-caption text-navy-500 dark:text-navy-400">
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        Reported by {report.reporterName}
                      </span>
                      <span>{formatDate(report.createdAt)}</span>
                    </div>

                    {/* Details */}
                    {report.details && (
                      <p className="mt-2 text-body-sm text-navy-600 dark:text-navy-300 bg-navy-50 dark:bg-navy-800/50 rounded-xl px-3 py-2">
                        {report.details}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`${BASE}/listing/${report.listingId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-body-sm font-medium text-accent-600 dark:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-900/20 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </a>
                    {report.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<CheckCircle />}
                          onClick={() => handleUpdateStatus(report.id, "reviewed")}
                        >
                          Review
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<XCircle />}
                          onClick={() => handleUpdateStatus(report.id, "dismissed")}
                        >
                          Dismiss
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}

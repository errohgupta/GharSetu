"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Shield,
  Trash2,
  Eye,
  MapPin,
  ChevronLeft,
  ChevronRight,
  X,
  XCircle,
  MessageSquare,
  Flag,
  User as UserIcon,
  Image as ImageIcon,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import toast from "react-hot-toast";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

function relativeTime(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return formatDate(date as string);
}

const STATUS_COLORS: Record<string, "warning" | "success" | "default"> = {
  pending: "warning",
  reviewed: "success",
  dismissed: "default",
};

export default function ReportedListingsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedReport, setExpandedReport] = useState<string | null>(null);
  const [promptModal, setPromptModal] = useState<{ open: boolean; reportId: string; action: string; title: string; placeholder: string }>({
    open: false, reportId: "", action: "", title: "", placeholder: "",
  });
  const [promptInput, setPromptInput] = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/admin/listings/reported?page=${page}&limit=30&status=${statusFilter}`);
      const json = await res.json();
      if (json.success) {
        setReports(json.data.reports);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
      }
    } catch {
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleAction = async (reportId: string, action: string, reason?: string) => {
    setActionLoading(`${action}-${reportId}`);
    try {
      const res = await fetch(`${BASE}/api/admin/listings/reported`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reportId, reason }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.data.message);
        fetchReports();
      } else {
        toast.error(json.error);
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDismiss = (reportId: string) => handleAction(reportId, "dismiss");
  const handleRemove = (reportId: string) => {
    setPromptInput("");
    setPromptModal({ open: true, reportId, action: "removeListing", title: "Remove Listing", placeholder: "Reason for removing listing..." });
  };
  const handleWarn = (reportId: string) => {
    setPromptInput("");
    setPromptModal({ open: true, reportId, action: "warnSeller", title: "Warn Seller", placeholder: "Warning message to seller..." });
  };
  const handlePromptConfirm = () => {
    handleAction(promptModal.reportId, promptModal.action, promptInput);
    setPromptModal((prev) => ({ ...prev, open: false }));
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Reported Listings</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            Review reports submitted by users
          </p>
        </div>
        <Badge variant="danger" size="lg" icon={<Flag />}>
          {total} Reports
        </Badge>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2">
        {(["pending", "reviewed", "dismissed", "all"] as const).map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={cn(
              "px-3 py-2 rounded-lg text-caption font-medium transition-colors",
              statusFilter === s
                ? "bg-accent-500 text-white"
                : "bg-white dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-slate-100 dark:hover:bg-navy-700"
            )}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 bg-navy-100 dark:bg-navy-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<Shield className="w-9 h-9 text-emerald-500" />}
          title="No reports"
          description={statusFilter === "pending" ? "No pending reports. Everything looks clean!" : "No reports match this filter."}
        />
      ) : (
        <>
          {/* Reports Table */}
          <div className="card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
                    <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Listing</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Reporter</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Reason</th>
                    <th className="text-center px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Status</th>
                    <th className="text-left px-3 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Date</th>
                    <th className="text-right px-4 py-3 text-[10px] font-semibold text-navy-500 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <motion.tbody variants={staggerContainer} initial="hidden" animate="visible" className="divide-y divide-navy-50 dark:divide-navy-800">
                  {reports.map((r) => (
                    <motion.tr key={r.id} variants={staggerItem}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {(r.listing?.thumbnail || r.listing?.images?.[0]) ? (
                            <img src={r.listing.thumbnail || r.listing.images[0]} alt="" loading="lazy" className="w-10 h-10 rounded object-cover shrink-0" />
                          ) : (
                            <div className="w-10 h-10 rounded bg-navy-100 dark:bg-navy-800 flex items-center justify-center shrink-0">
                              <ImageIcon size={16} className="text-navy-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate max-w-[200px]">{r.listingTitle}</p>
                            {r.listing && (
                              <p className="text-micro text-navy-400">
                                {formatIndianPrice(r.listing.price)} &middot; {r.listing.seller?.name}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-caption text-navy-500">{r.reporterName}</td>
                      <td className="px-3 py-3">
                        <p className="text-caption text-navy-600 dark:text-navy-300 font-medium">{r.reason}</p>
                        {r.details && (
                          <button
                            onClick={() => setExpandedReport(expandedReport === r.id ? null : r.id)}
                            className="text-micro text-accent-500 hover:text-accent-600"
                          >
                            {expandedReport === r.id ? "Hide details" : "Show details"}
                          </button>
                        )}
                        {expandedReport === r.id && r.details && (
                          <p className="text-micro text-navy-400 mt-1">{r.details}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Badge variant={STATUS_COLORS[r.status] || "default"} size="sm">{r.status}</Badge>
                      </td>
                      <td className="px-3 py-3 text-caption text-navy-400">{relativeTime(r.createdAt)}</td>
                      <td className="px-4 py-3">
                        {r.status === "pending" && (
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => handleDismiss(r.id)}
                              disabled={!!actionLoading}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 text-navy-400 hover:text-navy-600"
                              title="Dismiss report"
                            >
                              <XCircle size={16} />
                            </button>
                            <button
                              onClick={() => handleWarn(r.id)}
                              disabled={!!actionLoading}
                              className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-500 hover:text-amber-600"
                              title="Warn seller"
                            >
                              <AlertTriangle size={16} />
                            </button>
                            <button
                              onClick={() => handleRemove(r.id)}
                              disabled={!!actionLoading}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 text-rose-500 hover:text-rose-600"
                              title="Remove listing"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                        {r.status !== "pending" && (
                          <span className="text-micro text-navy-400">Resolved</span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </motion.tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button size="sm" variant="outline" icon={<ChevronLeft />} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Prev
              </Button>
              <span className="text-caption text-navy-500">Page {page} of {totalPages}</span>
              <Button size="sm" variant="outline" iconRight={<ChevronRight />} disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
      <Modal isOpen={promptModal.open} onClose={() => setPromptModal((prev) => ({ ...prev, open: false }))} title={promptModal.title} size="sm">
        <div className="space-y-4">
          <textarea
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder={promptModal.placeholder}
            rows={3}
            className="w-full rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-4 py-3 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setPromptModal((prev) => ({ ...prev, open: false }))}>
              Cancel
            </Button>
            <Button size="sm" variant={promptModal.action === "removeListing" ? "danger" : "warm"} onClick={handlePromptConfirm}>
              {promptModal.action === "removeListing" ? "Remove" : "Send Warning"}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

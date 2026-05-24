"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  Eye,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Package,
  Image as ImageIcon,
  Clock,
  User as UserIcon,
  Loader2,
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

export default function PendingListingsPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ open: boolean; ids: string[]; label: string }>({ open: false, ids: [], label: "" });
  const [rejectReason, setRejectReason] = useState("");

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/admin/listings/pending?page=${page}&limit=20`);
      const json = await res.json();
      if (json.success) {
        setListings(json.data.listings);
        setTotalPages(json.data.totalPages);
        setTotal(json.data.total);
      }
    } catch {
      toast.error("Failed to load pending listings");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleAction = async (action: "approve" | "reject", ids: string[], reason?: string) => {
    setActionLoading(action);
    try {
      const res = await fetch(`${BASE}/api/admin/listings/pending`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, listingIds: ids, reason }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.data.message);
        setSelectedIds(new Set());
        fetchPending();
      } else {
        toast.error(json.error);
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handleSingleApprove = (id: string) => handleAction("approve", [id]);
  const handleSingleReject = (id: string) => {
    setRejectReason("");
    setRejectModal({ open: true, ids: [id], label: "Reject Listing" });
  };

  const handleBulkApprove = () => {
    if (selectedIds.size === 0) return;
    handleAction("approve", Array.from(selectedIds));
  };
  const handleBulkReject = () => {
    if (selectedIds.size === 0) return;
    setRejectReason("");
    setRejectModal({ open: true, ids: Array.from(selectedIds), label: `Reject ${selectedIds.size} Listing${selectedIds.size > 1 ? "s" : ""}` });
  };
  const handleRejectConfirm = () => {
    handleAction("reject", rejectModal.ids, rejectReason);
    setRejectModal((prev) => ({ ...prev, open: false }));
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === listings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(listings.map((l) => l.id)));
    }
  };

  return (
    <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-navy-900 dark:text-navy-100">Moderation Queue</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
            {total} listing{total !== 1 ? "s" : ""} pending review
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning" size="lg" icon={<Clock />}>
            {total} Pending
          </Badge>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-3 flex items-center justify-between"
        >
          <span className="text-body-sm text-navy-600 dark:text-navy-300">
            {selectedIds.size} selected
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="primary" icon={<CheckCircle2 />} onClick={handleBulkApprove} loading={actionLoading === "approve"}>
              Approve All
            </Button>
            <Button size="sm" variant="danger" icon={<XCircle />} onClick={handleBulkReject} loading={actionLoading === "reject"}>
              Reject All
            </Button>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 bg-navy-100 dark:bg-navy-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-9 h-9 text-emerald-500" />}
          title="Queue is empty"
          description="All listings have been reviewed. Great job!"
        />
      ) : (
        <>
          {/* Select All */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedIds.size === listings.length && listings.length > 0}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-navy-300 text-accent-600 focus:ring-accent-500"
            />
            <span className="text-caption text-navy-500">Select all on page</span>
          </div>

          {/* Cards Grid */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {listings.map((l) => (
              <motion.div
                key={l.id}
                variants={staggerItem}
                className="card overflow-hidden"
              >
                {/* Image + Checkbox */}
                <div className="relative">
                  {(l.thumbnail || l.images?.[0]) ? (
                    <img
                      src={l.thumbnail || l.images[0]}
                      alt={l.title}
                      loading="lazy"
                      className="w-full h-44 object-cover"
                    />
                  ) : (
                    <div className="w-full h-44 bg-navy-100 dark:bg-navy-800 flex items-center justify-center">
                      <ImageIcon size={32} className="text-navy-400" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(l.id)}
                      onChange={() => toggleSelect(l.id)}
                      className="h-5 w-5 rounded border-2 border-white text-accent-600 focus:ring-accent-500 shadow"
                    />
                  </div>
                  {l.images?.length > 1 && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 bg-black/60 text-white text-micro rounded-full">
                      {l.images.length} photos
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 line-clamp-1">
                    {l.title}
                  </h3>
                  <p className="text-h3 font-display text-accent-600 mt-1">
                    {formatIndianPrice(l.price, l.priceType)}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-micro text-navy-400">
                    <span className="flex items-center gap-1">
                      <MapPin size={10} /> {l.location?.area}, {l.location?.city}
                    </span>
                    <span>{l.category}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="flex items-center gap-1 text-micro text-navy-400">
                      <UserIcon size={10} /> {l.seller?.name}
                    </span>
                    <span className="text-micro text-navy-400">
                      &middot; {formatDate(l.createdAt)}
                    </span>
                  </div>

                  {/* Expandable preview */}
                  {expandedId === l.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      className="mt-3 pt-3 border-t border-navy-100 dark:border-navy-800"
                    >
                      <p className="text-caption text-navy-600 dark:text-navy-300 line-clamp-4">
                        {l.description}
                      </p>
                      {l.submissionMeta && (
                        <div className="mt-2 text-micro text-navy-400 space-y-0.5">
                          {l.submissionMeta.ipAddress && <p>IP: {l.submissionMeta.ipAddress}</p>}
                          {l.submissionMeta.geoCity && <p>Geo: {l.submissionMeta.geoCity}</p>}
                          {l.submissionMeta.userAgent && <p className="truncate">UA: {l.submissionMeta.userAgent}</p>}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-navy-100 dark:border-navy-800">
                    <button
                      onClick={() => setExpandedId(expandedId === l.id ? null : l.id)}
                      className="text-caption text-accent-500 hover:text-accent-600 font-medium flex items-center gap-1"
                    >
                      <Eye size={12} /> {expandedId === l.id ? "Less" : "Preview"}
                    </button>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<CheckCircle2 />}
                        onClick={() => handleSingleApprove(l.id)}
                        loading={actionLoading === "approve"}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        icon={<XCircle />}
                        onClick={() => handleSingleReject(l.id)}
                        loading={actionLoading === "reject"}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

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
      <Modal isOpen={rejectModal.open} onClose={() => setRejectModal((prev) => ({ ...prev, open: false }))} title={rejectModal.label} size="sm">
        <div className="space-y-4">
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Rejection reason..."
            rows={3}
            className="w-full rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-4 py-3 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setRejectModal((prev) => ({ ...prev, open: false }))}>
              Cancel
            </Button>
            <Button size="sm" variant="danger" onClick={handleRejectConfirm}>
              Reject
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

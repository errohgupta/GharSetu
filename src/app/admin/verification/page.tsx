"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Eye,
  Clock,
  X,
  MapPin,
  Phone,
  Mail,
  Shield,
  FileText,
  Camera,
  User as UserIcon,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import { getVerificationQueue, reviewVerification } from "@/lib/api-client";

interface VerificationItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  userPhone?: string;
  idType?: string;
  idFrontImage?: string;
  idBackImage?: string;
  selfieImage?: string;
  status: string;
  trustScore: number;
  submissionIP?: string;
  submissionLocation?: { latitude?: number; longitude?: number; city?: string };
  rejectionReason?: string;
  createdAt: string;
}

const ID_TYPE_LABELS: Record<string, string> = {
  aadhaar: "Aadhaar Card",
  pan: "PAN Card",
  driving_license: "Driving License",
  voter_id: "Voter ID",
  passport: "Passport",
  other: "Other",
};

const REJECTION_REASONS = [
  "ID image is unclear or unreadable",
  "ID appears to be tampered",
  "Selfie does not match ID photo",
  "Expired document",
  "Wrong document type",
  "Information mismatch",
  "Other",
];

export default function VerificationQueue() {
  const [items, setItems] = useState<VerificationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [detail, setDetail] = useState<VerificationItem | null>(null);
  const [viewImage, setViewImage] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getVerificationQueue().then((data) => {
      setItems(data as any);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = items.filter((i) =>
    statusFilter === "all" ? true : i.status === statusFilter
  );

  const handleApprove = async (userId: string) => {
    await reviewVerification(userId, { status: "approved" });
    load();
    if (detail?.userId === userId) setDetail(null);
  };

  const handleReject = async (userId: string) => {
    await reviewVerification(userId, {
      status: "rejected",
      rejectionReason: rejectReason,
    });
    setShowReject(false);
    setRejectReason("");
    load();
    if (detail?.userId === userId) setDetail(null);
  };

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">
          Verification Queue
        </h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Review user identity verification submissions
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {["pending", "approved", "rejected", "all"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "px-4 py-2 rounded-xl text-body-sm font-medium capitalize transition-colors",
              statusFilter === s
                ? "bg-accent-500 text-white"
                : "bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-700"
            )}
          >
            {s}
            {s === "pending" && items.filter((i) => i.status === "pending").length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px]">
                {items.filter((i) => i.status === "pending").length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-16 bg-navy-100 dark:bg-navy-800 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BadgeCheck className="w-9 h-9 text-emerald-500" />}
          title={statusFilter === "pending" ? "No pending verifications" : "No verifications found"}
          description={statusFilter === "pending" ? "All verification requests have been reviewed." : "Try a different filter."}
        />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {filtered.map((item) => (
            <motion.div
              key={item.id}
              variants={staggerItem}
              className="card p-4 cursor-pointer hover:border-accent-300 dark:hover:border-accent-700 transition-colors"
              onClick={() => setDetail(item)}
            >
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden shrink-0">
                  {item.userAvatar ? (
                    <img src={item.userAvatar} alt="" loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-semibold text-white">
                      {item.userName?.charAt(0)?.toUpperCase() || "?"}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                      {item.userName}
                    </p>
                    <Badge
                      variant={
                        item.status === "approved"
                          ? "success"
                          : item.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                      size="sm"
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-caption text-navy-400">{item.userEmail}</p>
                  <div className="flex items-center gap-3 mt-1 text-caption text-navy-500">
                    <span className="flex items-center gap-1">
                      <FileText size={12} />
                      {ID_TYPE_LABELS[item.idType || ""] || "Unknown"}
                    </span>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                </div>

                {/* Quick actions for pending */}
                {item.status === "pending" && (
                  <div className="flex gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleApprove(item.userId)}
                      icon={<CheckCircle2 />}
                      className="!h-8"
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setDetail(item);
                        setShowReject(true);
                      }}
                      icon={<XCircle />}
                      className="!h-8"
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Detail Panel */}
      <AnimatePresence>
        {detail && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={() => { setDetail(null); setShowReject(false); }}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-xl bg-white dark:bg-navy-900 shadow-2xl overflow-y-auto"
            >
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-navy-900/95 backdrop-blur-sm border-b border-navy-100 dark:border-navy-800 px-6 py-4 flex items-center justify-between">
                <h2 className="text-h3 text-navy-900 dark:text-navy-100">Verification Detail</h2>
                <button onClick={() => { setDetail(null); setShowReject(false); }} className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800">
                  <X size={20} className="text-navy-500" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* User info */}
                <div className="card p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden shrink-0">
                      {detail.userAvatar ? (
                        <img src={detail.userAvatar} alt="" loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-lg font-semibold text-white">{detail.userName?.charAt(0)?.toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <p className="text-body font-semibold text-navy-900 dark:text-navy-100">{detail.userName}</p>
                      <p className="text-caption text-navy-400">{detail.userEmail}</p>
                      {detail.userPhone && <p className="text-caption text-navy-400">{detail.userPhone}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={detail.status === "approved" ? "success" : detail.status === "rejected" ? "danger" : "warning"} size="sm">
                      {detail.status}
                    </Badge>
                    <span className="text-caption text-navy-400">ID Type: {ID_TYPE_LABELS[detail.idType || ""] || "Unknown"}</span>
                  </div>
                </div>

                {/* ID Images */}
                <div className="space-y-3">
                  <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">Government ID</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {detail.idFrontImage && (
                      <button onClick={() => setViewImage(detail.idFrontImage!)} className="relative rounded-xl overflow-hidden border-2 border-navy-200 dark:border-navy-700 hover:border-accent-500 transition-colors aspect-[3/2]">
                        <img src={detail.idFrontImage} alt="ID Front" loading="lazy" className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 left-1 px-2 py-0.5 bg-black/60 rounded text-white text-[10px]">Front</span>
                      </button>
                    )}
                    {detail.idBackImage && (
                      <button onClick={() => setViewImage(detail.idBackImage!)} className="relative rounded-xl overflow-hidden border-2 border-navy-200 dark:border-navy-700 hover:border-accent-500 transition-colors aspect-[3/2]">
                        <img src={detail.idBackImage} alt="ID Back" loading="lazy" className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 left-1 px-2 py-0.5 bg-black/60 rounded text-white text-[10px]">Back</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Selfie */}
                {detail.selfieImage && (
                  <div className="space-y-3">
                    <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">Selfie</h4>
                    <button onClick={() => setViewImage(detail.selfieImage!)} className="w-32 h-32 rounded-xl overflow-hidden border-2 border-navy-200 dark:border-navy-700 hover:border-accent-500 transition-colors">
                      <img src={detail.selfieImage} alt="Selfie" loading="lazy" className="w-full h-full object-cover" />
                    </button>
                  </div>
                )}

                {/* Submission info */}
                <div className="card p-5 space-y-2">
                  <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide flex items-center gap-2">
                    <Shield size={14} /> Submission Info
                  </h4>
                  {detail.submissionIP && <p className="text-caption text-navy-500">IP: <span className="font-mono">{detail.submissionIP}</span></p>}
                  {detail.submissionLocation?.city && <p className="text-caption text-navy-500">Location: {detail.submissionLocation.city}</p>}
                  <p className="text-caption text-navy-500">Submitted: {formatDate(detail.createdAt)}</p>
                </div>

                {/* Actions */}
                {detail.status === "pending" && !showReject && (
                  <div className="flex gap-3">
                    <Button variant="primary" onClick={() => handleApprove(detail.userId)} icon={<CheckCircle2 />} fullWidth>
                      Approve Verification
                    </Button>
                    <Button variant="danger" onClick={() => setShowReject(true)} icon={<XCircle />} fullWidth>
                      Reject
                    </Button>
                  </div>
                )}

                {/* Rejection form */}
                {showReject && (
                  <div className="card p-5 space-y-3 border-red-200 dark:border-red-800">
                    <h4 className="text-body-sm font-semibold text-red-600 dark:text-red-400">Rejection Reason</h4>
                    <div className="space-y-2">
                      {REJECTION_REASONS.map((r) => (
                        <button key={r} onClick={() => setRejectReason(r)}
                          className={cn("w-full text-left px-3 py-2 rounded-lg text-body-sm transition-colors",
                            rejectReason === r ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800" : "hover:bg-navy-50 dark:hover:bg-navy-800 text-navy-600 dark:text-navy-300"
                          )}>
                          {r}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setShowReject(false)}>Cancel</Button>
                      <Button variant="danger" onClick={() => handleReject(detail.userId)} disabled={!rejectReason}>Reject</Button>
                    </div>
                  </div>
                )}

                {/* Rejection reason display for already rejected */}
                {detail.status === "rejected" && detail.rejectionReason && (
                  <div className="card p-5 border-red-200 dark:border-red-800">
                    <p className="text-body-sm font-semibold text-red-600 dark:text-red-400 mb-1">Rejected</p>
                    <p className="text-body-sm text-navy-600 dark:text-navy-300">{detail.rejectionReason}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Image Lightbox */}
      <AnimatePresence>
        {viewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setViewImage(null)}
          >
            <button className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20">
              <X size={24} />
            </button>
            <img
              src={viewImage}
              alt="Full view"
              loading="lazy"
              className="max-w-full max-h-[90vh] object-contain rounded-xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

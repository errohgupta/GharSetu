"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Eye,
  Calendar,
  Tag,
  MoreVertical,
  ChevronDown,
  X,
  MapPin,
  Phone,
  Mail,
  User as UserIcon,
  Shield,
  Monitor,
  Globe,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Package,
  BadgeCheck,
  MessageSquare,
  Pencil,
} from "lucide-react";
import { cn, formatDate, formatPrice } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import { useAuth } from "@/lib/auth-context";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
import { motion, AnimatePresence } from "framer-motion";
import {
  getAllListings,
  updateListing,
  deleteListing,
  addActivityLog,
  getListingById,
} from "@/lib/api-client";
import type { Listing } from "@/types";
import toast from "react-hot-toast";

const TABS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "pending", label: "Pending" },
  { key: "rejected", label: "Rejected" },
  { key: "sold", label: "Sold" },
  { key: "expired", label: "Expired" },
] as const;

const STATUS_BADGE: Record<
  string,
  {
    variant: "success" | "warning" | "danger" | "info" | "default";
    label: string;
  }
> = {
  active: { variant: "success", label: "Active" },
  pending: { variant: "warning", label: "Pending" },
  rejected: { variant: "danger", label: "Rejected" },
  sold: { variant: "info", label: "Sold" },
  expired: { variant: "default", label: "Expired" },
};

const REJECTION_REASONS = [
  "Inappropriate content",
  "Misleading information",
  "Duplicate listing",
  "Poor image quality",
  "Missing required details",
  "Suspected scam/fraud",
  "Price seems unrealistic",
  "Wrong category",
  "Other",
];

export default function ManageListingsWrapper() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-navy-400">Loading...</div>}>
      <ManageListings />
    </Suspense>
  );
}

function ManageListings() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const sellerFilter = searchParams.get("seller") || "";
  const [listings, setListings] = useState<Listing[]>([]);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [statusMenu, setStatusMenu] = useState<string | null>(null);
  const [detailListing, setDetailListing] = useState<Listing | null>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState<Listing | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Listing | null>(null);
  const [editForm, setEditForm] = useState({ title: "", description: "", price: 0, category: "" });

  const refreshListings = () => {
    getAllListings().then(setListings).catch(() => toast.error("Failed to refresh listings"));
  };

  useEffect(() => {
    refreshListings();
  }, []);

  const filtered = useMemo(() => {
    let items = listings;
    // Filter by seller ID from URL params (used from admin users page)
    if (sellerFilter) {
      items = items.filter((l) => l.seller?.id === sellerFilter);
    }
    if (activeTab !== "all") {
      items = items.filter((l) => l.status === activeTab);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          l.seller.name.toLowerCase().includes(q) ||
          l.location.city.toLowerCase().includes(q)
      );
    }
    return items;
  }, [listings, activeTab, search, sellerFilter]);

  const handleApprove = async (id: string) => {
    setActionLoading(`approve-${id}`);
    try {
      await updateListing(id, { status: "active" });
      await addActivityLog({
        action: "update",
        entity: "listing",
        entityName: listings.find((l) => l.id === id)?.title || "",
        details: "Listing approved",
        performedBy: user?.name || "Admin",
      });
      toast.success("Listing approved");
      refreshListings();
      if (detailListing?.id === id)
        setDetailListing({ ...detailListing, status: "active" });
    } catch {
      toast.error("Failed to approve listing");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (listing: Listing) => {
    setActionLoading(`reject-${listing.id}`);
    try {
      await updateListing(listing.id, {
        status: "rejected",
        rejectionReason: rejectReason || "Rejected by admin",
      } as any);
      await addActivityLog({
        action: "update",
        entity: "listing",
        entityName: listing.title,
        details: `Listing rejected: ${rejectReason || "No reason given"}`,
        performedBy: user?.name || "Admin",
      });
      toast.success("Listing rejected");
      refreshListings();
      setShowRejectModal(null);
      setRejectReason("");
      if (detailListing?.id === listing.id)
        setDetailListing({ ...detailListing, status: "rejected" });
    } catch {
      toast.error("Failed to reject listing");
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusChange = async (
    id: string,
    status: Listing["status"]
  ) => {
    setActionLoading(`status-${id}`);
    try {
      await updateListing(id, { status });
      await addActivityLog({
        action: "update",
        entity: "listing",
        entityName: listings.find((l) => l.id === id)?.title || "",
        details: `Status changed to ${status}`,
        performedBy: user?.name || "Admin",
      });
      toast.success(`Status changed to ${status}`);
      refreshListings();
      setStatusMenu(null);
    } catch {
      toast.error("Failed to change status");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(`delete-${deleteTarget.id}`);
    try {
      await deleteListing(deleteTarget.id);
      await addActivityLog({
        action: "delete",
        entity: "listing",
        entityName: deleteTarget.title,
        details: "Listing deleted",
        performedBy: user?.name || "Admin",
      });
      toast.success("Listing deleted");
      refreshListings();
      setDeleteTarget(null);
      if (detailListing?.id === deleteTarget.id) setDetailListing(null);
    } catch {
      toast.error("Failed to delete listing");
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleFeatured = async (listing: Listing) => {
    const newFeatured = !listing.isFeatured;
    setActionLoading(`feature-${listing.id}`);
    try {
      await updateListing(listing.id, { isFeatured: newFeatured } as any);
      await addActivityLog({
        action: "update",
        entity: "listing",
        entityName: listing.title,
        details: newFeatured ? "Listing featured" : "Listing unfeatured",
        performedBy: user?.name || "Admin",
      });
      toast.success(newFeatured ? "Listing featured" : "Listing unfeatured");
      refreshListings();
      if (detailListing?.id === listing.id)
        setDetailListing({ ...detailListing, isFeatured: newFeatured });
    } catch {
      toast.error("Failed to update featured status");
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (listing: Listing) => {
    setEditForm({
      title: listing.title,
      description: listing.description || "",
      price: listing.price,
      category: listing.category,
    });
    setEditTarget(listing);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    setActionLoading(`edit-${editTarget.id}`);
    try {
      await updateListing(editTarget.id, editForm as any);
      await addActivityLog({
        action: "update",
        entity: "listing",
        entityName: editForm.title,
        details: "Listing edited by admin",
        performedBy: user?.name || "Admin",
      });
      toast.success("Listing updated");
      setEditTarget(null);
      refreshListings();
      if (detailListing?.id === editTarget.id) {
        setDetailListing({ ...detailListing, ...editForm });
      }
    } catch {
      toast.error("Failed to update listing");
    } finally {
      setActionLoading(null);
    }
  };

  const openDetail = async (listing: Listing) => {
    try {
      const full = await getListingById(listing.id);
      setDetailListing(full || listing);
      setImageIndex(0);
    } catch {
      setDetailListing(listing);
      setImageIndex(0);
    }
  };

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: listings.length };
    listings.forEach((l) => {
      counts[l.status] = (counts[l.status] || 0) + 1;
    });
    return counts;
  }, [listings]);

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-h1 text-navy-900 dark:text-navy-100">
          Manage Listings
        </h1>
        <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">
          Review, approve, and manage all listings
        </p>
      </div>

      {/* Search */}
      <div className="max-w-md">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400 dark:text-navy-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search listings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              "w-full h-10 pl-10 pr-4 rounded-xl text-body-sm",
              "bg-white dark:bg-navy-900",
              "border border-slate-200 dark:border-navy-700",
              "text-navy-900 dark:text-navy-100 placeholder:text-navy-400 dark:placeholder:text-navy-500",
              "focus:outline-none focus:ring-2 focus:ring-accent-500/40 focus:border-accent-500",
              "transition-shadow duration-200"
            )}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-navy-100 dark:border-navy-800 relative">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "relative px-4 py-2.5 text-body-sm font-medium whitespace-nowrap transition-colors -mb-px",
              activeTab === tab.key
                ? "text-accent-600 dark:text-accent-400"
                : "text-navy-500 hover:text-navy-700 dark:text-navy-400 dark:hover:text-navy-200"
            )}
          >
            {tab.label}
            <span className="ml-1.5 text-caption text-navy-400 dark:text-navy-500">
              ({tabCounts[tab.key] || 0})
            </span>
            {activeTab === tab.key && (
              <motion.div
                layoutId="admin-listings-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-500 rounded-full"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block card rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-navy-100 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-800/30">
              <th className="text-left px-5 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Listing
              </th>
              <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Category
              </th>
              <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Seller
              </th>
              <th className="text-right px-4 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Price
              </th>
              <th className="text-center px-4 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Status
              </th>
              <th className="text-center px-4 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Views
              </th>
              <th className="text-left px-4 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Date
              </th>
              <th className="text-right px-5 py-3 text-[10px] font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                Actions
              </th>
            </tr>
          </thead>
          <motion.tbody
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="divide-y divide-navy-50 dark:divide-navy-800"
          >
            {filtered.map((listing) => {
              const badge =
                STATUS_BADGE[listing.status] || STATUS_BADGE.active;
              return (
                <motion.tr
                  key={listing.id}
                  variants={staggerItem}
                  className="hover:bg-navy-50/50 dark:hover:bg-navy-800/20 transition-colors cursor-pointer"
                  onClick={() => openDetail(listing)}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      {/* Thumbnail */}
                      <div className="w-10 h-10 rounded-lg bg-navy-100 dark:bg-navy-800 overflow-hidden shrink-0">
                        {(listing.thumbnail || listing.images?.[0]) ? (
                          <img
                            src={listing.thumbnail || listing.images[0]}
                            alt=""
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package
                              size={16}
                              className="text-navy-400"
                            />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100 truncate max-w-[200px]">
                          {listing.title}
                        </p>
                        <p className="text-caption text-navy-400 dark:text-navy-500">
                          {listing.location.area}, {listing.location.city}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-body-sm text-navy-600 dark:text-navy-300">
                      {listing.category}
                    </span>
                    {listing.listingType && listing.listingType !== "sell" && (
                      <span className={cn(
                        "ml-1.5 text-micro font-bold px-1.5 py-0.5 rounded",
                        listing.listingType === "rent" ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300" :
                        listing.listingType === "hire" ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" :
                        listing.listingType === "free" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                        listing.listingType === "wanted" ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" :
                        "bg-slate-100 text-slate-600"
                      )}>
                        {listing.listingType}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1">
                      <span className="text-body-sm text-navy-600 dark:text-navy-300">
                        {listing.seller.name}
                      </span>
                      {listing.seller.isVerified && (
                        <BadgeCheck
                          size={14}
                          className="text-emerald-500"
                        />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">
                      {formatIndianPrice(listing.price)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <Badge variant={badge.variant} size="sm">
                      {badge.label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="text-body-sm text-navy-500 dark:text-navy-400">
                      {listing.views}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-caption text-navy-400 dark:text-navy-500">
                      {formatDate(listing.createdAt)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {listing.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleApprove(listing.id)}
                            icon={<CheckCircle2 />}
                            className="!h-7 !px-2"
                            disabled={actionLoading === `approve-${listing.id}`}
                            loading={actionLoading === `approve-${listing.id}`}
                          >
                            <span className="sr-only">Approve</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setShowRejectModal(listing)}
                            icon={<XCircle />}
                            className="!h-7 !px-2"
                            disabled={!!actionLoading}
                          >
                            <span className="sr-only">Reject</span>
                          </Button>
                        </>
                      )}
                      <div className="relative">
                        <button
                          onClick={() =>
                            setStatusMenu(
                              statusMenu === listing.id
                                ? null
                                : listing.id
                            )
                          }
                          className="p-1.5 rounded-lg text-navy-400 hover:bg-navy-100 dark:text-navy-500 dark:hover:bg-navy-800 transition-colors"
                          title="Change status"
                        >
                          <MoreVertical size={16} />
                        </button>
                        <AnimatePresence>
                          {statusMenu === listing.id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setStatusMenu(null)}
                              />
                              <motion.div
                                initial={{
                                  opacity: 0,
                                  scale: 0.95,
                                  y: -4,
                                }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{
                                  opacity: 0,
                                  scale: 0.95,
                                  y: -4,
                                }}
                                transition={{ duration: 0.15 }}
                                className="absolute right-0 top-full mt-1 z-20 w-36 bg-white dark:bg-navy-800 rounded-xl border border-navy-100 dark:border-navy-700 shadow-elevated py-1"
                              >
                                {(
                                  [
                                    "active",
                                    "pending",
                                    "rejected",
                                    "sold",
                                  ] as Listing["status"][]
                                ).map((s) => (
                                  <button
                                    key={s}
                                    onClick={() =>
                                      handleStatusChange(listing.id, s)
                                    }
                                    className={cn(
                                      "w-full text-left px-3 py-1.5 text-body-sm hover:bg-navy-50 dark:hover:bg-navy-700 transition-colors capitalize",
                                      listing.status === s
                                        ? "text-navy-900 dark:text-navy-100 font-medium"
                                        : "text-navy-600 dark:text-navy-300"
                                    )}
                                  >
                                    {s}
                                  </button>
                                ))}
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                      <button
                        onClick={() => handleToggleFeatured(listing)}
                        className={cn(
                          "p-1.5 rounded-lg transition-colors text-body-sm font-medium",
                          listing.isFeatured
                            ? "text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30 dark:hover:bg-amber-900/50"
                            : "text-navy-400 hover:bg-navy-100 dark:text-navy-500 dark:hover:bg-navy-800"
                        )}
                        title={listing.isFeatured ? "Unfeature" : "Feature"}
                        disabled={actionLoading === `feature-${listing.id}`}
                      >
                        {listing.isFeatured ? "★" : "☆"}
                      </button>
                      <button
                        onClick={() => setDeleteTarget(listing)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/30 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </motion.tbody>
        </table>
        {filtered.length === 0 && (
          <EmptyState
            icon={
              <Search className="w-9 h-9 text-slate-400 dark:text-navy-500" />
            }
            title="No listings found"
            description="Try adjusting your search or filter."
          />
        )}
      </div>

      {/* Mobile Cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="lg:hidden space-y-3"
      >
        {filtered.map((listing) => {
          const badge = STATUS_BADGE[listing.status] || STATUS_BADGE.active;
          return (
            <motion.div
              key={listing.id}
              variants={staggerItem}
              className="card rounded-2xl p-4 cursor-pointer"
              onClick={() => openDetail(listing)}
            >
              <div className="flex items-start gap-3">
                {/* Thumbnail */}
                <div className="w-16 h-16 rounded-lg bg-navy-100 dark:bg-navy-800 overflow-hidden shrink-0">
                  {(listing.thumbnail || listing.images?.[0]) ? (
                    <img
                      src={listing.thumbnail || listing.images[0]}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package size={20} className="text-navy-400" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-body-sm font-semibold text-navy-900 dark:text-navy-100 truncate">
                      {listing.title}
                    </p>
                    <Badge variant={badge.variant} size="sm">
                      {badge.label}
                    </Badge>
                  </div>
                  <p className="text-caption text-navy-400 dark:text-navy-500 mt-0.5">
                    {listing.location.area}, {listing.location.city}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-body-sm font-bold text-navy-900 dark:text-navy-100">
                      {formatIndianPrice(listing.price)}
                    </p>
                    <p className="text-caption text-navy-400">
                      {listing.seller.name}
                    </p>
                  </div>
                </div>
              </div>
              {listing.status === "pending" && (
                <div
                  className="mt-3 flex items-center gap-2 border-t border-navy-50 dark:border-navy-800 pt-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => handleApprove(listing.id)}
                    icon={<CheckCircle2 />}
                    disabled={actionLoading === `approve-${listing.id}`}
                    loading={actionLoading === `approve-${listing.id}`}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setShowRejectModal(listing)}
                    icon={<XCircle />}
                    disabled={!!actionLoading}
                  >
                    Reject
                  </Button>
                </div>
              )}
              <div
                className={cn(
                  "mt-3 flex items-center gap-2 pt-3",
                  listing.status !== "pending" ? "border-t border-navy-50 dark:border-navy-800" : ""
                )}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => handleToggleFeatured(listing)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
                    listing.isFeatured
                      ? "text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30 dark:hover:bg-amber-900/50"
                      : "text-navy-500 bg-navy-50 hover:bg-navy-100 dark:text-navy-400 dark:bg-navy-800 dark:hover:bg-navy-700"
                  )}
                  disabled={actionLoading === `feature-${listing.id}`}
                >
                  {listing.isFeatured ? "★ Featured" : "☆ Feature"}
                </button>
              </div>
            </motion.div>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState
            icon={
              <Search className="w-9 h-9 text-slate-400 dark:text-navy-500" />
            }
            title="No listings found"
            description="Try adjusting your search or filter."
          />
        )}
      </motion.div>

      {/* ======= LISTING DETAIL PANEL ======= */}
      <AnimatePresence>
        {detailListing && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
              onClick={() => setDetailListing(null)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-white dark:bg-navy-900 shadow-2xl overflow-y-auto"
            >
              {/* Detail Header */}
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-navy-900/95 backdrop-blur-sm border-b border-navy-100 dark:border-navy-800 px-6 py-4 flex items-center justify-between">
                <h2 className="text-h3 text-navy-900 dark:text-navy-100">
                  Listing Detail
                </h2>
                <button
                  onClick={() => setDetailListing(null)}
                  className="p-2 rounded-xl hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
                >
                  <X size={20} className="text-navy-500" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Image Gallery */}
                {detailListing.images && detailListing.images.length > 0 && (
                  <div>
                    <div className="relative rounded-xl overflow-hidden bg-navy-100 dark:bg-navy-800 aspect-[4/3]">
                      <img
                        src={detailListing.images[imageIndex]}
                        alt={detailListing.title}
                        loading="lazy"
                        className="w-full h-full object-contain"
                      />
                      {detailListing.images.length > 1 && (
                        <>
                          <button
                            onClick={() =>
                              setImageIndex(
                                (imageIndex - 1 + detailListing.images.length) %
                                  detailListing.images.length
                              )
                            }
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <button
                            onClick={() =>
                              setImageIndex(
                                (imageIndex + 1) %
                                  detailListing.images.length
                              )
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
                          >
                            <ChevronRight size={16} />
                          </button>
                          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/60 rounded-full text-white text-xs">
                            {imageIndex + 1} / {detailListing.images.length}
                          </div>
                        </>
                      )}
                    </div>
                    {/* Thumbnails */}
                    {detailListing.images.length > 1 && (
                      <div className="flex gap-2 mt-2 overflow-x-auto">
                        {detailListing.images.map((img, i) => (
                          <button
                            key={i}
                            onClick={() => setImageIndex(i)}
                            className={cn(
                              "w-16 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-colors",
                              i === imageIndex
                                ? "border-accent-500"
                                : "border-transparent"
                            )}
                          >
                            <img
                              src={img}
                              alt=""
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Status + Actions */}
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge
                    variant={
                      STATUS_BADGE[detailListing.status]?.variant || "default"
                    }
                    size="sm"
                  >
                    {STATUS_BADGE[detailListing.status]?.label ||
                      detailListing.status}
                  </Badge>
                  {detailListing.status === "pending" && (
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleApprove(detailListing.id)}
                        icon={<CheckCircle2 />}
                        disabled={actionLoading === `approve-${detailListing.id}`}
                        loading={actionLoading === `approve-${detailListing.id}`}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setShowRejectModal(detailListing)}
                        icon={<XCircle />}
                        disabled={!!actionLoading}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>

                {/* Listing Info */}
                <div className="card p-5 space-y-3">
                  <h3 className="text-h3 text-navy-900 dark:text-navy-100">
                    {detailListing.title}
                  </h3>
                  <p className="text-h2 font-bold text-accent-600 dark:text-accent-400">
                    {formatPrice(detailListing.price)}
                    {detailListing.priceType === "monthly" && (
                      <span className="text-body-sm font-normal text-navy-400">
                        /month
                      </span>
                    )}
                    {detailListing.priceType === "negotiable" && (
                      <span className="text-caption font-normal text-navy-400 ml-2">
                        (Negotiable)
                      </span>
                    )}
                  </p>
                  <div className="flex items-center gap-2 text-body-sm text-navy-500 dark:text-navy-400">
                    <Tag size={14} />
                    {detailListing.category}
                    {detailListing.subcategory &&
                      ` > ${detailListing.subcategory}`}
                  </div>
                  <div className="flex items-center gap-2 text-body-sm text-navy-500 dark:text-navy-400">
                    <MapPin size={14} />
                    {detailListing.location.area},{" "}
                    {detailListing.location.city} -{" "}
                    {detailListing.location.pincode}
                  </div>
                  <div className="pt-2 border-t border-navy-100 dark:border-navy-800">
                    <p className="text-body-sm text-navy-700 dark:text-navy-300 whitespace-pre-wrap">
                      {detailListing.description}
                    </p>
                  </div>

                  {/* Specs */}
                  {detailListing.specs &&
                    Object.keys(detailListing.specs).length > 0 && (
                      <div className="pt-2 border-t border-navy-100 dark:border-navy-800">
                        <h4 className="text-body-sm font-semibold text-navy-700 dark:text-navy-300 mb-2">
                          Specifications
                        </h4>
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(detailListing.specs).map(
                            ([key, val]) => (
                              <div key={key}>
                                <p className="text-caption text-navy-400">
                                  {key}
                                </p>
                                <p className="text-body-sm text-navy-700 dark:text-navy-200">
                                  {val}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  <div className="flex items-center gap-4 text-caption text-navy-400 pt-2 border-t border-navy-100 dark:border-navy-800">
                    <span className="flex items-center gap-1">
                      <Eye size={12} /> {detailListing.views} views
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />{" "}
                      {formatDate(detailListing.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Seller Info */}
                <div className="card p-5 space-y-3">
                  <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                    Seller Information
                  </h4>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center overflow-hidden shrink-0">
                      {detailListing.seller.avatar ? (
                        <img
                          src={detailListing.seller.avatar}
                          alt=""
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-semibold text-white">
                          {detailListing.seller.name
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <p className="text-body-sm font-medium text-navy-900 dark:text-navy-100">
                          {detailListing.seller.name}
                        </p>
                        {detailListing.seller.isVerified && (
                          <BadgeCheck
                            size={14}
                            className="text-emerald-500"
                          />
                        )}
                      </div>
                      <p className="text-caption text-navy-400 flex items-center gap-1">
                        <Phone size={10} />{" "}
                        {detailListing.seller.phone}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Listing Contact Info */}
                <div className="card p-5 space-y-3">
                  <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide flex items-center gap-2">
                    <Phone size={14} /> Contact Configuration
                  </h4>
                  <div className="space-y-2 text-body-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-caption text-navy-400">Contact Phone</span>
                      <span className="text-navy-700 dark:text-navy-300 font-medium font-mono text-xs">
                        {detailListing.contactPhone || detailListing.seller.phone || "—"}
                        {detailListing.useAccountPhone !== false
                          ? <span className="ml-1.5 text-emerald-500 text-[10px] font-normal">(same as account)</span>
                          : <span className="ml-1.5 text-amber-500 text-[10px] font-normal">(different number)</span>
                        }
                      </span>
                    </div>
                    {detailListing.contactName && (
                      <div className="flex items-center justify-between">
                        <span className="text-caption text-navy-400">Contact Name</span>
                        <span className="text-navy-700 dark:text-navy-300">{detailListing.contactName}</span>
                      </div>
                    )}
                    {detailListing.contactWhatsApp && detailListing.contactWhatsApp !== detailListing.contactPhone && (
                      <div className="flex items-center justify-between">
                        <span className="text-caption text-navy-400">WhatsApp</span>
                        <span className="text-navy-700 dark:text-navy-300 font-mono text-xs">{detailListing.contactWhatsApp}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-caption text-navy-400">Phone visible to buyers</span>
                      <span className={detailListing.showPhoneOnListing !== false ? "text-emerald-500" : "text-red-400"}>
                        {detailListing.showPhoneOnListing !== false ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submission Metadata */}
                {detailListing.submissionMeta && (
                  <div className="card p-5 space-y-3">
                    <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide flex items-center gap-2">
                      <Shield size={14} /> Submission Metadata
                    </h4>
                    <div className="grid grid-cols-2 gap-3 text-body-sm">
                      {detailListing.submissionMeta.ipAddress && (
                        <div>
                          <p className="text-caption text-navy-400">
                            IP Address
                          </p>
                          <p className="text-navy-700 dark:text-navy-300 font-mono text-xs">
                            {detailListing.submissionMeta.ipAddress}
                          </p>
                        </div>
                      )}
                      {detailListing.submissionMeta.geoCity && (
                        <div>
                          <p className="text-caption text-navy-400">
                            Location
                          </p>
                          <p className="text-navy-700 dark:text-navy-300">
                            {detailListing.submissionMeta.geoCity}
                          </p>
                        </div>
                      )}
                      {detailListing.submissionMeta.userAgent && (
                        <div className="col-span-2">
                          <p className="text-caption text-navy-400">
                            User Agent
                          </p>
                          <p className="text-navy-700 dark:text-navy-300 font-mono text-xs truncate">
                            {detailListing.submissionMeta.userAgent}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Admin Actions */}
                <div className="card p-5 space-y-3">
                  <h4 className="text-body-sm font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wide">
                    Admin Actions
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {detailListing.status === "pending" && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            handleApprove(detailListing.id)
                          }
                          icon={<CheckCircle2 />}
                          disabled={actionLoading === `approve-${detailListing.id}`}
                          loading={actionLoading === `approve-${detailListing.id}`}
                        >
                          Approve Listing
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() =>
                            setShowRejectModal(detailListing)
                          }
                          icon={<XCircle />}
                          disabled={!!actionLoading}
                        >
                          Reject Listing
                        </Button>
                      </>
                    )}
                    <button
                      onClick={() => handleToggleFeatured(detailListing)}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors",
                        detailListing.isFeatured
                          ? "text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30 dark:hover:bg-amber-900/50"
                          : "text-navy-500 bg-navy-50 hover:bg-navy-100 dark:text-navy-400 dark:bg-navy-800 dark:hover:bg-navy-700"
                      )}
                      disabled={actionLoading === `feature-${detailListing.id}`}
                    >
                      {detailListing.isFeatured ? "★ Featured" : "☆ Feature"}
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(detailListing)}
                      icon={<Pencil />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(detailListing)}
                      icon={<Trash2 />}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Reject Modal with Reason */}
      <Modal
        isOpen={!!showRejectModal}
        onClose={() => {
          setShowRejectModal(null);
          setRejectReason("");
        }}
        title="Reject Listing"
        mobileSheet
      >
        <div className="space-y-4">
          <p className="text-body-sm text-navy-600 dark:text-navy-300">
            Select a reason for rejecting{" "}
            <span className="font-semibold">
              &quot;{showRejectModal?.title}&quot;
            </span>
          </p>
          <div className="space-y-2">
            {REJECTION_REASONS.map((reason) => (
              <button
                key={reason}
                onClick={() => setRejectReason(reason)}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-lg text-body-sm transition-colors",
                  rejectReason === reason
                    ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800"
                    : "hover:bg-navy-50 dark:hover:bg-navy-800 text-navy-600 dark:text-navy-300"
                )}
              >
                {reason}
              </button>
            ))}
          </div>
          {rejectReason === "Other" && (
            <input
              type="text"
              placeholder="Enter custom reason..."
              className="w-full px-3 py-2 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-body-sm text-navy-900 dark:text-navy-100"
              onChange={(e) => setRejectReason(e.target.value || "Other")}
            />
          )}
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectModal(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                showRejectModal && handleReject(showRejectModal)
              }
              disabled={!rejectReason}
            >
              Reject
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Listing"
        mobileSheet
      >
        <div className="space-y-4">
          <p className="text-body-sm text-navy-600 dark:text-navy-300">
            Are you sure you want to delete{" "}
            <span className="font-semibold">
              &quot;{deleteTarget?.title}&quot;
            </span>
            ? This action cannot be undone.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Listing Modal */}
      <Modal
        isOpen={!!editTarget}
        onClose={() => setEditTarget(null)}
        title="Edit Listing"
        mobileSheet
      >
        <div className="space-y-4">
          <div>
            <label className="block text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1">Title</label>
            <input
              type="text"
              value={editForm.title}
              onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-body-sm focus:ring-2 focus:ring-accent-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1">Description</label>
            <textarea
              value={editForm.description}
              onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              rows={4}
              className="w-full px-3 py-2 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-body-sm focus:ring-2 focus:ring-accent-500 outline-none resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1">Price (₹)</label>
              <input
                type="number"
                value={editForm.price}
                onChange={(e) => setEditForm((f) => ({ ...f, price: Number(e.target.value) || 0 }))}
                className="w-full px-3 py-2 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-body-sm focus:ring-2 focus:ring-accent-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-body-sm font-medium text-navy-700 dark:text-navy-300 mb-1">Category</label>
              <input
                type="text"
                value={editForm.category}
                onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white text-body-sm focus:ring-2 focus:ring-accent-500 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleEditSave}
              loading={actionLoading === `edit-${editTarget?.id}`}
              disabled={!editForm.title.trim()}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

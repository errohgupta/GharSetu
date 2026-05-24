"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Eye,
  Edit3,
  Trash2,
  Package,
  MapPin,
  IndianRupee,
  Clock,
  CheckCircle,
  Tag,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import { staggerContainer, staggerItem, fadeInUp } from "@/lib/motion";
import Button from "@/components/ui/Button";
import ListingImage from "@/components/ui/ListingImage";
import Logo from "@/components/ui/Logo";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import toast from "react-hot-toast";
import { getListings, deleteListing, updateListing } from "@/lib/api-client";
import type { Listing } from "@/types";

const STATUS_TABS = [
  { key: "all", label: "All", labelHi: "सभी" },
  { key: "active", label: "Active", labelHi: "सक्रिय" },
  { key: "pending", label: "Pending", labelHi: "लंबित" },
  { key: "sold", label: "Sold", labelHi: "बेचा गया" },
] as const;

const STATUS_BADGE: Record<string, { variant: "success" | "warning" | "danger" | "default" | "info"; label: string }> = {
  active: { variant: "success", label: "Active" },
  pending: { variant: "warning", label: "Pending" },
  sold: { variant: "info", label: "Sold" },
  rejected: { variant: "danger", label: "Rejected" },
  expired: { variant: "default", label: "Expired" },
};

const tabContentVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

export default function MyListingsPage() {
  const router = useRouter();
  const { user, loading: authLoading, language } = useAuth();

  const [activeTab, setActiveTab] = useState<string>("all");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    type: "sold" | "delete";
    listingId: string;
    listingTitle: string;
  }>({ open: false, type: "sold", listingId: "", listingTitle: "" });

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?callbackUrl=/my-listings");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      loadListings();
    }
  }, [user]);

  const loadListings = () => {
    if (!user) return;
    setLoadingData(true);
    getListings({ sellerId: user.id, limit: 100 })
      .then((result) => setListings(result.items))
      .catch(() => setListings([]))
      .finally(() => setLoadingData(false));
  };

  const filteredListings = useMemo(() => {
    if (activeTab === "all") return listings;
    return listings.filter((l) => l.status === activeTab);
  }, [listings, activeTab]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: listings.length };
    for (const tab of STATUS_TABS) {
      if (tab.key !== "all") {
        counts[tab.key] = listings.filter((l) => l.status === tab.key).length;
      }
    }
    return counts;
  }, [listings]);

  const openMarkSoldModal = (listing: Listing) => {
    setConfirmModal({ open: true, type: "sold", listingId: listing.id, listingTitle: listing.title });
  };

  const openDeleteModal = (listing: Listing) => {
    setConfirmModal({ open: true, type: "delete", listingId: listing.id, listingTitle: listing.title });
  };

  const closeModal = () => {
    setConfirmModal((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmAction = async () => {
    const { type, listingId } = confirmModal;

    if (type === "sold") {
      // Optimistic update
      setListings((prev) =>
        prev.map((l) => (l.id === listingId ? { ...l, status: "sold" } : l))
      );
      closeModal();
      try {
        const result = await updateListing(listingId, { status: "sold" } as any);
        if (result) {
          toast.success(language === "hi" ? "लिस्टिंग बिक चुकी है" : "Listing marked as sold");
        } else {
          // Revert optimistic update
          setListings((prev) =>
            prev.map((l) => (l.id === listingId ? { ...l, status: "active" } : l))
          );
          toast.error(language === "hi" ? "स्थिति अपडेट नहीं हो सकी" : "Failed to mark as sold. Please try again.");
        }
      } catch {
        // Revert optimistic update
        setListings((prev) =>
          prev.map((l) => (l.id === listingId ? { ...l, status: "active" } : l))
        );
        toast.error(language === "hi" ? "स्थिति अपडेट नहीं हो सकी" : "Failed to mark as sold. Please try again.");
      }
    } else {
      // Delete
      closeModal();
      try {
        const deleted = await deleteListing(listingId);
        if (deleted) {
          setListings((prev) => prev.filter((l) => l.id !== listingId));
          toast.success(language === "hi" ? "लिस्टिंग हटा दी गई" : "Listing deleted");
        }
      } catch {
        /* deleteListing already shows toast */
      }
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf7f2] dark:bg-[#0d0a06]">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <Logo size="lg" showText />
          <p className="text-body-sm text-slate-500 dark:text-slate-400">{t("common.loading", language)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <Header />

      <main className="pt-24 pb-24 md:pb-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            animate="visible"
          >
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
              <div>
                <h1 className="text-h1 text-navy-900 dark:text-white">
                  {t("nav.myListings", language)}
                </h1>
                <p className="mt-1 text-body-sm text-slate-500 dark:text-slate-400">
                  {language === "hi"
                    ? `कुल ${listings.length} विज्ञापन`
                    : `${listings.length} listing${listings.length !== 1 ? "s" : ""} total`}
                </p>
              </div>
              <Link href="/post-ad">
                <Button variant="primary" icon={<Plus />}>
                  {t("nav.postAd", language)}
                </Button>
              </Link>
            </div>

            {/* Tabs — horizontally scrollable, no truncation */}
            <div className="flex gap-1 bg-white dark:bg-navy-900 rounded-2xl p-1.5 border border-slate-200/60 dark:border-navy-800/60 shadow-sm mb-6 overflow-x-auto scrollbar-hide">
              {STATUS_TABS.map((tab) => {
                const count = tabCounts[tab.key] ?? 0;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-body-sm font-medium whitespace-nowrap transition-colors",
                      isActive
                        ? "text-white"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-navy-800"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 bg-accent-600 dark:bg-accent-500 rounded-xl"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">
                      {language === "hi" ? tab.labelHi : tab.label}
                    </span>
                    <span
                      className={cn(
                        "relative z-10 text-micro px-1.5 py-0.5 rounded-full",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Listings Grid */}
            <AnimatePresence mode="wait">
              {loadingData ? (
                <motion.div
                  key="skeleton"
                  variants={tabContentVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="card rounded-2xl overflow-hidden animate-pulse">
                      <div className="aspect-[4/3] bg-slate-200 dark:bg-navy-800" />
                      <div className="p-4 space-y-3">
                        <div className="h-4 w-3/4 bg-slate-200 dark:bg-navy-800 rounded" />
                        <div className="h-5 w-1/3 bg-slate-200 dark:bg-navy-800 rounded" />
                        <div className="h-3 w-1/2 bg-slate-200 dark:bg-navy-800 rounded" />
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : filteredListings.length === 0 ? (
                <motion.div
                  key="empty"
                  variants={tabContentVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <EmptyState
                    icon={<Package className="w-9 h-9 text-accent-500" />}
                    title={language === "hi" ? "अभी तक कोई विज्ञापन नहीं" : "No listings yet"}
                    description={
                      language === "hi"
                        ? "अपना पहला विज्ञापन पोस्ट करें और लाखों खरीदारों तक पहुँचें।"
                        : "Post your first ad and reach millions of buyers across India."
                    }
                    action={
                      <Link href="/post-ad">
                        <Button variant="primary" icon={<Plus />}>
                          {language === "hi" ? "पहला विज्ञापन दें" : "Post Your First Ad"}
                        </Button>
                      </Link>
                    }
                    className="card rounded-2xl"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={activeTab}
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  {filteredListings.map((listing) => {
                    const badge = STATUS_BADGE[listing.status] || STATUS_BADGE.active;
                    const isSold = listing.status === "sold";
                    return (
                      <motion.div
                        key={listing.id}
                        variants={staggerItem}
                        className="card card-interactive rounded-2xl overflow-hidden group"
                      >
                        {/* Image */}
                        <div className="aspect-[4/3] bg-slate-100 dark:bg-navy-800 relative flex items-center justify-center">
                          <ListingImage src={listing.thumbnail || listing.images?.[0]} alt={listing.title} className="w-full h-full" />
                          <div className="absolute top-3 left-3">
                            <Badge variant={badge.variant} size="sm" animated>
                              {badge.label}
                            </Badge>
                          </div>
                        </div>

                        {/* Card content */}
                        <div className="p-4">
                          <h3 className="text-body-sm font-semibold text-navy-900 dark:text-white line-clamp-1">
                            {listing.title}
                          </h3>

                          <div className={cn("mt-2 flex items-center gap-1", isSold ? "text-slate-400 dark:text-slate-500" : "text-navy-800 dark:text-white")}>
                            <IndianRupee className="h-4 w-4" />
                            <span className={cn("font-bold text-body", isSold && "line-through")}>{formatIndianPrice(listing.price)}</span>
                            {listing.priceType !== "fixed" && (
                              <span className="text-caption text-slate-500 dark:text-slate-400 ml-1">
                                ({listing.priceType})
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center gap-3 text-caption text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {listing.location.city}
                            </span>
                            <span className="flex items-center gap-1" title={`${listing.views} ${language === "hi" ? "बार देखा गया" : "views"}`}>
                              <Eye className="h-3 w-3" />
                              {listing.views}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(listing.createdAt)}
                            </span>
                          </div>

                          {/* Actions — clear visual hierarchy */}
                          <div className="mt-4 flex flex-wrap gap-2">
                            {listing.status === "active" && (
                              <Button
                                variant="outline"
                                size="sm"
                                icon={<CheckCircle />}
                                onClick={() => openMarkSoldModal(listing)}
                                className="border-accent-200 text-accent-700 hover:bg-accent-50 dark:border-accent-500/30 dark:text-accent-400 dark:hover:bg-accent-500/10"
                              >
                                {language === "hi" ? "बिक गया" : "Mark Sold"}
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<Edit3 />}
                              onClick={() => router.push(`/post-ad?edit=${listing.id}`)}
                            >
                              {t("common.edit", language)}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<Trash2 />}
                              onClick={() => openDeleteModal(listing)}
                              className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                            >
                              {t("common.delete", language)}
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

      <MobileNav />

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.open}
        onClose={closeModal}
        onConfirm={handleConfirmAction}
        icon={confirmModal.type === "sold" ? <Tag /> : <Trash2 />}
        title={
          confirmModal.type === "sold"
            ? language === "hi" ? "बिक चुका चिह्नित करें" : "Mark as Sold"
            : language === "hi" ? "लिस्टिंग हटाएं" : "Delete Listing"
        }
        description={
          confirmModal.type === "sold" ? (
            <>
              {language === "hi" ? (
                <>क्या आप <strong>{confirmModal.listingTitle}</strong> को बिक चुका चिह्नित करना चाहते हैं? यह खोज परिणामों से हट जाएगी।</>
              ) : (
                <>Are you sure you want to mark <strong>&ldquo;{confirmModal.listingTitle}&rdquo;</strong> as sold? This will remove it from search results and notify interested buyers.</>
              )}
            </>
          ) : (
            <>
              {language === "hi" ? (
                <>क्या आप <strong>{confirmModal.listingTitle}</strong> को हटाना चाहते हैं? यह कार्रवाई पूर्ववत नहीं की जा सकती।</>
              ) : (
                <>Are you sure you want to delete <strong>&ldquo;{confirmModal.listingTitle}&rdquo;</strong>? This action cannot be undone.</>
              )}
            </>
          )
        }
        confirmLabel={
          confirmModal.type === "sold"
            ? language === "hi" ? "हाँ, बिक गया" : "Yes, Mark Sold"
            : language === "hi" ? "हाँ, हटाएं" : "Yes, Delete"
        }
        cancelLabel={language === "hi" ? "रद्द करें" : "Cancel"}
        variant={confirmModal.type === "sold" ? "primary" : "danger"}
      />
    </div>
  );
}

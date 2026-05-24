"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MapPin,
  Heart,
  Share2,
  Phone,
  MessageCircle,
  BadgeCheck,
  Eye,
  Clock,
  ArrowLeft,
  IndianRupee,
  ImageIcon,
  Package,
  Star,
  Flag,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn, formatDate } from "@/lib/utils";
import { getDisplayPrice } from "@/lib/format-price";
import { formatSpecBadges, badgeText } from "@/lib/format-specs";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import { getListingById, startConversation, getFavoriteIds, toggleFavorite, reportListing } from "@/lib/api-client";
import { collectDeviceInfo } from "@/lib/device-collector";
import { logDeviceAction } from "@/lib/api-client";
import Skeleton from "@/components/ui/Skeleton";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";
import { fadeInUp, staggerContainer, staggerItem } from "@/lib/motion";
import {
  CATEGORY_ICON_MAP,
  CATEGORY_COLOR_MAP,
  CATEGORY_ICON_COLOR,
  DEFAULT_CATEGORY_ICON,
} from "@/lib/category-config";
import type { Listing } from "@/types";

/** Official WhatsApp logo SVG */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function ListingDetailClient() {
  const params = useParams();
  const router = useRouter();
  const { language, user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPhone, setShowPhone] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState<string | null>(null);

  // Restore scroll position when returning from messages
  useEffect(() => {
    const saved = sessionStorage.getItem("gharsetu-listing-scroll");
    if (saved) {
      const y = parseInt(saved, 10);
      const timer = setTimeout(() => window.scrollTo(0, y), 100);
      sessionStorage.removeItem("gharsetu-listing-scroll");
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const id = params.id as string;
    if (id) {
      setActiveImage(0);
      setShowPhone(false);
      getListingById(id).then((found) => {
        setListing(found || null);
        setLoading(false);
        if (found) {
          collectDeviceInfo().then(info => logDeviceAction("listing_viewed", info))
            .catch(() => {});
        }
      }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    if (user && listing) {
      getFavoriteIds().then((ids) => {
        setIsFavorited(ids.includes(listing.id));
      });
    }
  }, [user, listing?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
        <Header />
        <main className="pt-20 pb-32 md:pb-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
              <div className="lg:col-span-2 space-y-4">
                <Skeleton variant="rectangular" className="aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl" />
                <div className="card p-5 space-y-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-8 w-40" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="card p-5 space-y-4">
                  <Skeleton className="h-4 w-16" />
                  <div className="flex items-center gap-3">
                    <Skeleton variant="circular" className="w-12 h-12" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                  <Skeleton variant="rectangular" className="h-12 w-full rounded-xl" />
                  <Skeleton variant="rectangular" className="h-12 w-full rounded-xl" />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
        <Header />
        <main className="pt-20 pb-32 md:pb-12">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <EmptyState
              icon={<Package className="w-9 h-9 text-slate-400 dark:text-navy-500" />}
              title={language === "hi" ? "विज्ञापन नहीं मिला" : "Listing Not Found"}
              description={
                language === "hi"
                  ? "यह विज्ञापन मौजूद नहीं है या हटा दिया गया है।"
                  : "This listing doesn't exist or has been removed."
              }
              action={
                <Link href="/search">
                  <Button variant="primary">{language === "hi" ? "विज्ञापन खोजें" : "Browse Listings"}</Button>
                </Link>
              }
            />
          </div>
        </main>
      </div>
    );
  }

  const CategoryIcon = CATEGORY_ICON_MAP[listing.categorySlug] || DEFAULT_CATEGORY_ICON;
  const colorGradient = CATEGORY_COLOR_MAP[listing.categorySlug] || "from-gray-500/20 to-slate-500/20";
  const iconColor = CATEGORY_ICON_COLOR[listing.categorySlug] || "text-gray-400";

  const priceLabel = () => getDisplayPrice(listing);

  const handleChat = async () => {
    if (!user) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/listing/${listing.id}`)}`);
      return;
    }
    if (user.id === listing.seller?.id) {
      toast.error(language === "hi" ? "यह आपका विज्ञापन है" : "This is your own listing");
      return;
    }
    const conv = await startConversation({
      listingId: listing.id,
      listingTitle: listing.title,
      sellerId: listing.seller?.id || "",
      sellerName: listing.seller?.name || "Seller",
      message: language === "hi"
        ? `नमस्ते, मुझे "${listing.title}" में रुचि है। क्या यह अभी उपलब्ध है?`
        : `Hi, I'm interested in "${listing.title}". Is it still available?`,
    });
    if (conv) {
      sessionStorage.setItem("gharsetu-listing-scroll", String(window.scrollY));
      router.push("/messages");
      toast.success(language === "hi" ? "बातचीत शुरू हो गई!" : "Conversation started!");
    }
  };

  const handleShare = async () => {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: listing.title, url: window.location.href });
        return;
      }
    } catch {
      // User cancelled share — fall through to copy
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const ta = document.createElement("textarea");
        ta.value = window.location.href;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      toast.success(language === "hi" ? "लिंक कॉपी हो गया!" : "Link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      toast.error(language === "hi" ? "पसंदीदा जोड़ने के लिए लॉगिन करें" : "Login to add favorites");
      router.push("/login");
      return;
    }
    const result = await toggleFavorite(listing.id);
    if (result) {
      setIsFavorited(result.favorited);
      if (result.favorited) toast(language === "hi" ? "पसंदीदा में जोड़ा गया" : "Added to favorites", { icon: "❤️" });
    }
  };

  // Use listing-specific contact phone, fall back to seller phone
  const listingPhone = listing.contactPhone || listing.seller?.phone || "";
  const listingWhatsApp = listing.contactWhatsApp || listingPhone;
  const phoneVisible = listing.showPhoneOnListing !== false && !!listingPhone;

  const handleWhatsApp = () => {
    const phone = listingWhatsApp.replace(/\D/g, "");
    if (!phone) {
      toast.error(language === "hi" ? "फ़ोन नंबर उपलब्ध नहीं है" : "Phone number not available");
      return;
    }
    const msg = encodeURIComponent(
      language === "hi"
        ? `नमस्ते, मैं GharSetu पर "${listing.title}" के बारे में बात करना चाहता/चाहती हूँ।`
        : `Hi, I'm contacting you about "${listing.title}" on GharSetu.`
    );
    window.open(`https://wa.me/${phone.startsWith("91") ? phone : "91" + phone}?text=${msg}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
      <Header />

      {/* pb-40 on mobile = space for sticky bar (68px) + MobileNav (64px) + safe area */}
      <main className="pt-20 pb-40 md:pb-12">
        {/* Back button */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-body-sm text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {language === "hi" ? "वापस जाएं" : "Back"}
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6">
            {/* Left column: Image + Details */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="lg:col-span-2 space-y-4"
            >
              {/* Image Gallery */}
              <motion.div variants={staggerItem}>
                <div
                  className={cn(
                    "relative aspect-[4/3] sm:aspect-[16/10] rounded-2xl overflow-hidden bg-gradient-to-br flex items-center justify-center",
                    colorGradient
                  )}
                >
                  {listing.images.length > 0 ? (
                    <motion.img
                      key={activeImage}
                      src={listing.images[activeImage] || listing.images[0]}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3 }}
                    />
                  ) : (
                    <CategoryIcon className={cn("w-20 h-20 sm:w-24 sm:h-24 opacity-40", iconColor)} />
                  )}

                  {listing.isFeatured && (
                    <span className="absolute top-3 left-3 sm:top-4 sm:left-4 inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-warm-500/90 text-white text-caption font-bold shadow-sm backdrop-blur-sm">
                      <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                      {language === "hi" ? "विशेष" : "Featured"}
                    </span>
                  )}

                  {/* Action buttons overlay — top right */}
                  <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={handleFavorite}
                      aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/80 dark:bg-navy-900/80 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-navy-800 transition-colors"
                    >
                      <Heart className={cn("w-[18px] h-[18px] sm:w-5 sm:h-5", isFavorited ? "text-rose-500 fill-rose-500" : "text-slate-600 dark:text-slate-300")} />
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={handleShare}
                      aria-label="Share listing"
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/80 dark:bg-navy-900/80 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-navy-800 transition-colors"
                    >
                      <Share2 className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-slate-600 dark:text-slate-300" />
                    </motion.button>
                  </div>

                  <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-2">
                    <span className="bg-navy-950/40 backdrop-blur-sm text-white text-caption px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" /> {listing.views}
                    </span>
                  </div>

                  {listing.images.length > 1 && (
                    <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 bg-navy-950/40 backdrop-blur-sm text-white text-caption px-2.5 py-1 rounded-full flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" /> {activeImage + 1}/{listing.images.length}
                    </div>
                  )}
                </div>

                {/* Thumbnail strip */}
                {listing.images.length > 1 && (
                  <div className="flex gap-2 mt-2.5 overflow-x-auto scrollbar-hide pb-1">
                    {listing.images.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImage(i)}
                        aria-label={`View image ${i + 1}`}
                        className={cn(
                          "shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 transition-all duration-200",
                          activeImage === i
                            ? "border-accent-500 ring-2 ring-accent-500/20"
                            : "border-transparent opacity-60 hover:opacity-100"
                        )}
                      >
                        <img src={img} alt={`${listing.title} ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>

              {/* SOLD Banner */}
              {listing.status === "sold" && (
                <motion.div variants={staggerItem} className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center shrink-0">
                    <span className="text-lg font-bold text-rose-500">!</span>
                  </div>
                  <div>
                    <p className="text-body-sm font-semibold text-rose-700 dark:text-rose-300">
                      {language === "hi" ? "यह विज्ञापन बिक चुका है" : "This listing has been sold"}
                    </p>
                    <p className="text-caption text-rose-500 dark:text-rose-400">
                      {language === "hi" ? "यह आइटम अब उपलब्ध नहीं है" : "This item is no longer available"}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Title + Price card */}
              <motion.div variants={staggerItem} className="card p-5 sm:p-6">
                {/* Category badge */}
                <span className="inline-block text-caption font-semibold text-accent-600 dark:text-accent-400 bg-accent-50 dark:bg-accent-500/10 px-2.5 py-1 rounded-full mb-3">
                  {listing.category}
                </span>

                {/* Title */}
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-navy-900 dark:text-white leading-snug mb-3">
                  {listing.title}
                </h1>

                {/* Price */}
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#c9954c]">
                    {priceLabel()}
                  </span>
                </div>

                {/* Location & Time */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-body-sm text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span className="truncate">{listing.location.area}, {listing.location.city} - {listing.location.pincode}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 shrink-0" />
                    {formatDate(listing.createdAt)}
                  </span>
                </div>
              </motion.div>

              {/* Description */}
              <motion.div variants={staggerItem} className="card p-5 sm:p-6">
                <h2 className="text-base sm:text-lg font-bold text-navy-900 dark:text-white mb-3">
                  {language === "hi" ? "विवरण" : "Description"}
                </h2>
                <p className="text-body-sm sm:text-body text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </motion.div>

              {/* Specifications */}
              {Object.keys(listing.specs).length > 0 && (
                <motion.div variants={staggerItem} className="card p-5 sm:p-6">
                  <h2 className="text-base sm:text-lg font-bold text-navy-900 dark:text-white mb-4">
                    {language === "hi" ? "विशेषताएं" : "Specifications"}
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    {Object.entries(listing.specs).map(([key, value]) => (
                      <div key={key} className="bg-slate-50 dark:bg-navy-800/40 rounded-xl p-3">
                        <p className="text-caption text-slate-400 dark:text-navy-400 mb-0.5">{key}</p>
                        <p className="text-body-sm font-semibold text-navy-900 dark:text-white">{value}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>

            {/* Right column: Seller card (desktop) */}
            <div className="space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.4 }}
                className="card p-5 sticky top-24"
              >
                {/* Seller info row */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center text-body font-bold text-white shrink-0">
                    {listing.seller?.name?.charAt(0) || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-body-sm font-semibold text-navy-900 dark:text-white truncate">
                        {listing.seller?.name || (language === "hi" ? "विक्रेता" : "Seller")}
                      </p>
                      {listing.seller?.isVerified && (
                        <BadgeCheck className="w-4 h-4 text-accent-500 shrink-0" />
                      )}
                    </div>
                    {listing.seller?.isVerified && (
                      <p className="text-micro text-emerald-600 dark:text-emerald-400 font-medium">
                        {language === "hi" ? "सत्यापित" : "Verified"}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action buttons — gated behind login */}
                {user ? (
                  <div className="space-y-2.5">
                    {phoneVisible && (
                      <Button
                        variant="primary"
                        fullWidth
                        size="md"
                        icon={<Phone className="w-4 h-4" />}
                        onClick={() => {
                          if (showPhone && listingPhone) {
                            window.open(`tel:${listingPhone}`, "_self");
                          } else {
                            setShowPhone(true);
                          }
                        }}
                      >
                        {showPhone && listingPhone
                          ? listingPhone
                          : language === "hi"
                            ? "फ़ोन नंबर देखें"
                            : "Show Phone Number"}
                      </Button>
                    )}

                    {listing.contactName && listing.contactName !== listing.seller?.name && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                        {language === "hi" ? "संपर्क" : "Contact"}: {listing.contactName}
                      </p>
                    )}

                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        fullWidth
                        size="md"
                        icon={<MessageCircle className="w-4 h-4" />}
                        disabled={listing.status === "sold"}
                        onClick={handleChat}
                      >
                        {language === "hi" ? "चैट" : "Chat"}
                      </Button>

                      {phoneVisible && (
                        <button
                          onClick={handleWhatsApp}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-body-sm font-semibold rounded-xl transition-colors"
                        >
                          <WhatsAppIcon className="w-4 h-4" />
                          WhatsApp
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="text-center py-2">
                      <p className="text-body-sm text-slate-500 dark:text-slate-400 mb-1">
                        {language === "hi" ? "📱 फ़ोन: ●●●●●●●●●●" : "📱 Phone: ●●●●●●●●●●"}
                      </p>
                      <p className="text-micro text-slate-400 dark:text-slate-500">
                        {language === "hi" ? "संपर्क जानकारी देखने के लिए लॉगिन करें" : "Login to view contact info"}
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      fullWidth
                      size="md"
                      icon={<Phone className="w-4 h-4" />}
                      onClick={() => router.push(`/login?callbackUrl=${encodeURIComponent(`/listing/${listing.id}`)}`)}
                    >
                      {language === "hi" ? "🔒 लॉगिन करें — संपर्क देखें" : "🔒 Login to See Contact"}
                    </Button>
                    <p className="text-center text-micro text-slate-400 dark:text-slate-500">
                      {language === "hi" ? "खाता नहीं है? " : "No account? "}
                      <button onClick={() => router.push(`/signup?callbackUrl=${encodeURIComponent(`/listing/${listing.id}`)}`)} className="text-accent-600 dark:text-accent-400 font-medium hover:underline">
                        {language === "hi" ? "मुफ़्त अकाउंट बनाएं" : "Create free account"}
                      </button>
                    </p>
                  </div>
                )}

                {/* Safety tip */}
                <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-warm-50 dark:bg-warm-500/10 rounded-lg">
                  <ShieldAlert className="w-3.5 h-3.5 text-warm-600 dark:text-warm-400 shrink-0" />
                  <p className="text-micro text-warm-700 dark:text-warm-300">
                    {language === "hi"
                      ? "सार्वजनिक स्थान पर मिलें। एडवांस में पैसे न दें।"
                      : "Meet publicly. Never pay in advance."}
                  </p>
                </div>

                {/* Report Listing */}
                <button
                  onClick={() => {
                    if (!user) {
                      toast.error(language === "hi" ? "रिपोर्ट करने के लिए लॉगिन करें" : "Login to report listings");
                      return;
                    }
                    setSelectedReportReason(null);
                    setReportModalOpen(true);
                  }}
                  className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 text-micro text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  {language === "hi" ? "रिपोर्ट करें" : "Report"}
                </button>
              </motion.div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile sticky bottom bar — sits above MobileNav (h-16 = 64px) */}
      <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 md:hidden bg-white/95 dark:bg-[#0d0a06]/95 backdrop-blur-xl border-t border-slate-100 dark:border-[#2d2820] px-4 py-2.5 shadow-lg">
        <div className="flex items-center gap-2.5">
          {/* Price */}
          <div className="flex-1 min-w-0">
            <p className="text-base font-bold text-[#c9954c] leading-tight truncate">
              {priceLabel()}
            </p>
          </div>

          {/* Action buttons */}
          {user ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleWhatsApp}
                className="h-10 w-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white flex items-center justify-center transition-colors"
                aria-label="WhatsApp"
              >
                <WhatsAppIcon className="w-[18px] h-[18px]" />
              </button>
              <Button
                variant="primary"
                size="md"
                icon={<MessageCircle className="w-4 h-4" />}
                disabled={listing.status === "sold"}
                onClick={handleChat}
              >
                {language === "hi" ? "चैट करें" : "Chat Now"}
              </Button>
            </div>
          ) : (
            <Button
              variant="primary"
              size="md"
              icon={<Phone className="w-4 h-4" />}
              onClick={() => router.push(`/login?callbackUrl=${encodeURIComponent(`/listing/${listing.id}`)}`)}
              className="shrink-0"
            >
              {language === "hi" ? "लॉगिन करें" : "Login to Contact"}
            </Button>
          )}
        </div>
      </div>

      {/* Report Listing Modal */}
      {listing && (
        <Modal isOpen={reportModalOpen} onClose={() => setReportModalOpen(false)} title={language === "hi" ? "रिपोर्ट का कारण चुनें" : "Select a reason to report"} size="sm">
          <div className="space-y-3">
            {[
              { value: "spam", label: "Spam", labelHi: "स्पैम" },
              { value: "misleading", label: "Misleading", labelHi: "भ्रामक" },
              { value: "prohibited", label: "Prohibited item", labelHi: "प्रतिबंधित सामान" },
              { value: "fraud", label: "Suspected fraud", labelHi: "धोखाधड़ी" },
              { value: "offensive", label: "Offensive content", labelHi: "आपत्तिजनक" },
              { value: "duplicate", label: "Duplicate listing", labelHi: "डुप्लीकेट" },
              { value: "other", label: "Other", labelHi: "अन्य" },
            ].map((r) => (
              <button
                key={r.value}
                onClick={() => setSelectedReportReason(r.value)}
                className={cn(
                  "w-full text-left px-4 py-3 rounded-xl border text-body-sm transition-colors",
                  selectedReportReason === r.value
                    ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10 text-accent-700 dark:text-accent-300 font-medium"
                    : "border-slate-200 dark:border-navy-700 text-navy-700 dark:text-navy-300 hover:bg-slate-50 dark:hover:bg-navy-800"
                )}
              >
                {language === "hi" ? r.labelHi : r.label}
              </button>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="outline" onClick={() => setReportModalOpen(false)}>
                {language === "hi" ? "रद्द करें" : "Cancel"}
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={!selectedReportReason}
                onClick={async () => {
                  if (!selectedReportReason) return;
                  setReportModalOpen(false);
                  const ok = await reportListing(listing.id, selectedReportReason);
                  if (ok) {
                    toast.success(
                      language === "hi"
                        ? "रिपोर्ट दर्ज हो गई। हमारी टीम जल्द समीक्षा करेगी।"
                        : "Report submitted. Our team will review this listing shortly."
                    );
                  }
                }}
              >
                {language === "hi" ? "रिपोर्ट भेजें" : "Submit Report"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <MobileNav />
    </div>
  );
}

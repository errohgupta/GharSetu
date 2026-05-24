"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Heart,
  MapPin,
  Star,
  BadgeCheck,
  ArrowRight,
  Package,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import { useAuth } from "@/lib/auth-context";
import { getListings, getFavoriteIds, toggleFavorite } from "@/lib/api-client";
import ListingImage from "@/components/ui/ListingImage";
import Skeleton from "@/components/ui/Skeleton";
import RetryableSection from "@/components/ui/RetryableSection";
import { staggerContainer, staggerItem, viewportOnce } from "@/lib/motion";
import {
  CATEGORY_ICON_MAP,
  CATEGORY_COLOR_MAP,
  CATEGORY_ICON_COLOR,
  DEFAULT_CATEGORY_ICON,
} from "@/lib/category-config";
import type { Listing } from "@/types";

export default function FeaturedListings() {
  const { language, user } = useAuth();
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const observerRef = useRef<HTMLDivElement>(null);

  const loadListings = useCallback((pageNum: number, append = false) => {
    if (pageNum === 1) {
      setLoading(true);
      setLoadError(false);
    } else {
      setLoadingMore(true);
    }

    getListings({ status: "active", limit: 10, page: pageNum })
      .then((result) => {
        if (append) {
          setListings((prev) => {
            const existingIds = new Set(prev.map((l) => l.id));
            const newItems = result.items.filter((l) => !existingIds.has(l.id));
            return [...prev, ...newItems];
          });
        } else {
          setListings(result.items);
        }
        setHasMore(pageNum < result.totalPages);
        setLoadError(false);
      })
      .catch(() => {
        if (pageNum === 1) setLoadError(true);
      })
      .finally(() => {
        setLoading(false);
        setLoadingMore(false);
      });
  }, []);

  useEffect(() => {
    loadListings(1);
  }, [loadListings]);

  useEffect(() => {
    if (user) {
      getFavoriteIds().then((ids) => setFavorites(new Set(ids)));
    }
  }, [user]);

  // Infinite scroll — IntersectionObserver on sentinel at bottom
  useEffect(() => {
    const el = observerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = page + 1;
          setPage(nextPage);
          loadListings(nextPage, true);
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loading, page, loadListings]);

  const handleToggleFavorite = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error(language === "hi" ? "पसंदीदा जोड़ने के लिए लॉगिन करें" : "Login to add favorites");
      return;
    }
    const result = await toggleFavorite(id);
    if (result) {
      setFavorites((prev) => {
        const next = new Set(prev);
        if (result.favorited) {
          next.add(id);
          toast(language === "hi" ? "पसंदीदा में जोड़ा गया" : "Added to favorites", { icon: "❤️" });
        } else {
          next.delete(id);
        }
        return next;
      });
    }
  };

  return (
    <section className="py-5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#1a1a1a] dark:text-[#f5f0eb]">
            {language === "hi" ? "आपके पास ट्रेंडिंग" : "Trending Near You"}
          </h2>
          <Link
            href="/search"
            className="flex items-center gap-1 text-xs font-medium text-[#c9954c] hover:text-[#b8853f] transition-colors group"
          >
            {language === "hi" ? "सभी देखें" : "See All"}
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Initial loading */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden bg-white dark:bg-[#1a1712] border border-slate-100 dark:border-[#2d2820]">
                <Skeleton variant="rectangular" className="aspect-[4/3]" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <RetryableSection onRetry={() => loadListings(1)} message="Couldn't load listings" compact />
        ) : listings.length === 0 ? (
          <div className="text-center py-16">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-[#1a1712]">
              <Package className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-sm text-slate-500">
              {language === "hi" ? "कोई विज्ञापन नहीं मिला" : "No listings found"}
            </p>
          </div>
        ) : (
          <>
            {/* 2-col grid on mobile, 3 on tablet, 4 on desktop */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3"
            >
              {listings.map((listing) => (
                <motion.div key={listing.id} variants={staggerItem}>
                  <ListingCard
                    listing={listing}
                    language={language}
                    isFavorited={favorites.has(listing.id)}
                    onToggleFavorite={(e) => handleToggleFavorite(e, listing.id)}
                  />
                </motion.div>
              ))}
            </motion.div>

            {/* Loading more indicator */}
            {loadingMore && (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 text-[#c9954c] animate-spin" />
              </div>
            )}

            {/* Infinite scroll sentinel */}
            <div ref={observerRef} className="h-4" />

            {/* End message */}
            {!hasMore && listings.length > 6 && (
              <p className="text-center text-xs text-slate-400 dark:text-slate-500 py-4">
                {language === "hi" ? "सभी विज्ञापन दिखाए गए" : "You've seen all listings"}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function ListingCard({
  listing,
  language,
  isFavorited,
  onToggleFavorite,
}: {
  listing: Listing;
  language: string;
  isFavorited: boolean;
  onToggleFavorite: (e: React.MouseEvent) => void;
}) {
  const CategoryIcon = CATEGORY_ICON_MAP[listing.categorySlug] || DEFAULT_CATEGORY_ICON;
  const colorGradient = CATEGORY_COLOR_MAP[listing.categorySlug] || "from-gray-600/30 to-slate-700/30";
  const iconColor = CATEGORY_ICON_COLOR[listing.categorySlug] || "text-gray-300";

  const priceLabel = () => {
    const p = formatIndianPrice(listing.price);
    if (listing.priceType === "monthly") return `${p}/mo`;
    if (listing.priceType === "yearly") return `${p}/yr`;
    return p;
  };

  return (
    <Link
      href={`/listing/${listing.id}`}
      onClick={() => sessionStorage.setItem("gharsetu-home-scroll", String(window.scrollY))}
      className="block group"
    >
      <div className="rounded-2xl overflow-hidden bg-white dark:bg-[#1a1712] border border-slate-100 dark:border-[#2d2820] shadow-sm hover:shadow-md transition-shadow h-full flex flex-col">
        {/* Image */}
        <div
          className={cn(
            "relative aspect-[4/3] bg-gradient-to-br flex items-center justify-center",
            colorGradient
          )}
        >
          <ListingImage
            src={listing.thumbnail || listing.images?.[0]}
            alt={listing.title}
            className="w-full h-full"
            fallbackIcon={<CategoryIcon className={cn("w-10 h-10 opacity-40", iconColor)} />}
          />

          {/* Featured badge */}
          {listing.isFeatured && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#c9954c]/90 text-white text-[10px] font-bold backdrop-blur-sm">
              <Star className="w-2.5 h-2.5 fill-current" />
              {language === "hi" ? "विशेष" : "Featured"}
            </span>
          )}

          {/* Listing type badge */}
          {listing.listingType && listing.listingType !== "sell" && (
            <span className={cn(
              "absolute left-2 px-2 py-0.5 rounded-md text-white text-[10px] font-bold backdrop-blur-sm",
              listing.isFeatured ? "top-8" : "top-2",
              listing.listingType === "rent" ? "bg-blue-500/90" :
              listing.listingType === "free" ? "bg-emerald-500/90" :
              listing.listingType === "hire" ? "bg-violet-500/90" :
              listing.listingType === "wanted" ? "bg-amber-500/90" : "bg-slate-500/90"
            )}>
              {listing.listingType === "rent" ? (language === "hi" ? "किराया" : "Rent") :
               listing.listingType === "free" ? (language === "hi" ? "मुफ़्त" : "Free") :
               listing.listingType === "hire" ? (language === "hi" ? "नौकरी" : "Hiring") :
               listing.listingType === "wanted" ? (language === "hi" ? "तलाश" : "Wanted") : ""}
            </span>
          )}

          {/* Favorite */}
          <motion.button
            onClick={onToggleFavorite}
            whileTap={{ scale: 0.85 }}
            aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center hover:bg-black/50 transition-colors"
          >
            <Heart
              className={cn(
                "w-3.5 h-3.5 transition-colors",
                isFavorited ? "text-rose-500 fill-rose-500" : "text-white/90"
              )}
            />
          </motion.button>
        </div>

        {/* Content */}
        <div className="p-3 flex-1 flex flex-col">
          {/* Price */}
          <span className="text-sm sm:text-base font-bold text-[#c9954c]">
            {priceLabel()}
          </span>

          {/* Title */}
          <h3 className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mt-0.5 line-clamp-2 leading-snug group-hover:text-[#c9954c] transition-colors">
            {listing.title}
          </h3>

          {/* Location + Date */}
          <div className="mt-auto pt-2 flex items-center justify-between text-[10px] sm:text-xs text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-0.5 truncate">
              <MapPin className="w-2.5 h-2.5 shrink-0" />
              {listing.location?.city}
            </span>
            <span className="shrink-0">{formatDate(listing.createdAt)}</span>
          </div>

          {/* Seller */}
          {listing.seller?.name && (
            <div className="flex items-center gap-1 mt-1 text-[10px] sm:text-xs text-slate-400 dark:text-slate-500">
              <span className="truncate">{listing.seller.name}</span>
              {listing.seller.isVerified && (
                <BadgeCheck className="w-3 h-3 text-[#c9954c] shrink-0" />
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

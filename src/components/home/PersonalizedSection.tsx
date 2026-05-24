"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Heart, MapPin, TrendingUp, ArrowRight, Package } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { formatIndianPrice } from "@/lib/format-price";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import ListingImage from "@/components/ui/ListingImage";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem, viewportOnce } from "@/lib/motion";
import {
  CATEGORY_ICON_MAP,
  CATEGORY_COLOR_MAP,
  CATEGORY_ICON_COLOR,
  DEFAULT_CATEGORY_ICON,
} from "@/lib/category-config";
import type { Listing } from "@/types";

const STORAGE_KEY = "gharsetu_recent_searches";
const MAX_TERMS = 10;
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw).slice(0, MAX_TERMS);
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string) {
  try {
    const existing = getRecentSearches();
    const filtered = existing.filter((t) => t.toLowerCase() !== term.toLowerCase());
    filtered.unshift(term);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered.slice(0, MAX_TERMS)));
  } catch {}
}

function removeRecentSearch(term: string) {
  try {
    const existing = getRecentSearches();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(existing.filter((t) => t !== term))
    );
  } catch {}
}

export default function PersonalizedSection() {
  const { language } = useAuth();
  const router = useRouter();
  const [terms, setTerms] = useState<string[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const searchTerms = getRecentSearches();
    setTerms(searchTerms);

    if (searchTerms.length === 0) {
      setLoading(false);
      return;
    }

    fetch(`${BASE_PATH}/api/listings/personalized?terms=${encodeURIComponent(searchTerms.join(","))}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.data) {
          setListings(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleRemoveTerm = (term: string) => {
    removeRecentSearch(term);
    const updated = terms.filter((t) => t !== term);
    setTerms(updated);

    if (updated.length === 0) {
      setListings([]);
      return;
    }

    // Re-fetch with updated terms
    fetch(`${BASE_PATH}/api/listings/personalized?terms=${encodeURIComponent(updated.join(","))}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.data) {
          setListings(data.data);
        }
      })
      .catch(() => {});
  };

  // Don't render if no search history
  if (!loading && terms.length === 0) return null;

  return (
    <section className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-[#1a1a1a] dark:text-[#f5f0eb]">
            {language === "hi" ? "आपकी खोज के आधार पर" : "Based on your searches"}
          </h2>
          <Link
            href="/search"
            className="flex items-center gap-1 text-xs font-medium text-[#c9954c] hover:text-[#b8853f] transition-colors"
          >
            {language === "hi" ? "सभी देखें" : "See All"}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Search term chips */}
        {terms.length > 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1">
            {terms.slice(0, 6).map((term) => (
              <span
                key={term}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-[#1a1712] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2d2820]"
              >
                {term}
                <button
                  onClick={() => handleRemoveTerm(term)}
                  className="p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-[#2d2820] transition-colors"
                  aria-label={`Remove ${term}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Listings */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden">
                <Skeleton variant="rectangular" className="h-32" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : listings.length > 0 ? (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
          >
            {listings.slice(0, 8).map((listing) => (
              <motion.div key={listing.id} variants={staggerItem}>
                <PersonalizedCard listing={listing} language={language} />
              </motion.div>
            ))}
          </motion.div>
        ) : null}
      </div>
    </section>
  );
}

function PersonalizedCard({
  listing,
  language,
}: {
  listing: Listing;
  language: string;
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
      <div className="rounded-2xl overflow-hidden bg-white dark:bg-[#1a1712] border border-slate-100 dark:border-[#2d2820] hover:shadow-md transition-shadow">
        {/* Image */}
        <div className={cn("relative h-28 sm:h-32 bg-gradient-to-br flex items-center justify-center", colorGradient)}>
          <ListingImage
            src={listing.thumbnail || listing.images?.[0]}
            alt={listing.title}
            className="w-full h-full"
            fallbackIcon={<CategoryIcon className={cn("w-10 h-10 opacity-40", iconColor)} />}
          />
        </div>

        {/* Content */}
        <div className="p-3">
          <span className="text-sm font-bold text-[#c9954c]">
            {priceLabel()}
          </span>
          <h3 className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1 group-hover:text-[#c9954c] transition-colors">
            {listing.title}
          </h3>
          <div className="flex items-center gap-1 mt-1.5 text-[10px] text-slate-400">
            <MapPin className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{listing.location?.city}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// Export saveRecentSearch so the search page can call it
export { saveRecentSearch, getRecentSearches };

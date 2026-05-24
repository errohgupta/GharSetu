"use client";

import { Suspense, useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { useAuth } from "@/lib/auth-context";
import { getListings, getCategories, getFavoriteIds, toggleFavorite } from "@/lib/api-client";
import type { Category, Listing } from "@/types";
import toast from "react-hot-toast";
import { formatDate, cn } from "@/lib/utils";
import { getDisplayPrice } from "@/lib/format-price";
import { formatSpecBadges, badgeText } from "@/lib/format-specs";
import VoiceSearch from "@/components/ui/VoiceSearch";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import { Search, MapPin, SlidersHorizontal, Heart, ArrowUpDown, BadgeCheck, X, Star, ChevronDown } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import ListingImage from "@/components/ui/ListingImage";
import { ACTIVE_CITY, IS_SINGLE_CITY } from "@/lib/city-config";
import { staggerContainer, staggerItem, viewportOnce } from "@/lib/motion";
import { saveRecentSearch } from "@/components/home/PersonalizedSection";

// Listing type options per category
const CATEGORY_LISTING_TYPES: Record<string, { value: string; label: string; labelHi: string }[]> = {
  "real-estate":  [{ value: "sell", label: "Buy", labelHi: "खरीदें" }, { value: "rent", label: "Rent", labelHi: "किराया" }],
  vehicles:       [{ value: "sell", label: "Buy", labelHi: "खरीदें" }, { value: "rent", label: "Rent", labelHi: "किराया" }],
  electronics:    [{ value: "sell", label: "Buy", labelHi: "खरीदें" }, { value: "rent", label: "Rent", labelHi: "किराया" }, { value: "free", label: "Free", labelHi: "मुफ़्त" }],
  furniture:      [{ value: "sell", label: "Buy", labelHi: "खरीदें" }, { value: "rent", label: "Rent", labelHi: "किराया" }, { value: "free", label: "Free", labelHi: "मुफ़्त" }],
  fashion:        [{ value: "sell", label: "Buy", labelHi: "खरीदें" }, { value: "free", label: "Free", labelHi: "मुफ़्त" }],
  jobs:           [{ value: "hire", label: "Hiring", labelHi: "नौकरी" }, { value: "wanted", label: "Looking", labelHi: "तलाश" }],
  services:       [{ value: "hire", label: "Offering", labelHi: "सेवा" }, { value: "wanted", label: "Looking", labelHi: "तलाश" }],
  "books-hobbies":[{ value: "sell", label: "Buy", labelHi: "खरीदें" }, { value: "free", label: "Free", labelHi: "मुफ़्त" }],
};

// Category-specific filter definitions — keys match category-specs.ts (what post-ad saves)
const CATEGORY_FILTERS: Record<string, { key: string; label: string; labelHi: string; options: { value: string; label: string }[] }[]> = {
  "real-estate": [
    { key: "propertyType", label: "Type", labelHi: "प्रकार", options: [
      { value: "apartment", label: "Apartment" }, { value: "house", label: "House" }, { value: "villa", label: "Villa" },
      { value: "plot", label: "Plot" }, { value: "shop", label: "Shop" }, { value: "office", label: "Office" }, { value: "pg", label: "PG/Hostel" },
    ]},
    { key: "bhk", label: "BHK", labelHi: "बीएचके", options: [
      { value: "1", label: "1 BHK" }, { value: "2", label: "2 BHK" }, { value: "3", label: "3 BHK" },
      { value: "4", label: "4 BHK" }, { value: "5+", label: "5+ BHK" },
    ]},
    { key: "bathrooms", label: "Bath", labelHi: "बाथरूम", options: [
      { value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4+", label: "4+" },
    ]},
    { key: "furnishing", label: "Furnishing", labelHi: "फर्निशिंग", options: [
      { value: "unfurnished", label: "Unfurnished" }, { value: "semi", label: "Semi-Furnished" }, { value: "fully", label: "Fully Furnished" },
    ]},
  ],
  vehicles: [
    { key: "vehicleType", label: "Type", labelHi: "प्रकार", options: [
      { value: "car", label: "Car" }, { value: "bike", label: "Bike" }, { value: "scooter", label: "Scooter" },
      { value: "auto", label: "Auto" }, { value: "truck", label: "Truck" },
    ]},
    { key: "fuel", label: "Fuel", labelHi: "ईंधन", options: [
      { value: "petrol", label: "Petrol" }, { value: "diesel", label: "Diesel" }, { value: "cng", label: "CNG" },
      { value: "electric", label: "Electric" }, { value: "hybrid", label: "Hybrid" },
    ]},
    { key: "transmission", label: "Transmission", labelHi: "ट्रांसमिशन", options: [
      { value: "manual", label: "Manual" }, { value: "automatic", label: "Automatic" },
    ]},
  ],
  electronics: [
    { key: "productType", label: "Product", labelHi: "उत्पाद", options: [
      { value: "mobile", label: "Mobile" }, { value: "laptop", label: "Laptop" }, { value: "tv", label: "TV" },
      { value: "camera", label: "Camera" }, { value: "tablet", label: "Tablet" }, { value: "other", label: "Other" },
    ]},
    { key: "condition", label: "Condition", labelHi: "स्थिति", options: [
      { value: "new", label: "New" }, { value: "like_new", label: "Like New" }, { value: "good", label: "Good" }, { value: "fair", label: "Fair" },
    ]},
  ],
  furniture: [
    { key: "furnitureType", label: "Type", labelHi: "प्रकार", options: [
      { value: "sofa", label: "Sofa" }, { value: "bed", label: "Bed" }, { value: "table", label: "Table" },
      { value: "chair", label: "Chair" }, { value: "wardrobe", label: "Wardrobe" }, { value: "dining", label: "Dining" },
    ]},
    { key: "condition", label: "Condition", labelHi: "स्थिति", options: [
      { value: "new", label: "New" }, { value: "like_new", label: "Like New" }, { value: "good", label: "Good" }, { value: "fair", label: "Fair" },
    ]},
    { key: "material", label: "Material", labelHi: "सामग्री", options: [
      { value: "wood", label: "Wood" }, { value: "metal", label: "Metal" }, { value: "plastic", label: "Plastic" },
      { value: "fabric", label: "Fabric" }, { value: "glass", label: "Glass" },
    ]},
  ],
  fashion: [
    { key: "clothingType", label: "Type", labelHi: "प्रकार", options: [
      { value: "mens", label: "Men's" }, { value: "womens", label: "Women's" }, { value: "kids", label: "Kids" },
      { value: "shoes", label: "Shoes" }, { value: "accessories", label: "Accessories" },
    ]},
    { key: "condition", label: "Condition", labelHi: "स्थिति", options: [
      { value: "new_with_tags", label: "New" }, { value: "like_new", label: "Like New" }, { value: "good", label: "Good" },
    ]},
  ],
  jobs: [
    { key: "jobType", label: "Job Type", labelHi: "प्रकार", options: [
      { value: "full-time", label: "Full-time" }, { value: "part-time", label: "Part-time" },
      { value: "contract", label: "Contract" }, { value: "internship", label: "Internship" }, { value: "freelance", label: "Freelance" },
    ]},
    { key: "workMode", label: "Mode", labelHi: "स्थान", options: [
      { value: "office", label: "Office" }, { value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" },
    ]},
    { key: "experience", label: "Exp", labelHi: "अनुभव", options: [
      { value: "fresher", label: "Fresher" }, { value: "1-2", label: "1-2 yrs" },
      { value: "2-5", label: "2-5 yrs" }, { value: "5-10", label: "5-10 yrs" }, { value: "10+", label: "10+" },
    ]},
  ],
  services: [
    { key: "serviceType", label: "Service", labelHi: "सेवा", options: [
      { value: "repair", label: "Repair" }, { value: "cleaning", label: "Cleaning" }, { value: "tuition", label: "Tuition" },
      { value: "plumbing", label: "Plumbing" }, { value: "electrician", label: "Electrician" },
      { value: "beauty", label: "Beauty" }, { value: "transport", label: "Transport" },
    ]},
  ],
  "books-hobbies": [
    { key: "itemType", label: "Type", labelHi: "प्रकार", options: [
      { value: "textbook", label: "Textbook" }, { value: "novel", label: "Novel" }, { value: "competitive", label: "Exam" },
      { value: "hobby_item", label: "Hobby" }, { value: "musical", label: "Instrument" }, { value: "sports", label: "Sports" },
    ]},
    { key: "condition", label: "Condition", labelHi: "स्थिति", options: [
      { value: "new", label: "New" }, { value: "like_new", label: "Like New" }, { value: "good", label: "Good" }, { value: "fair", label: "Fair" },
    ]},
  ],
};

export default function SearchClient() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-body-sm text-slate-500">Loading search...</div></div>}>
      <SearchContent />
    </Suspense>
  );
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function SearchContent() {
  const { language, user } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Restore scroll position when returning to search page
  useEffect(() => {
    const saved = sessionStorage.getItem("gharsetu-search-scroll");
    if (saved) {
      const y = parseInt(saved, 10);
      // Delay to let content render first
      const timer = setTimeout(() => window.scrollTo(0, y), 100);
      sessionStorage.removeItem("gharsetu-search-scroll");
      return () => clearTimeout(timer);
    }
  }, []);

  const initialQ = searchParams.get("q") || "";
  const initialCity = searchParams.get("city") || "";
  const initialCat = searchParams.get("category") || "";
  const initialSort = (searchParams.get("sort") as "latest" | "price-low" | "price-high") || "latest";
  const initialMinPrice = searchParams.get("minPrice") || "";
  const initialMaxPrice = searchParams.get("maxPrice") || "";
  const initialListingType = searchParams.get("listingType") || "";
  const showFavorites = searchParams.get("favorites") === "true";

  // Parse initial spec filters from URL
  const initialSpecs: Record<string, string> = {};
  searchParams.forEach((v, k) => {
    if (k.startsWith("specs.")) initialSpecs[k.slice(6)] = v;
  });

  const [query, setQuery] = useState(initialQ);
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(initialCat);
  const [listingType, setListingType] = useState(initialListingType);
  const [sortBy, setSortBy] = useState<"latest" | "price-low" | "price-high">(initialSort);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [specFilters, setSpecFilters] = useState<Record<string, string>>(initialSpecs);
  const [showFilters, setShowFilters] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const debouncedQuery = useDebounce(query, 300);
  const debouncedCity = useDebounce(city, 300);
  const debouncedMinPrice = useDebounce(minPrice, 500);
  const debouncedMaxPrice = useDebounce(maxPrice, 500);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [categories, setCategoriesList] = useState<Category[]>([]);
  const [results, setResults] = useState<Listing[]>([]);
  const [loadingResults, setLoadingResults] = useState(true);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const searchRequestRef = useRef(0);

  useEffect(() => {
    getCategories().then(setCategoriesList);
  }, []);

  useEffect(() => {
    if (user) {
      getFavoriteIds().then((ids) => setFavorites(new Set(ids)));
    }
  }, [user]);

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
        if (result.favorited) next.add(id);
        else next.delete(id);
        return next;
      });
    }
  };

  // Clear spec filters and listingType when category changes
  const prevCatRef = useRef(category);
  useEffect(() => {
    if (prevCatRef.current !== category) {
      setSpecFilters({});
      setListingType("");
      prevCatRef.current = category;
    }
  }, [category]);

  const listingTypeOptions = category ? (CATEGORY_LISTING_TYPES[category] || []) : [];

  const categoryFilterDefs = CATEGORY_FILTERS[category] || [];
  const activeSpecCount = Object.values(specFilters).filter(Boolean).length;

  // Active filter count
  const activeFilterCount = [category, city, minPrice, maxPrice, listingType].filter(Boolean).length + activeSpecCount;

  const clearAllFilters = () => {
    setQuery("");
    setCity("");
    setCategory("");
    setListingType("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("latest");
    setSpecFilters({});
  };

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, debouncedCity, category, listingType, sortBy, debouncedMinPrice, debouncedMaxPrice, specFilters]);

  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (debouncedCity) params.set("city", debouncedCity);
    if (category) params.set("category", category);
    if (listingType) params.set("listingType", listingType);
    if (sortBy !== "latest") params.set("sort", sortBy);
    if (debouncedMinPrice) params.set("minPrice", debouncedMinPrice);
    if (debouncedMaxPrice) params.set("maxPrice", debouncedMaxPrice);
    for (const [k, v] of Object.entries(specFilters)) {
      if (v) params.set(`specs.${k}`, v);
    }
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    const newUrl = qs ? `${pathname}?${qs}` : pathname;
    router.replace(newUrl, { scroll: false });
  }, [debouncedQuery, debouncedCity, category, listingType, sortBy, debouncedMinPrice, debouncedMaxPrice, specFilters, page, pathname, router]);

  useEffect(() => {
    // If favorites mode but user not logged in or no favorites, show empty
    if (showFavorites && !user) {
      setResults([]);
      setTotalResults(0);
      setTotalPages(0);
      setLoadingResults(false);
      return;
    }
    if (showFavorites && favorites.size === 0) {
      // Favorites haven't loaded yet — wait
      return;
    }

    setLoadingResults(true);
    // Track request to prevent stale responses
    const requestId = ++searchRequestRef.current;
    const activeSpecs: Record<string, string> = {};
    for (const [k, v] of Object.entries(specFilters)) {
      if (v) activeSpecs[k] = v;
    }

    getListings({
      search: debouncedQuery || undefined,
      category: category || undefined,
      listingType: listingType || undefined,
      city: debouncedCity || undefined,
      status: "active",
      sort: sortBy === "price-low" ? "price-low" : sortBy === "price-high" ? "price-high" : undefined,
      minPrice: debouncedMinPrice ? Number(debouncedMinPrice) : undefined,
      maxPrice: debouncedMaxPrice ? Number(debouncedMaxPrice) : undefined,
      page,
      limit: 18,
      ids: showFavorites ? Array.from(favorites) : undefined,
      specs: Object.keys(activeSpecs).length > 0 ? activeSpecs : undefined,
    })
      .then((result) => {
        if (requestId !== searchRequestRef.current) return; // Stale response
        setResults(result.items);
        setTotalPages(result.totalPages);
        setTotalResults(result.total);
        if (debouncedQuery.trim()) saveRecentSearch(debouncedQuery.trim());
      })
      .catch(() => {
        if (requestId !== searchRequestRef.current) return;
        toast.error(language === "hi" ? "लिस्टिंग लोड करने में विफल" : "Failed to load listings");
      })
      .finally(() => {
        if (requestId === searchRequestRef.current) setLoadingResults(false);
      });
  }, [debouncedQuery, debouncedCity, category, listingType, sortBy, debouncedMinPrice, debouncedMaxPrice, specFilters, page, showFavorites, favorites, user]);

  const priceLabel = (l: typeof results[0]) => getDisplayPrice(l);

  return (
    <>
      <Header />
      <main className="pt-20 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
        {/* Search Bar */}
        <div className="bg-white/80 dark:bg-[#1a1712]/80 backdrop-blur-xl border-b border-slate-100 dark:border-[#2d2820] sticky top-16 z-30">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex gap-2 items-center">
              <div className={cn(
                "flex-1 flex items-center gap-2 rounded-xl px-4 py-2.5 border transition-all duration-200",
                searchFocused
                  ? "bg-white dark:bg-navy-900 border-accent-300 dark:border-accent-500/50 ring-2 ring-accent-500/10 shadow-md"
                  : "bg-white dark:bg-navy-800 border-slate-200 dark:border-navy-700 shadow-sm"
              )}>
                <Search className={cn("w-4 h-4 shrink-0 transition-colors", searchFocused ? "text-accent-500" : "text-slate-400")} />
                <input
                  type="text"
                  placeholder={
                    IS_SINGLE_CITY
                      ? language === "hi"
                        ? `${ACTIVE_CITY.nameHi} में खोजें...`
                        : `Search in ${ACTIVE_CITY.name}...`
                      : language === "hi"
                      ? "फ़ोन, फ्लैट, कार खोजें..."
                      : "Search for phones, flats, cars..."
                  }
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  className="flex-1 bg-transparent outline-none text-[16px] text-navy-900 dark:text-white placeholder:text-slate-400"
                />
                {query && (
                  <button onClick={() => setQuery("")} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    <X className="w-4 h-4" />
                  </button>
                )}
                <VoiceSearch
                  onResult={(text) => setQuery(text)}
                  searchPage="search"
                />
              </div>

              {/* Desktop filters inline */}
              <div className="hidden md:flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder={language === "hi" ? "शहर..." : "City..."}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-28 bg-transparent outline-none text-body-sm text-navy-900 dark:text-white placeholder:text-slate-400"
                  />
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none cursor-pointer text-navy-900 dark:text-white"
                >
                  <option value="">{language === "hi" ? "सभी श्रेणियाँ" : "All Categories"}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>{language === "hi" ? c.nameHi : c.name}</option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    placeholder={language === "hi" ? "न्यूनतम ₹" : "Min ₹"}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-24 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white placeholder:text-slate-400"
                  />
                  <span className="text-slate-400 text-caption">–</span>
                  <input
                    type="number"
                    placeholder={language === "hi" ? "अधिकतम ₹" : "Max ₹"}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-24 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white placeholder:text-slate-400"
                  />
                </div>
                {/* Category-specific filters — desktop */}
                {categoryFilterDefs.map((f) => (
                  <select
                    key={f.key}
                    value={specFilters[f.key] || ""}
                    onChange={(e) => setSpecFilters((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    className="bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none cursor-pointer text-navy-900 dark:text-white"
                  >
                    <option value="">{language === "hi" ? f.labelHi : f.label}</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ))}
              </div>

              {/* Search button - visible on mobile */}
              <button
                type="button"
                onClick={() => {
                  if (query.trim()) {
                    const params = new URLSearchParams();
                    params.set("q", query.trim());
                    if (category) params.set("category", category);
                    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                  }
                }}
                className="md:hidden flex h-11 w-11 items-center justify-center rounded-xl bg-accent-600 hover:bg-accent-700 active:bg-accent-800 text-white shadow-sm shadow-accent-600/25 transition-colors shrink-0"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Mobile filter button */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  "md:hidden relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors",
                  "bg-slate-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300"
                )}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Mobile filters panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="md:hidden overflow-hidden"
                >
                  <div className="pt-3 space-y-2">
                    <div className="flex gap-2">
                      <input type="text" placeholder={language === "hi" ? "शहर..." : "City..."} value={city} onChange={(e) => setCity(e.target.value)}
                        className="flex-1 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white placeholder:text-slate-400" />
                      <select value={category} onChange={(e) => setCategory(e.target.value)}
                        className="flex-1 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white">
                        <option value="">{language === "hi" ? "सभी" : "All"}</option>
                        {categories.map((c) => <option key={c.id} value={c.slug}>{language === "hi" ? c.nameHi : c.name}</option>)}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input type="number" placeholder={language === "hi" ? "न्यूनतम ₹" : "Min ₹"} value={minPrice} onChange={(e) => setMinPrice(e.target.value)}
                        className="flex-1 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white placeholder:text-slate-400" />
                      <input type="number" placeholder={language === "hi" ? "अधिकतम ₹" : "Max ₹"} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}
                        className="flex-1 bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white placeholder:text-slate-400" />
                    </div>
                    {/* Category-specific filters — mobile */}
                    {categoryFilterDefs.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {categoryFilterDefs.map((f) => (
                          <select
                            key={f.key}
                            value={specFilters[f.key] || ""}
                            onChange={(e) => setSpecFilters((prev) => ({ ...prev, [f.key]: e.target.value }))}
                            className="flex-1 min-w-[120px] bg-slate-100 dark:bg-navy-800 rounded-xl px-3 py-2.5 text-body-sm outline-none text-navy-900 dark:text-white"
                          >
                            <option value="">{language === "hi" ? f.labelHi : f.label}</option>
                            {f.options.map((o) => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Listing type toggle — Rent/Buy/Free pills */}
            {listingTypeOptions.length > 0 && (
              <div className="flex items-center gap-1.5 mt-2">
                <button
                  onClick={() => setListingType("")}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-caption font-semibold transition-all",
                    !listingType
                      ? "bg-accent-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-navy-700"
                  )}
                >
                  {language === "hi" ? "सभी" : "All"}
                </button>
                {listingTypeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setListingType(listingType === opt.value ? "" : opt.value)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-caption font-semibold transition-all",
                      listingType === opt.value
                        ? "bg-accent-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-navy-700"
                    )}
                  >
                    {language === "hi" ? opt.labelHi : opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Active filter chips */}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {category && (
                  <FilterChip label={categories.find(c => c.slug === category)?.name || category} onRemove={() => setCategory("")} />
                )}
                {listingType && (
                  <FilterChip label={listingType === "rent" ? "Rent" : listingType === "sell" ? "Buy" : listingType === "hire" ? "Hiring" : listingType === "free" ? "Free" : listingType} onRemove={() => setListingType("")} />
                )}
                {city && <FilterChip label={city} onRemove={() => setCity("")} />}
                {minPrice && <FilterChip label={`Min ₹${minPrice}`} onRemove={() => setMinPrice("")} />}
                {maxPrice && <FilterChip label={`Max ₹${maxPrice}`} onRemove={() => setMaxPrice("")} />}
                {Object.entries(specFilters).map(([k, v]) => v ? (
                  <FilterChip key={k} label={`${k}: ${v}`} onRemove={() => setSpecFilters((prev) => { const next = { ...prev }; delete next[k]; return next; })} />
                ) : null)}
                <button onClick={clearAllFilters} className="text-caption font-medium text-accent-600 dark:text-accent-400 hover:underline">
                  {language === "hi" ? "सभी हटाएं" : "Clear all"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-5">
            <p className="text-body-sm text-slate-500 dark:text-slate-400">
              {loadingResults ? (
                <span className="inline-block w-32 h-4 skeleton-shimmer rounded" />
              ) : showFavorites ? (
                <>
                  <Heart className="w-4 h-4 inline text-rose-500 mr-1" />
                  <span className="font-semibold text-navy-900 dark:text-white">{totalResults}</span>{" "}
                  {language === "hi" ? "पसंदीदा" : `favorite${totalResults !== 1 ? "s" : ""}`}
                </>
              ) : (
                <>
                  <span className="font-semibold text-navy-900 dark:text-white">{totalResults}</span>{" "}
                  {language === "hi" ? "परिणाम मिले" : `result${totalResults !== 1 ? "s" : ""} found`}
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="text-body-sm bg-transparent outline-none cursor-pointer font-medium text-navy-900 dark:text-white">
                <option value="latest">{language === "hi" ? "नवीनतम" : "Latest"}</option>
                <option value="price-low">{language === "hi" ? "कम कीमत" : "Price: Low → High"}</option>
                <option value="price-high">{language === "hi" ? "अधिक कीमत" : "Price: High → Low"}</option>
              </select>
            </div>
          </div>

          {loadingResults ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card overflow-hidden">
                  <Skeleton variant="rectangular" className="aspect-[16/10]" />
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-32" />
                    <div className="flex gap-2">
                      <Skeleton className="h-6 w-16 rounded-md" />
                      <Skeleton className="h-6 w-16 rounded-md" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={showFavorites
                ? <Heart className="w-9 h-9 text-slate-400 dark:text-navy-500" />
                : <Search className="w-9 h-9 text-slate-400 dark:text-navy-500" />
              }
              title={
                showFavorites
                  ? language === "hi" ? "कोई पसंदीदा नहीं" : "No favorites yet"
                  : language === "hi"
                  ? `${ACTIVE_CITY.nameHi} में कोई परिणाम नहीं मिला`
                  : `No listings found${IS_SINGLE_CITY ? ` in ${ACTIVE_CITY.name}` : ""}`
              }
              description={
                showFavorites
                  ? language === "hi" ? "आपके पसंदीदा विज्ञापन यहाँ दिखाई देंगे" : "Listings you save will appear here"
                  : language === "hi"
                  ? "अपने खोज शब्द बदलें या फ़िल्टर हटाएं"
                  : "Try different keywords, remove filters, or browse categories instead"
              }
              action={
                <Link href={showFavorites ? "/search" : "/categories"}>
                  <Button variant="primary" size="md">
                    {showFavorites
                      ? (language === "hi" ? "विज्ञापन खोजें" : "Browse Listings")
                      : (language === "hi" ? "श्रेणियाँ देखें" : "Browse Categories")}
                  </Button>
                </Link>
              }
            />
          ) : (
            <>
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              >
                {results.map((listing) => (
                  <motion.div key={listing.id} variants={staggerItem}>
                    <Link href={`/listing/${listing.id}`} onClick={() => sessionStorage.setItem("gharsetu-search-scroll", String(window.scrollY))} className="card-interactive overflow-hidden group block h-full bg-white dark:bg-[#1a1712] border border-slate-100 dark:border-[#2d2820] rounded-xl">
                      <div className="relative aspect-[16/10]">
                        <ListingImage src={listing.thumbnail || listing.images?.[0]} alt={listing.title} className="w-full h-full" />
                        {listing.isFeatured && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1 bg-warm-500/90 text-white text-micro font-bold px-2.5 py-1 rounded-lg backdrop-blur-sm">
                            <Star className="w-3 h-3 fill-current" />
                            {language === "hi" ? "विशेष" : "Featured"}
                          </span>
                        )}
                        {listing.listingType && listing.listingType !== "sell" && (
                          <span className={cn(
                            "absolute top-3 left-3 text-white text-micro font-bold px-2.5 py-1 rounded-lg backdrop-blur-sm",
                            listing.isFeatured ? "top-10" : "top-3",
                            listing.listingType === "rent" ? "bg-blue-500/90" :
                            listing.listingType === "hire" ? "bg-violet-500/90" :
                            listing.listingType === "free" ? "bg-emerald-500/90" :
                            listing.listingType === "wanted" ? "bg-amber-500/90" : "bg-slate-500/90"
                          )}>
                            {listing.listingType === "rent" ? (language === "hi" ? "किराया" : "For Rent") :
                             listing.listingType === "hire" ? (language === "hi" ? "नौकरी" : "Hiring") :
                             listing.listingType === "free" ? (language === "hi" ? "मुफ़्त" : "Free") :
                             listing.listingType === "wanted" ? (language === "hi" ? "तलाश" : "Wanted") : ""}
                          </span>
                        )}
                        {listing.priceType === "negotiable" && (
                          <span className="absolute top-3 right-12 bg-emerald-500/90 text-white text-micro font-bold px-2.5 py-1 rounded-lg backdrop-blur-sm">
                            {language === "hi" ? "मोलभाव" : "Negotiable"}
                          </span>
                        )}
                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          className={cn(
                            "absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-colors",
                            "bg-navy-950/30 backdrop-blur-sm hover:bg-navy-950/50",
                            favorites.has(listing.id) ? "text-rose-500" : "text-white/90"
                          )}
                          aria-label={favorites.has(listing.id) ? "Remove from favorites" : "Add to favorites"}
                          onClick={(e) => handleToggleFavorite(e, listing.id)}>
                          <Heart className={cn("w-4 h-4", favorites.has(listing.id) && "fill-rose-500")} />
                        </motion.button>
                      </div>
                      <div className="p-4">
                        <span className="text-h3 text-[#c9954c] font-display">{priceLabel(listing)}</span>
                        <h3 className="text-body-sm font-medium mt-1 mb-1.5 line-clamp-2 text-slate-600 dark:text-slate-300 group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors">{listing.title}</h3>
                        <p className="text-caption text-slate-500 flex items-center gap-1 mb-3">
                          <MapPin className="w-3 h-3" /> {listing.location.area}, {listing.location.city}
                        </p>
                        {Object.keys(listing.specs).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {formatSpecBadges(listing.specs, listing.categorySlug).map((badge, idx) => (
                              <span key={idx} className="text-micro bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-md font-medium">{badgeText(badge)}</span>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-navy-800/60">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center text-[10px] font-bold text-white">
                              {listing.seller?.name?.[0] || "?"}
                            </div>
                            <span className="text-caption font-medium text-navy-700 dark:text-navy-300">{listing.seller?.name || "Seller"}</span>
                            {listing.seller?.isVerified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-accent-500" />
                            )}
                          </div>
                          <span className="text-micro text-slate-400">{formatDate(listing.createdAt)}</span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>

              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="mt-8"
              />
            </>
          )}
        </div>
      </main>
      <MobileNav />
    </>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-accent-50 dark:bg-accent-500/10 text-accent-700 dark:text-accent-300 text-caption font-medium">
      {label}
      <button onClick={onRemove} className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-accent-200 dark:hover:bg-accent-500/20 transition-colors">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

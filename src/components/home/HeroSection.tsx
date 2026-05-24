"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { ACTIVE_CITY } from "@/lib/city-config";
import VoiceSearch from "@/components/ui/VoiceSearch";
import CityRevealModal from "@/components/home/CityRevealModal";

const POPULAR_SEARCHES_EN = ["iPhone", "2BHK Flat", "Sofa Set", "Honda City", "Laptop", "AC", "Bike"];
const POPULAR_SEARCHES_HI = ["iPhone", "2BHK फ्लैट", "सोफा सेट", "Honda City", "लैपटॉप", "AC", "बाइक"];

/** Returns a time-of-day greeting */
function getGreeting(lang: string): string {
  const hour = new Date().getHours();
  if (lang === "hi") {
    if (hour < 12) return "सुप्रभात";
    if (hour < 17) return "नमस्कार";
    return "शुभ संध्या";
  }
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function HeroSection() {
  const { language, user } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const [showCityReveal, setShowCityReveal] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const popularSearches = language === "hi" ? POPULAR_SEARCHES_HI : POPULAR_SEARCHES_EN;
  const greeting = getGreeting(language);

  // IntersectionObserver for sticky detection (no scroll listener — performant)
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsSticky(!entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/search");
    }
  };

  const handlePillClick = (query: string) => {
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <>
      {/* ── Greeting banner ── */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-2 pt-2.5 pb-1.5"
        >
          {user ? (
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              <span className="text-[#c9954c] font-semibold">{greeting},</span>{" "}
              {user.name.split(" ")[0]}{" "}
            </p>
          ) : (
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              <span className="text-[#c9954c] font-semibold">
                {language === "hi" ? "नमस्ते" : "Namaste"}
              </span>{" "}
              —{" "}
              {language === "hi"
                ? `${ACTIVE_CITY.nameHi} में खरीदें, बेचें, किराए पर दें`
                : `Buy, Sell & Rent in ${ACTIVE_CITY.name}`}
            </p>
          )}
          <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 shrink-0 ml-auto">
            <MapPin className="w-3 h-3" />
            {language === "hi" ? ACTIVE_CITY.nameHi : ACTIVE_CITY.name}
          </span>
        </motion.div>
      </section>

      {/* Sentinel for IntersectionObserver — placed right above search */}
      <div ref={sentinelRef} className="h-0" />

      {/* ── Search bar — CSS sticky, ALWAYS opaque bg to prevent content bleed ── */}
      <div
        className={cn(
          "sticky z-40 will-change-transform",
          "bg-[#faf7f2] dark:bg-[#0d0a06]",
          isSticky && "shadow-[0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.3)] border-b border-slate-200/60 dark:border-[#2d2820]"
        )}
        style={{ top: "calc(3rem + env(safe-area-inset-top, 0px))" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <div className="max-w-[600px] mx-auto lg:mx-0">
            <form onSubmit={handleSearch}>
              <div
                className={cn(
                  "flex items-center gap-2 rounded-full px-4 transition-all duration-150 border-2",
                  isSticky ? "h-11" : "h-12",
                  focused
                    ? "bg-white dark:bg-[#1a1712] border-[#c9954c] shadow-md shadow-[#c9954c]/10"
                    : "bg-white dark:bg-[#1a1712] border-slate-200 dark:border-[#2d2820] shadow-sm"
                )}
              >
                <Search className={cn("w-4 h-4 shrink-0 transition-colors", focused ? "text-[#c9954c]" : "text-slate-400")} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder={
                    language === "hi"
                      ? `${ACTIVE_CITY.nameHi} में खोजें...`
                      : `Search in ${ACTIVE_CITY.name}...`
                  }
                  className="flex-1 bg-transparent outline-none text-[#1a1a1a] dark:text-[#f5f0eb] placeholder:text-slate-400 text-[16px] min-w-0"
                />
                <VoiceSearch
                  onResult={(text) => {
                    setSearchQuery(text);
                    setTimeout(() => router.push(`/search?q=${encodeURIComponent(text)}`), 500);
                  }}
                  searchPage="home"
                />
                {/* 👋 Hand gesture — opens CityRevealModal */}
                <button
                  type="button"
                  onClick={() => setShowCityReveal(true)}
                  className="shrink-0 text-lg leading-none hover:scale-110 active:scale-95 transition-transform"
                  aria-label="City info"
                >
                  👋
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.9 }}
                  className="w-8 h-8 shrink-0 rounded-full bg-[#c9954c] hover:bg-[#b8853f] text-white flex items-center justify-center transition-colors"
                  aria-label="Search"
                >
                  <Search className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            </form>

            {/* Popular chips — instant hide when sticky (no animation = no scroll lag) */}
            {!isSticky && (
              <div className="flex items-center gap-2 mt-2 overflow-x-auto scrollbar-hide pb-1">
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 shrink-0">
                  {language === "hi" ? "लोकप्रिय:" : "Popular:"}
                </span>
                {popularSearches.map((term) => (
                  <button
                    key={term}
                    onClick={() => handlePillClick(term)}
                    className="shrink-0 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-[#1a1712] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2d2820] hover:border-[#c9954c]/40 hover:text-[#c9954c] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CityRevealModal */}
      <CityRevealModal
        isOpen={showCityReveal}
        onClose={() => setShowCityReveal(false)}
        onExplore={() => {
          setShowCityReveal(false);
          router.push("/search");
        }}
        language={language}
      />
    </>
  );
}

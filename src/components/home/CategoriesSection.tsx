"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { getCategories } from "@/lib/api-client";
import Skeleton from "@/components/ui/Skeleton";
import { staggerContainer, staggerItem } from "@/lib/motion";
import type { Category } from "@/types";

// Premium background images per category slug
const CATEGORY_IMAGES: Record<string, string> = {
  "real-estate":
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80&auto=format",
  vehicles:
    "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&q=80&auto=format",
  electronics:
    "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&q=80&auto=format",
  furniture:
    "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80&auto=format",
  fashion:
    "https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&q=80&auto=format",
  jobs:
    "https://images.unsplash.com/photo-1497215842964-222b430dc094?w=600&q=80&auto=format",
  services:
    "https://images.unsplash.com/photo-1581783898377-1c85bf937427?w=600&q=80&auto=format",
  "books-hobbies":
    "https://images.unsplash.com/photo-1524578271613-d550eacf6090?w=600&q=80&auto=format",
  "pets-animals":
    "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&q=80&auto=format",
  "sports-fitness":
    "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&q=80&auto=format",
  "health-beauty":
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&q=80&auto=format",
  "kids-baby":
    "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&q=80&auto=format",
  "home-garden":
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80&auto=format",
  agriculture:
    "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=600&q=80&auto=format",
  education:
    "https://images.unsplash.com/photo-1523050854058-8df90110c476?w=600&q=80&auto=format",
  "music-instruments":
    "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&q=80&auto=format",
  "kitchen-dining":
    "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&q=80&auto=format",
  "weddings-events":
    "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&q=80&auto=format",
  "mobile-phones":
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80&auto=format",
  "business-industrial":
    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=80&auto=format",
};

// Gradient overlays per category
const CATEGORY_GRADIENTS: Record<string, string> = {
  "real-estate": "from-blue-900/80 via-blue-900/50 to-transparent",
  vehicles: "from-slate-900/80 via-slate-900/50 to-transparent",
  electronics: "from-amber-900/80 via-amber-900/50 to-transparent",
  furniture: "from-emerald-900/80 via-emerald-900/50 to-transparent",
  fashion: "from-pink-900/80 via-pink-900/50 to-transparent",
  jobs: "from-cyan-900/80 via-cyan-900/50 to-transparent",
  services: "from-orange-900/80 via-orange-900/50 to-transparent",
  "books-hobbies": "from-red-900/80 via-red-900/50 to-transparent",
  "pets-animals": "from-orange-900/80 via-orange-900/50 to-transparent",
  "sports-fitness": "from-teal-900/80 via-teal-900/50 to-transparent",
  "health-beauty": "from-fuchsia-900/80 via-fuchsia-900/50 to-transparent",
  "kids-baby": "from-sky-900/80 via-sky-900/50 to-transparent",
  "home-garden": "from-lime-900/80 via-lime-900/50 to-transparent",
  agriculture: "from-green-900/80 via-green-900/50 to-transparent",
  education: "from-indigo-900/80 via-indigo-900/50 to-transparent",
  "music-instruments": "from-purple-900/80 via-purple-900/50 to-transparent",
  "kitchen-dining": "from-red-900/80 via-red-900/50 to-transparent",
  "weddings-events": "from-rose-900/80 via-rose-900/50 to-transparent",
  "mobile-phones": "from-indigo-900/80 via-indigo-900/50 to-transparent",
  "business-industrial": "from-zinc-900/80 via-zinc-900/50 to-transparent",
};

function CategoryTile({
  category,
  language,
  featured,
  onClick,
}: {
  category: Category;
  language: string;
  featured?: boolean;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const count = category.listingsCount || 0;
  const bgImage = CATEGORY_IMAGES[category.slug] || "";
  const gradient =
    CATEGORY_GRADIENTS[category.slug] ||
    "from-slate-900/80 via-slate-900/50 to-transparent";

  return (
    <motion.button
      variants={staggerItem}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-[#c9954c]/25 dark:border-[#c9954c]/35",
        "group cursor-pointer",
        featured ? "aspect-[3/2]" : "aspect-[4/3]"
      )}
    >
      {/* Background image with onError fallback */}
      {bgImage && !imgError ? (
        <img
          src={bgImage}
          alt={category.name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      ) : (
        <div className={cn("absolute inset-0 bg-gradient-to-br", gradient.replace("/80", "/90").replace("/50", "/70"))} />
      )}

      {/* Gradient overlay */}
      <div className={cn("absolute inset-0 bg-gradient-to-t", gradient)} />

      {/* Hover border */}
      <div className="absolute inset-0 rounded-xl border-2 border-transparent group-hover:border-[#c9954c]/50 transition-colors duration-300" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3">
        <h3
          className={cn(
            "font-bold text-white leading-tight drop-shadow-lg",
            featured ? "text-sm sm:text-base lg:text-lg" : "text-xs sm:text-sm"
          )}
        >
          {language === "hi" ? category.nameHi : category.name}
        </h3>
        <p className="text-[10px] sm:text-xs text-white/70 font-medium mt-0.5">
          {count} {language === "hi" ? "विज्ञापन" : count === 1 ? "ad" : "ads"}
        </p>
      </div>
    </motion.button>
  );
}

export default function CategoriesSection() {
  const { language } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadCategories = () => {
    setError(false);
    setLoading(true);
    getCategories()
      .then(setCategories)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const navigateCategory = (slug: string) => {
    router.push(`/search?category=${slug}`);
  };

  // Layout:
  // Mobile (2-col): Row1 = 2 featured, Row2 = 2, Row3 = 2, Row4 = 1 + More = 8 slots
  // Tablet (3-col): Row1 = 3, Row2 = 3, Row3 = 1 + More = 8 slots
  // Desktop (4-col): Row1 = 4, Row2 = 3 + More = 8 slots
  const SHOW_COUNT = 7; // 7 categories + 1 "More" tile
  const visibleCategories = categories.slice(0, SHOW_COUNT);
  const hasMore = categories.length > SHOW_COUNT;

  return (
    <section className="pt-2 pb-3">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {error ? (
          <div className="text-center py-8">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
              {language === "hi"
                ? "श्रेणियाँ लोड करने में विफल"
                : "Failed to load categories"}
            </p>
            <button
              onClick={loadCategories}
              className="px-4 py-2 text-sm font-medium text-[#c9954c] border border-[#c9954c]/30 rounded-lg hover:bg-[#c9954c]/5 transition-colors"
            >
              {language === "hi" ? "पुनः प्रयास करें" : "Try Again"}
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton
                key={i}
                variant="rectangular"
                className="aspect-[4/3] rounded-xl"
              />
            ))}
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2"
          >
            {visibleCategories.map((cat, i) => (
              <CategoryTile
                key={cat.id}
                category={cat}
                language={language}
                featured={i < 2}
                onClick={() => navigateCategory(cat.slug)}
              />
            ))}

            {/* "More" tile */}
            {hasMore && (
              <motion.div variants={staggerItem}>
                <Link
                  href="/categories"
                  className="relative w-full aspect-[4/3] overflow-hidden rounded-xl border border-[#c9954c]/35 group cursor-pointer flex flex-col items-center justify-center bg-gradient-to-br from-[#c9954c]/10 to-[#c9954c]/5 dark:from-[#c9954c]/20 dark:to-[#c9954c]/5 hover:from-[#c9954c]/20 hover:to-[#c9954c]/10 transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-full bg-[#c9954c]/15 dark:bg-[#c9954c]/25 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <ArrowRight className="w-5 h-5 text-[#c9954c] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <span className="text-sm font-bold text-[#c9954c]">
                    {language === "hi" ? "और देखें" : "More"}
                  </span>
                  <span className="text-[10px] text-[#c9954c]/70 font-medium mt-0.5">
                    {categories.length - SHOW_COUNT}+{" "}
                    {language === "hi" ? "श्रेणियाँ" : "categories"}
                  </span>
                </Link>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}

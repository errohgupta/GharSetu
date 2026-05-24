"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import { useAuth } from "@/lib/auth-context";
import { getCategories } from "@/lib/api-client";
import type { Category } from "@/types";
import { t } from "@/lib/translations";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

// Same premium images used on the homepage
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

const CATEGORY_GRADIENTS: Record<string, string> = {
  "real-estate": "from-blue-900/70 via-blue-900/40 to-transparent",
  vehicles: "from-slate-900/70 via-slate-900/40 to-transparent",
  electronics: "from-amber-900/70 via-amber-900/40 to-transparent",
  furniture: "from-emerald-900/70 via-emerald-900/40 to-transparent",
  fashion: "from-pink-900/70 via-pink-900/40 to-transparent",
  jobs: "from-cyan-900/70 via-cyan-900/40 to-transparent",
  services: "from-orange-900/70 via-orange-900/40 to-transparent",
  "books-hobbies": "from-red-900/70 via-red-900/40 to-transparent",
  "pets-animals": "from-orange-900/70 via-orange-900/40 to-transparent",
  "sports-fitness": "from-teal-900/70 via-teal-900/40 to-transparent",
  "health-beauty": "from-fuchsia-900/70 via-fuchsia-900/40 to-transparent",
  "kids-baby": "from-sky-900/70 via-sky-900/40 to-transparent",
  "home-garden": "from-lime-900/70 via-lime-900/40 to-transparent",
  agriculture: "from-green-900/70 via-green-900/40 to-transparent",
  education: "from-indigo-900/70 via-indigo-900/40 to-transparent",
  "music-instruments": "from-purple-900/70 via-purple-900/40 to-transparent",
  "kitchen-dining": "from-red-900/70 via-red-900/40 to-transparent",
  "weddings-events": "from-rose-900/70 via-rose-900/40 to-transparent",
  "mobile-phones": "from-indigo-900/70 via-indigo-900/40 to-transparent",
  "business-industrial": "from-zinc-900/70 via-zinc-900/40 to-transparent",
};

function CategoryTile({
  category,
  language,
  onClick,
}: {
  category: Category;
  language: string;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const count = category.listingsCount || 0;
  const bgImage = CATEGORY_IMAGES[category.slug] || "";
  const gradient = CATEGORY_GRADIENTS[category.slug] || "from-slate-900/70 via-slate-900/40 to-transparent";

  return (
    <motion.button
      variants={staggerItem}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="relative w-full overflow-hidden rounded-xl border border-[#c9954c]/25 dark:border-[#c9954c]/35 group cursor-pointer aspect-[4/3]"
    >
      {/* Background image with fallback */}
      {bgImage && !imgError ? (
        <img
          src={bgImage}
          alt={category.name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      ) : (
        <div className={cn("absolute inset-0 bg-gradient-to-br", gradient.replace("/70", "/90").replace("/40", "/70"))} />
      )}

      {/* Gradient overlay */}
      <div className={cn("absolute inset-0 bg-gradient-to-t", gradient)} />

      {/* Gold border glow on hover */}
      <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-[#c9954c]/50 transition-colors duration-300" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <h3 className="text-base sm:text-lg font-bold text-white leading-tight drop-shadow-lg">
          {language === "hi" ? category.nameHi : category.name}
        </h3>
        <p className="text-xs text-white/70 font-medium mt-0.5">
          {count} {language === "hi" ? "विज्ञापन" : count === 1 ? "ad" : "ads"}
        </p>
        {category.description && (
          <p className="text-[10px] text-white/50 mt-0.5 line-clamp-1">
            {category.description}
          </p>
        )}
      </div>
    </motion.button>
  );
}

export default function CategoriesClient() {
  const { language } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Header />
      <main className="pt-20 pb-24 md:pb-12 min-h-screen bg-[#faf7f2] dark:bg-[#0d0a06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-center mb-8"
          >
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1a1a1a] dark:text-[#f5f0eb] mb-2">
              {language === "hi" ? "सभी श्रेणियाँ" : "All Categories"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {language === "hi"
                ? "अपनी ज़रूरत के अनुसार श्रेणी चुनें और खरीदारी शुरू करें"
                : "Browse all categories and find exactly what you need"}
            </p>
          </motion.div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} variant="rectangular" className="aspect-[16/10] rounded-2xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="w-9 h-9 text-slate-400 dark:text-slate-500" />}
              title={language === "hi" ? "कोई श्रेणी नहीं" : "No categories yet"}
              description={language === "hi" ? "जल्द ही श्रेणियाँ जोड़ी जाएंगी" : "Categories will be added soon"}
            />
          ) : (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
            >
              {categories.map((cat) => (
                <CategoryTile
                  key={cat.id}
                  category={cat}
                  language={language}
                  onClick={() => router.push(`/search?category=${cat.slug}`)}
                />
              ))}
            </motion.div>
          )}
        </div>
      </main>
      <MobileNav />
    </>
  );
}

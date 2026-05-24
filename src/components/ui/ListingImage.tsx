"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ListingImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
}

export default function ListingImage({
  src,
  alt,
  className,
  fallbackIcon,
}: ListingImageProps) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const isBase64 = src?.startsWith("data:image/");

  if (!src || error) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 bg-slate-100 dark:bg-navy-800/60",
          className
        )}
      >
        {fallbackIcon || (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200/80 dark:bg-navy-700/60">
            <ImageIcon className="w-7 h-7 text-slate-400 dark:text-navy-500" />
          </div>
        )}
        <span className="text-caption text-slate-400 dark:text-navy-500">No image</span>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-slate-100 dark:bg-navy-800/60", className)}>
      {/* Shimmer placeholder while loading */}
      {!loaded && (
        <div className="absolute inset-0 skeleton-shimmer" />
      )}

      <motion.img
        src={src}
        alt={alt}
        initial={{ opacity: 0 }}
        animate={{ opacity: loaded ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={cn("h-full w-full object-cover")}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        {...(isBase64 ? { fetchPriority: "low" as any } : {})}
      />
    </div>
  );
}

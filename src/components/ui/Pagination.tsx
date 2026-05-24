"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export default function Pagination({
  page,
  totalPages,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: (number | "...")[] = [];
  const range = 2;
  const start = Math.max(2, page - range);
  const end = Math.min(totalPages - 1, page + range);

  pages.push(1);
  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push("...");
  if (totalPages > 1) pages.push(totalPages);

  const navBtnClass = cn(
    "flex h-10 w-10 items-center justify-center rounded-xl text-navy-500",
    "hover:bg-slate-100 hover:text-navy-700",
    "disabled:opacity-30 disabled:pointer-events-none",
    "transition-colors duration-150",
    "dark:text-navy-400 dark:hover:bg-navy-800 dark:hover:text-navy-200"
  );

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-center gap-1", className)}
    >
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className={navBtnClass}
        aria-label="Previous page"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {pages.map((p, i) =>
        p === "..." ? (
          <span
            key={`ellipsis-${i}`}
            className="px-1 text-body-sm text-navy-400 dark:text-navy-500"
          >
            ...
          </span>
        ) : (
          <motion.button
            key={p}
            onClick={() => onPageChange(p)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "relative flex h-10 min-w-[40px] items-center justify-center rounded-xl text-body-sm font-semibold transition-colors duration-150",
              p === page
                ? "bg-accent-600 text-white shadow-glow-accent dark:bg-accent-500"
                : "text-navy-600 hover:bg-slate-100 dark:text-navy-300 dark:hover:bg-navy-800"
            )}
          >
            {p}
          </motion.button>
        )
      )}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={navBtnClass}
        aria-label="Next page"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}

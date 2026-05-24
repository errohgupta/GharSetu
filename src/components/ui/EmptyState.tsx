"use client";

import { motion } from "framer-motion";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { fadeInUp } from "@/lib/motion";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className={cn("py-20 text-center", className)}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
        className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 shadow-subtle dark:from-navy-800/80 dark:to-navy-800/40"
      >
        {icon || <Package className="w-9 h-9 text-slate-400 dark:text-navy-500" />}
      </motion.div>
      <h3 className="text-h3 text-navy-900 dark:text-white mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-body-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-8 text-balance">
          {description}
        </p>
      )}
      {action && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
        >
          {action}
        </motion.div>
      )}
    </motion.div>
  );
}

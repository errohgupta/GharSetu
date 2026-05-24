"use client";

import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { overlayVariants, modalVariants } from "@/lib/motion";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary" | "warning";
}

const variantStyles = {
  danger: {
    iconBg: "bg-rose-100 dark:bg-rose-500/15",
    iconText: "text-rose-600 dark:text-rose-400",
    button:
      "bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white dark:bg-rose-600 dark:hover:bg-rose-500",
  },
  primary: {
    iconBg: "bg-accent-100 dark:bg-accent-500/15",
    iconText: "text-accent-600 dark:text-accent-400",
    button:
      "bg-accent-600 hover:bg-accent-700 active:bg-accent-800 text-white dark:bg-accent-500 dark:hover:bg-accent-400",
  },
  warning: {
    iconBg: "bg-amber-100 dark:bg-amber-500/15",
    iconText: "text-amber-600 dark:text-amber-400",
    button:
      "bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white dark:bg-amber-500 dark:hover:bg-amber-400",
  },
};

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  icon,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
}: ConfirmationModalProps) {
  const [loading, setLoading] = useState(false);
  const styles = variantStyles[variant];

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && !loading) onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onKeyDown={handleKeyDown}
        >
          {/* Overlay */}
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm"
            onClick={loading ? undefined : onClose}
            aria-hidden="true"
          />

          {/* Card */}
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="relative z-10 w-full max-w-sm bg-white dark:bg-navy-900 rounded-2xl shadow-elevated dark:ring-1 dark:ring-navy-700/80 overflow-hidden"
          >
            <div className="px-6 pt-6 pb-5">
              {/* Icon */}
              {icon && (
                <div
                  className={cn(
                    "mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl",
                    styles.iconBg
                  )}
                >
                  <span className={cn("[&>svg]:h-6 [&>svg]:w-6", styles.iconText)}>
                    {icon}
                  </span>
                </div>
              )}

              {/* Title */}
              <h3 className="text-center text-body font-bold text-navy-900 dark:text-white">
                {title}
              </h3>

              {/* Description */}
              {description && (
                <div className="mt-2 text-center text-body-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {description}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 px-6 pb-6">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className={cn(
                  "flex-1 h-11 rounded-xl text-body-sm font-semibold transition-colors duration-150",
                  "border border-slate-200 text-navy-700 bg-white hover:bg-slate-50",
                  "dark:border-navy-700 dark:text-navy-200 dark:bg-transparent dark:hover:bg-navy-800/40",
                  loading && "opacity-40 pointer-events-none"
                )}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={loading}
                className={cn(
                  "flex-1 h-11 rounded-xl text-body-sm font-semibold transition-colors duration-150 flex items-center justify-center gap-2",
                  styles.button,
                  loading && "opacity-70 pointer-events-none"
                )}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Please wait…</span>
                  </>
                ) : (
                  confirmLabel
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

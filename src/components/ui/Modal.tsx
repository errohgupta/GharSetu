"use client";

import { type ReactNode, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { overlayVariants, modalVariants, sheetVariants } from "@/lib/motion";

const sizeStyles = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
} as const;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: keyof typeof sizeStyles;
  /** Use mobile bottom sheet presentation on small screens */
  mobileSheet?: boolean;
  className?: string;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  mobileSheet = false,
  className,
}: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();

      // Focus trap
      if (e.key === "Tab" && contentRef.current) {
        const focusable = contentRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      // Auto-focus first focusable element
      requestAnimationFrame(() => {
        const el = contentRef.current?.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        el?.focus();
      });
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleKeyDown]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          {/* Overlay */}
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-navy-950/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Card — bottom sheet on mobile if enabled, centered on desktop */}
          <motion.div
            ref={contentRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            variants={mobileSheet ? sheetVariants : modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              "relative z-10 w-full bg-white shadow-elevated",
              "dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/80",
              mobileSheet
                ? "rounded-t-2xl sm:rounded-2xl max-h-[85vh]"
                : "rounded-2xl max-h-[90vh]",
              sizeStyles[size],
              className
            )}
          >
            {/* Drag handle for mobile sheet */}
            {mobileSheet && (
              <div className="flex justify-center pt-3 pb-1 sm:hidden">
                <div className="h-1 w-8 rounded-full bg-slate-300 dark:bg-navy-600" />
              </div>
            )}

            {/* Header */}
            {title && (
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-navy-800">
                <h2 className="text-h3 text-navy-900 dark:text-white">
                  {title}
                </h2>
                <button
                  onClick={onClose}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg",
                    "text-navy-400 hover:bg-slate-100 hover:text-navy-600",
                    "transition-colors duration-150",
                    "dark:text-navy-500 dark:hover:bg-navy-800 dark:hover:text-navy-300"
                  )}
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Close button when no title */}
            {!title && (
              <button
                onClick={onClose}
                className={cn(
                  "absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg",
                  "text-navy-400 hover:bg-slate-100 hover:text-navy-600",
                  "transition-colors duration-150",
                  "dark:text-navy-500 dark:hover:bg-navy-800 dark:hover:text-navy-300"
                )}
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Body */}
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

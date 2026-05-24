"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface RetryableSectionProps {
  onRetry: () => void;
  message?: string;
  className?: string;
  compact?: boolean;
}

export default function RetryableSection({
  onRetry,
  message = "Something went wrong",
  className,
  compact = false,
}: RetryableSectionProps) {
  if (compact) {
    return (
      <div className={cn("flex items-center justify-center gap-3 py-6", className)}>
        <WifiOff className="w-4 h-4 text-slate-400 dark:text-navy-500" />
        <span className="text-sm text-slate-500 dark:text-slate-400">{message}</span>
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-600 dark:text-accent-400 hover:underline"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={cn("py-16 text-center", className)}>
      <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-slate-100 dark:bg-navy-800/60 flex items-center justify-center">
        <WifiOff className="w-7 h-7 text-slate-400 dark:text-navy-500" />
      </div>
      <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-1.5">
        {message}
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        Please check your connection and try again.
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy-800 hover:bg-navy-900 dark:bg-navy-600 dark:hover:bg-navy-500 text-white text-sm font-medium rounded-xl transition-colors active:scale-[0.97]"
      >
        <RefreshCw className="w-4 h-4" />
        Try Again
      </button>
    </div>
  );
}

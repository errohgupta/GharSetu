"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const variantStyles = {
  default:
    "bg-slate-100 text-navy-700 dark:bg-navy-800 dark:text-navy-200",
  primary:
    "bg-accent-50 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300",
  success:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  warning:
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  danger:
    "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  info:
    "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  warm:
    "bg-warm-50 text-warm-700 dark:bg-warm-500/20 dark:text-warm-300",
} as const;

const sizeStyles = {
  sm: "px-2 py-0.5 text-micro",
  md: "px-2.5 py-0.5 text-caption",
  lg: "px-3 py-1 text-body-sm",
} as const;

interface BadgeProps {
  children: ReactNode;
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
  icon?: ReactNode;
  animated?: boolean;
  className?: string;
}

export default function Badge({
  children,
  variant = "default",
  size = "md",
  icon,
  animated = false,
  className,
}: BadgeProps) {
  const Component = animated ? motion.span : "span";
  const motionProps = animated
    ? {
        initial: { opacity: 0, scale: 0.8 },
        animate: { opacity: 1, scale: 1 },
        transition: { type: "spring" as const, stiffness: 500, damping: 25 },
      }
    : {};

  return (
    <Component
      {...motionProps}
      className={cn(
        "inline-flex items-center gap-1 font-semibold rounded-full whitespace-nowrap",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {icon && (
        <span className="shrink-0 [&>svg]:h-3 [&>svg]:w-3">{icon}</span>
      )}
      {children}
    </Component>
  );
}

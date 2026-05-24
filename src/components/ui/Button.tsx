"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const variantStyles = {
  primary:
    "bg-accent-600 text-white shadow-subtle hover:bg-accent-700 hover:shadow-glow-accent active:bg-accent-800 dark:bg-accent-500 dark:hover:bg-accent-400 dark:active:bg-accent-600",
  secondary:
    "bg-accent-50 text-accent-700 hover:bg-accent-100 active:bg-accent-200 dark:bg-accent-900/30 dark:text-accent-300 dark:hover:bg-accent-900/50",
  outline:
    "border border-slate-200 text-navy-700 bg-white hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 dark:border-navy-700 dark:bg-transparent dark:text-navy-200 dark:hover:bg-navy-800/40 dark:hover:border-navy-600",
  ghost:
    "bg-transparent text-navy-700 hover:bg-slate-100 active:bg-slate-200 dark:text-navy-200 dark:hover:bg-navy-800/40",
  danger:
    "bg-rose-600 text-white shadow-subtle hover:bg-rose-700 hover:shadow-glow-danger active:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500",
  warm:
    "bg-warm-500 text-white shadow-subtle hover:bg-warm-600 hover:shadow-glow-warm active:bg-warm-700 dark:bg-warm-500 dark:hover:bg-warm-400",
} as const;

const sizeStyles = {
  sm: "h-8 px-3 text-body-sm gap-1.5 rounded-lg",
  md: "h-10 px-4 text-body-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-body gap-2.5 rounded-xl",
  xl: "h-14 px-8 text-body-lg gap-3 rounded-2xl",
} as const;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      icon,
      iconRight,
      fullWidth = false,
      disabled,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <motion.button
        ref={ref}
        disabled={isDisabled}
        whileHover={isDisabled ? undefined : { y: -1 }}
        whileTap={isDisabled ? undefined : { scale: 0.97 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        className={cn(
          "inline-flex items-center justify-center font-semibold",
          "transition-colors duration-200 ease-expo-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-navy-950",
          isDisabled && "pointer-events-none opacity-40 saturate-50",
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && "w-full",
          className
        )}
        {...(props as HTMLMotionProps<"button">)}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : icon ? (
          <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        ) : null}
        {children}
        {iconRight && !loading && (
          <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{iconRight}</span>
        )}
      </motion.button>
    );
  }
);

Button.displayName = "Button";

export default Button;

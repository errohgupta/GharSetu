"use client";

import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { shake } from "@/lib/motion";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  success?: string;
  helperText?: string;
  icon?: ReactNode;
  rightIcon?: ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, success, helperText, icon, rightIcon, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
    const [focused, setFocused] = useState(false);

    const hasStatus = error || success;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              "block text-body-sm font-medium transition-colors duration-150",
              focused
                ? "text-accent-600 dark:text-accent-400"
                : "text-navy-700 dark:text-navy-300"
            )}
          >
            {label}
          </label>
        )}

        <motion.div
          className="relative"
          animate={error ? shake : undefined}
        >
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-navy-400 dark:text-navy-500 [&>svg]:h-[18px] [&>svg]:w-[18px]">
              {icon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            className={cn(
              "block w-full rounded-xl border bg-white px-4 py-2.5 text-[16px] text-navy-900",
              "placeholder:text-navy-400/70",
              "transition-all duration-200 ease-expo-out",
              "focus:outline-none focus:ring-2 focus:ring-offset-0",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50",
              "dark:bg-[#1a1712] dark:text-[#f5f0eb] dark:placeholder:text-[#f5f0eb]/40",
              icon && "pl-11",
              (rightIcon || hasStatus) && "pr-11",
              error
                ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/60 dark:focus:ring-rose-500/20"
                : success
                ? "border-emerald-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-500/60 dark:focus:ring-emerald-500/20"
                : "border-slate-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-[#2d2820] dark:focus:border-accent-400 dark:focus:ring-accent-400/20",
              className
            )}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={
              error
                ? `${inputId}-error`
                : success
                ? `${inputId}-success`
                : helperText
                ? `${inputId}-helper`
                : undefined
            }
            onFocus={(e) => {
              setFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              props.onBlur?.(e);
            }}
            {...props}
          />

          {/* Right side: status icon or custom icon */}
          {(error || success || rightIcon) && (
            <span className="absolute inset-y-0 right-3.5 flex items-center">
              {error ? (
                <AlertCircle className="h-[18px] w-[18px] text-rose-500" />
              ) : success ? (
                <CheckCircle2 className="h-[18px] w-[18px] text-emerald-500" />
              ) : rightIcon ? (
                <span className="text-navy-400 dark:text-navy-500 [&>svg]:h-[18px] [&>svg]:w-[18px]">
                  {rightIcon}
                </span>
              ) : null}
            </span>
          )}
        </motion.div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.p
              key="error"
              id={`${inputId}-error`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="text-caption font-medium text-rose-600 dark:text-rose-400"
            >
              {error}
            </motion.p>
          )}
          {!error && success && (
            <motion.p
              key="success"
              id={`${inputId}-success`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="text-caption font-medium text-emerald-600 dark:text-emerald-400"
            >
              {success}
            </motion.p>
          )}
          {!error && !success && helperText && (
            <motion.p
              key="helper"
              id={`${inputId}-helper`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-caption text-navy-500 dark:text-navy-400"
            >
              {helperText}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;

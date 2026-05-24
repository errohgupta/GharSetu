import { cn } from "@/lib/utils";

const variantStyles = {
  text: "h-4 w-full rounded-lg",
  circular: "rounded-full",
  rectangular: "rounded-xl",
} as const;

interface SkeletonProps {
  className?: string;
  variant?: keyof typeof variantStyles;
}

export default function Skeleton({
  className,
  variant = "text",
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden bg-slate-100 dark:bg-navy-800/60",
        "skeleton-shimmer",
        variantStyles[variant],
        className
      )}
    />
  );
}

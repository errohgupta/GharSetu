import { cn } from "@/lib/utils";

const sizeMap = {
  sm: { icon: 26, text: "text-[1rem]", gap: "gap-1.5" },
  md: { icon: 32, text: "text-[1.25rem]", gap: "gap-2" },
  lg: { icon: 42, text: "text-[1.625rem]", gap: "gap-2.5" },
} as const;

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  /** Force light-on-dark rendering regardless of theme */
  inverted?: boolean;
  className?: string;
}

/**
 * GharSetu Brand Mark — "The Gateway"
 *
 * A continuous geometric path that traces G→S in one fluid stroke,
 * forming an abstract gateway/portal. Two arcs meeting at the center
 * represent "setu" (bridge). The enclosing form represents "ghar" (home).
 * Negative space creates a doorway. Accent dot at the peak = keystone.
 */
export default function Logo({
  size = "md",
  showText = true,
  inverted = false,
  className,
}: LogoProps) {
  const { icon, text, gap } = sizeMap[size];

  const strokeClass = inverted
    ? "stroke-white"
    : "stroke-navy-900 dark:stroke-white";
  const textClass = inverted
    ? "text-white"
    : "text-navy-900 dark:text-white";
  const accentTextClass = inverted
    ? "text-accent-300"
    : "text-accent-600 dark:text-accent-400";

  return (
    <div className={cn("flex items-center", gap, className)}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="GharSetu"
        className="shrink-0"
      >
        {/* Left arc — G curve */}
        <path
          d="M24 4 C12 4, 4 14, 4 24 C4 34, 12 42, 20 42 L20 36"
          className={strokeClass}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* G crossbar */}
        <path
          d="M14 28 L24 28"
          className={strokeClass}
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Right arc — S curve */}
        <path
          d="M24 4 C36 4, 44 14, 44 24 C44 34, 36 42, 28 42 L28 36"
          className={strokeClass}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Bridge bar — setu */}
        <path
          d="M20 36 Q24 32, 28 36"
          className={strokeClass}
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Keystone accent */}
        <circle cx="24" cy="4" r="2.5" className="fill-accent-500" />
      </svg>

      {showText && (
        <span
          className={cn(
            "font-display font-extrabold tracking-tight leading-none",
            textClass,
            text
          )}
        >
          Ghar<span className={accentTextClass}>Setu</span>
        </span>
      )}
    </div>
  );
}

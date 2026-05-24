"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";

interface StoryCircleProps {
  name: string;
  avatar?: string;
  hasUnviewed: boolean;
  isOwn: boolean;
  hasStory?: boolean;
  canAddMore?: boolean;
  onAddStory?: () => void;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}

const sizeMap = {
  sm: { outer: "w-12 h-12", inner: "w-10 h-10", text: "text-sm", badge: "w-4 h-4", nameSize: "text-[10px]" },
  md: { outer: "w-16 h-16", inner: "w-[58px] h-[58px]", text: "text-lg", badge: "w-5 h-5", nameSize: "text-xs" },
  lg: { outer: "w-20 h-20", inner: "w-[72px] h-[72px]", text: "text-xl", badge: "w-6 h-6", nameSize: "text-xs" },
} as const;

const gradients = [
  "from-purple-500 to-indigo-600",
  "from-blue-500 to-cyan-500",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-violet-500 to-purple-700",
];

function getGradient(name: string): string {
  const firstChar = name.charAt(0).toUpperCase();
  const code = firstChar.charCodeAt(0);
  if (code >= 65 && code <= 69) return gradients[0];
  if (code >= 70 && code <= 74) return gradients[1];
  if (code >= 75 && code <= 79) return gradients[2];
  if (code >= 80 && code <= 84) return gradients[3];
  if (code >= 85 && code <= 90) return gradients[4];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return gradients[Math.abs(hash) % gradients.length];
}

export default function StoryCircle({
  name,
  avatar,
  hasUnviewed,
  isOwn,
  hasStory = false,
  canAddMore = false,
  onAddStory,
  size = "md",
  onClick,
}: StoryCircleProps) {
  const { language } = useAuth();
  const lang = language || "en";
  const s = sizeMap[size];
  const initial = name.charAt(0).toUpperCase();
  const gradient = getGradient(name);
  // Show "+" badge: own circle with no stories, OR own circle with stories but < max
  const showAddBadge = isOwn && canAddMore;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="flex flex-col items-center gap-1 min-w-[64px] focus:outline-none touch-manipulation"
    >
      <div className="relative">
        <div
          className={cn(
            s.outer,
            "rounded-full flex items-center justify-center",
            (isOwn ? hasStory : hasUnviewed)
              ? "bg-gradient-to-tr from-[#c9954c] via-[#d4a65c] to-[#9e3a3a] dark:from-[#e5b87a] dark:via-[#d4a65c] dark:to-[#c45c5c] p-[3px]"
              : isOwn
              ? "border-2 border-dashed border-gray-300 dark:border-gray-600 p-[2px]"
              : "bg-gray-300 dark:bg-gray-600 p-[2px]"
          )}
        >
          <div
            className={cn(
              s.inner,
              "rounded-full flex items-center justify-center overflow-hidden",
              "bg-white dark:bg-[#0d0a06] ring-2 ring-white dark:ring-[#0d0a06]"
            )}
          >
            {avatar ? (
              <img src={avatar} alt={name} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <span
                className={cn(
                  "font-bold text-white bg-gradient-to-br",
                  gradient,
                  "w-full h-full flex items-center justify-center",
                  s.text
                )}
              >
                {initial}
              </span>
            )}
          </div>
        </div>

        {showAddBadge && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddStory?.();
            }}
            className={cn(
              s.badge,
              "absolute bottom-0 right-0 rounded-full",
              "bg-[#c9954c] border-2 border-white dark:border-[#0d0a06]",
              "flex items-center justify-center hover:bg-[#b8843e] transition-colors"
            )}
          >
            <Plus className="w-3 h-3 text-white" strokeWidth={3} />
          </button>
        )}
      </div>

      <span
        className={cn(
          s.nameSize,
          "text-gray-500 dark:text-gray-400 text-center leading-tight max-w-[64px] truncate"
        )}
      >
        {isOwn ? t("story.yourStory", lang) : name.length > 7 ? name.slice(0, 7) + "…" : name}
      </span>
    </motion.button>
  );
}

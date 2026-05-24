"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import { X, Trash2, Eye, Loader2, ArrowRight, Plus, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";
import { storyEnter } from "@/lib/motion";
import { deleteStory } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import type { StoryGroup } from "@/types";

function formatTimeLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

function formatTimeAgo(createdAt: string): string {
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ago`;
}

const MAX_STORIES = 2;

interface StoryViewerProps {
  storyGroups: StoryGroup[];
  initialGroupIndex: number;
  currentUserId: string;
  onClose: () => void;
  onViewed: (storyId: string) => void;
  onAddStory?: () => void;
}

const STORY_DURATION = 5000;

export default function StoryViewer({
  storyGroups,
  initialGroupIndex,
  currentUserId,
  onClose,
  onViewed,
  onAddStory,
}: StoryViewerProps) {
  const { language } = useAuth();
  const lang = language || "en";
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const startTimeRef = useRef(0);
  const elapsedRef = useRef(0);

  const currentGroup = storyGroups[groupIndex];
  const currentStory = currentGroup?.stories[storyIndex];
  const isOwnStory = currentGroup?.userId === currentUserId;

  useEffect(() => {
    if (currentStory && !currentStory.viewers.includes(currentUserId)) {
      onViewed(currentStory.id);
    }
  }, [currentStory, currentUserId, onViewed]);

  useEffect(() => {
    setImageLoaded(false);
  }, [groupIndex, storyIndex]);

  useEffect(() => {
    if (!currentGroup) return;
    let nextImage: string | undefined;
    if (storyIndex < currentGroup.stories.length - 1) {
      nextImage = currentGroup.stories[storyIndex + 1].image;
    } else if (groupIndex < storyGroups.length - 1) {
      nextImage = storyGroups[groupIndex + 1].stories[0]?.image;
    }
    if (nextImage) {
      const img = new Image();
      img.src = nextImage;
    }
  }, [currentGroup, storyIndex, groupIndex, storyGroups]);

  const goNext = useCallback(() => {
    if (!currentGroup) return;
    if (storyIndex < currentGroup.stories.length - 1) {
      setStoryIndex((i) => i + 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else if (groupIndex < storyGroups.length - 1) {
      setGroupIndex((g) => g + 1);
      setStoryIndex(0);
      setProgress(0);
      elapsedRef.current = 0;
    } else {
      onClose();
    }
  }, [currentGroup, storyIndex, groupIndex, storyGroups.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((i) => i - 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else if (groupIndex > 0) {
      setGroupIndex((g) => g - 1);
      const prevGroup = storyGroups[groupIndex - 1];
      setStoryIndex(prevGroup.stories.length - 1);
      setProgress(0);
      elapsedRef.current = 0;
    }
  }, [storyIndex, groupIndex, storyGroups]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "Escape": onClose(); break;
        case "ArrowRight": goNext(); break;
        case "ArrowLeft": goPrev(); break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, goNext, goPrev]);

  useEffect(() => {
    if (isPaused || !imageLoaded) return;
    startTimeRef.current = Date.now();
    let rafId: number;
    const animate = () => {
      const elapsed = elapsedRef.current + (Date.now() - startTimeRef.current);
      const pct = Math.min(elapsed / STORY_DURATION, 1);
      setProgress(pct);
      if (pct >= 1) { goNext(); }
      else { rafId = requestAnimationFrame(animate); }
    };
    rafId = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(rafId);
      elapsedRef.current += Date.now() - startTimeRef.current;
    };
  }, [isPaused, imageLoaded, goNext, groupIndex, storyIndex]);

  const handleTap = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const clientX = "touches" in e ? e.changedTouches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const ratio = x / rect.width;
    if (ratio < 0.3) goPrev();
    else goNext();
  };

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) onClose();
  };

  const handlePointerDown = () => setIsPaused(true);
  const handlePointerUp = () => setIsPaused(false);

  const handleDeleteStory = async () => {
    if (!currentStory) return;
    const success = await deleteStory(currentStory.id);
    if (success) {
      if (currentGroup.stories.length <= 1) {
        onClose();
      } else {
        goNext();
      }
    }
  };

  if (!currentGroup || !currentStory) return null;

  const textPositionClass =
    currentStory.textPosition === "top"
      ? "top-24"
      : currentStory.textPosition === "bottom"
      ? "bottom-24"
      : "top-1/2 -translate-y-1/2";

  return (
    <AnimatePresence>
      <motion.div
        key="story-viewer"
        variants={storyEnter}
        initial="hidden"
        animate="visible"
        exit="exit"
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.3}
        onDragEnd={handleDragEnd}
        className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none"
      >
        {/* Story card container */}
        <div className="relative w-full h-full max-w-md mx-auto flex flex-col">
          {/* Top bar — progress + user info + actions (outside image for clarity) */}
          <div className="absolute top-0 left-0 right-0 z-20 pt-[env(safe-area-inset-top)]">
            {/* Progress bars */}
            <div className="px-3 pt-2 pb-2 flex gap-1">
              {currentGroup.stories.map((s, i) => (
                <div key={s.id} className="flex-1 h-[3px] rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full origin-left"
                    style={{
                      transform: `scaleX(${i < storyIndex ? 1 : i === storyIndex ? progress : 0})`,
                      transition: i === storyIndex ? "none" : "transform 0.2s",
                    }}
                  />
                </div>
              ))}
            </div>

            {/* User info bar */}
            <div className="flex items-center justify-between px-3 py-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full ring-2 ring-[#c9954c] p-[2px] bg-black">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-[#c9954c] to-[#9e3a3a] flex items-center justify-center overflow-hidden">
                    {currentGroup.userAvatar ? (
                      <img src={currentGroup.userAvatar} alt={currentGroup.userName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <span className="text-xs font-bold text-white">{currentGroup.userName.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-white text-[14px] font-semibold drop-shadow-md block leading-tight">
                    {isOwnStory ? t("story.yourStory", lang) : currentGroup.userName}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-white/50 text-[11px] drop-shadow">{formatTimeAgo(currentStory.createdAt)}</span>
                    {currentStory.expiresAt && (
                      <span className="text-[#c9954c]/80 text-[10px] drop-shadow flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {formatTimeLeft(currentStory.expiresAt)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {isOwnStory && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteStory(); }}
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-colors touch-manipulation"
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                  </button>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); onClose(); }}
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-colors touch-manipulation"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* Image area */}
          <div
            className="relative flex-1 overflow-hidden rounded-xl sm:rounded-2xl mx-1 my-1 sm:mx-2 sm:my-2"
            onClick={handleTap}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center z-20 bg-gray-900">
                <Loader2 className="w-8 h-8 text-[#c9954c] animate-spin" />
              </div>
            )}

            <img
              src={currentStory.image}
              alt=""
              className={cn(
                "w-full h-full object-cover transition-opacity duration-300",
                imageLoaded ? "opacity-100" : "opacity-0"
              )}
              draggable={false}
              onLoad={() => setImageLoaded(true)}
            />

            {/* Gradient overlays */}
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/70 via-black/30 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

            {/* Text overlay */}
            {currentStory.text && (
              <div className={cn("absolute left-4 right-4 text-center pointer-events-none z-10", textPositionClass)}>
                <p className="text-xl font-bold drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] px-4 py-3 leading-snug" style={{ color: currentStory.textColor || "#ffffff" }}>
                  {currentStory.text}
                </p>
              </div>
            )}

            {/* Listing link pill */}
            {currentStory.listingId && (
              <div className="absolute bottom-20 left-0 right-0 flex justify-center z-10">
                <motion.a
                  href={`/listing/${currentStory.listingId}`}
                  onClick={(e) => e.stopPropagation()}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-sm font-semibold min-h-[44px] shadow-lg touch-manipulation"
                >
                  {currentStory.listingTitle || "View Listing"}
                  <ArrowRight className="w-4 h-4" />
                </motion.a>
              </div>
            )}

            {/* Bottom actions — Add Story + Seen by */}
            {isOwnStory && (
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3 z-10">
                {onAddStory && currentGroup.stories.length < MAX_STORIES && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                      setTimeout(() => onAddStory(), 300);
                    }}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#c9954c] text-white text-sm font-semibold shadow-lg shadow-[#c9954c]/30 touch-manipulation"
                  >
                    <Plus className="w-4 h-4" />
                    {t("story.addStory", lang)}
                  </button>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); setShowViewers(!showViewers); }}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-black/40 backdrop-blur-md border border-white/15 text-white text-sm font-medium touch-manipulation"
                >
                  <Eye className="w-4 h-4" />
                  {t("story.seenBy", lang)} {currentStory.viewCount}
                </button>
              </div>
            )}
          </div>

          {/* Tap zones (invisible) — left 30% = prev, right 70% = next */}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

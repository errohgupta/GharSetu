"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Link2,
  Loader2,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { t } from "@/lib/translations";
import { createStory, getListings } from "@/lib/api-client";
import type { Listing } from "@/types";

interface StoryCreatorProps {
  onClose: () => void;
  onCreated: () => void;
}

const TEXT_COLORS = [
  { name: "White", value: "#ffffff" },
  { name: "Black", value: "#000000" },
  { name: "Gold", value: "#c9954c" },
  { name: "Rose", value: "#9e3a3a" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Green", value: "#22c55e" },
  { name: "Yellow", value: "#eab308" },
  { name: "Purple", value: "#a855f7" },
];

type TextPosition = "top" | "center" | "bottom";

const stepVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 300 : -300, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? -300 : 300, opacity: 0 }),
};

export default function StoryCreator({ onClose, onCreated }: StoryCreatorProps) {
  const { language } = useAuth();
  const lang = language || "en";
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [imageData, setImageData] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [textColor, setTextColor] = useState("#ffffff");
  const [textPosition, setTextPosition] = useState<TextPosition>("center");
  const [linkedListing, setLinkedListing] = useState<Listing | null>(null);
  const [listingSearch, setListingSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Listing[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const goToStep = (s: number) => {
    setDirection(s > step ? 1 : -1);
    setStep(s);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImageData(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSearchListings = useCallback(async (query: string) => {
    setListingSearch(query);
    if (query.length < 2) { setSearchResults([]); return; }
    setIsSearching(true);
    try {
      const data = await getListings({ search: query, status: "active", limit: 5 });
      setSearchResults(data.items);
    } catch { setSearchResults([]); }
    finally { setIsSearching(false); }
  }, []);

  const handlePost = async () => {
    if (!imageData) return;
    setIsPosting(true);
    try {
      await createStory({
        image: imageData,
        text: text || undefined,
        textPosition: text ? textPosition : undefined,
        textColor: text ? textColor : undefined,
        listingId: linkedListing?.id,
        listingTitle: linkedListing?.title,
      });
      onCreated();
    } catch (err) {
      const toast = (await import("react-hot-toast")).default;
      const msg = err instanceof Error ? err.message : (lang === "hi" ? "कहानी बनाने में विफल" : "Failed to create story");
      toast.error(msg);
    } finally {
      setIsPosting(false);
    }
  };

  const textPositionClass =
    textPosition === "top" ? "top-24"
    : textPosition === "bottom" ? "bottom-24"
    : "top-1/2 -translate-y-1/2";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#0d0a06] flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <button
          onClick={step === 1 ? onClose : () => goToStep(step - 1)}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-800 touch-manipulation"
        >
          {step === 1 ? <X className="w-5 h-5 text-white" /> : <ChevronLeft className="w-5 h-5 text-white" />}
        </button>
        <span className="text-white font-semibold text-sm">
          {step === 1 ? t("story.newStory", lang) : step === 2 ? t("story.addText", lang) : t("story.linkListing", lang)}
        </span>
        <div className="w-10" />
      </div>

      {/* Step Content */}
      <div className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          {step === 1 && (
            <motion.div
              key="step1"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center px-4"
            >
              {!imageData ? (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-4 w-full max-w-sm aspect-[9/16] rounded-2xl border-2 border-dashed border-gray-700 hover:border-[#c9954c] bg-gray-900/50 transition-colors touch-manipulation"
                >
                  <ImagePlus className="w-12 h-12 text-gray-400" />
                  <span className="text-gray-400 text-sm">{t("story.tapToAdd", lang)}</span>
                </button>
              ) : (
                <div className="relative w-full max-w-sm aspect-[9/16] rounded-2xl overflow-hidden">
                  <img src={imageData} alt="Preview" className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col"
            >
              <div className="flex-1 relative mx-4 rounded-2xl overflow-hidden">
                {imageData && <img src={imageData} alt="Preview" className="w-full h-full object-cover" loading="lazy" />}
                {text && (
                  <div className={cn("absolute left-4 right-4 text-center pointer-events-none", textPositionClass)}>
                    <p className="text-lg font-bold drop-shadow-lg" style={{ color: textColor }}>{text}</p>
                  </div>
                )}
              </div>

              <div className="px-4 py-4 space-y-3 shrink-0">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t("story.addTextPlaceholder", lang)}
                  maxLength={100}
                  className="w-full px-4 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder:text-gray-500 text-[16px] focus:outline-none focus:ring-2 focus:ring-[#c9954c] touch-manipulation"
                />
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 shrink-0">{t("story.color", lang)}</span>
                  <div className="flex gap-2">
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        onClick={() => setTextColor(c.value)}
                        className={cn(
                          "w-7 h-7 rounded-full border-2 shrink-0 touch-manipulation",
                          textColor === c.value ? "border-[#c9954c] scale-110" : "border-gray-600"
                        )}
                        style={{ backgroundColor: c.value }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 shrink-0">{t("story.position", lang)}</span>
                  <div className="flex gap-1 bg-gray-800 rounded-lg p-1">
                    {([
                      { pos: "top" as TextPosition, Icon: AlignVerticalJustifyStart },
                      { pos: "center" as TextPosition, Icon: AlignVerticalJustifyCenter },
                      { pos: "bottom" as TextPosition, Icon: AlignVerticalJustifyEnd },
                    ]).map(({ pos, Icon }) => (
                      <button
                        key={pos}
                        onClick={() => setTextPosition(pos)}
                        className={cn(
                          "w-9 h-9 flex items-center justify-center rounded-md touch-manipulation",
                          textPosition === pos ? "bg-[#c9954c] text-white" : "text-gray-400 hover:text-white"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex flex-col px-4"
            >
              <div className="flex items-center gap-2 mb-4">
                <Link2 className="w-5 h-5 text-[#c9954c]" />
                <span className="text-white text-sm font-medium">{t("story.linkListing", lang)} ({lang === "hi" ? "वैकल्पिक" : "optional"})</span>
              </div>

              {linkedListing ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-800 border border-gray-700 mb-4">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-700 shrink-0">
                    {(linkedListing.thumbnail || linkedListing.images?.[0]) && (
                      <img src={linkedListing.thumbnail || linkedListing.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{linkedListing.title}</p>
                    <p className="text-gray-400 text-xs">₹{linkedListing.price?.toLocaleString("en-IN")}</p>
                  </div>
                  <button onClick={() => setLinkedListing(null)} className="text-gray-400 hover:text-white touch-manipulation">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="text"
                      value={listingSearch}
                      onChange={(e) => handleSearchListings(e.target.value)}
                      placeholder={t("story.searchYourListings", lang)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder:text-gray-500 text-[16px] focus:outline-none focus:ring-2 focus:ring-[#c9954c] touch-manipulation"
                    />
                    {isSearching && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2">
                    {searchResults.map((listing) => (
                      <button
                        key={listing.id}
                        onClick={() => { setLinkedListing(listing); setListingSearch(""); setSearchResults([]); }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-gray-800/50 hover:bg-gray-800 border border-gray-700 text-left transition-colors min-h-[56px] touch-manipulation"
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-700 shrink-0">
                          {(listing.thumbnail || listing.images?.[0]) && (
                            <img src={listing.thumbnail || listing.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm truncate">{listing.title}</p>
                          <p className="text-gray-400 text-xs">₹{listing.price?.toLocaleString("en-IN")}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom action */}
      <div className="px-4 pb-6 pt-3 shrink-0 flex gap-3">
        {step === 1 && imageData && (
          <>
            <button
              onClick={() => { setImageData(null); fileInputRef.current?.click(); }}
              className="flex-1 py-3 rounded-xl text-sm font-semibold bg-gray-800 text-white border border-gray-700 touch-manipulation"
            >
              {t("story.changePhoto", lang)}
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => goToStep(2)}
              className="flex-1 py-3 rounded-xl text-sm font-semibold bg-[#c9954c] text-white flex items-center justify-center gap-1 touch-manipulation"
            >
              {t("story.next", lang)}
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </>
        )}
        {step === 2 && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => goToStep(3)}
            className="flex-1 py-3 rounded-xl text-sm font-semibold bg-[#c9954c] text-white flex items-center justify-center gap-1 touch-manipulation"
          >
            {t("story.next", lang)}
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        )}
        {step === 3 && (
          <>
            {!linkedListing && (
              <button
                onClick={handlePost}
                disabled={isPosting}
                className={cn(
                  "flex-1 py-3 rounded-xl text-sm font-semibold bg-gray-800 text-white border border-gray-700 touch-manipulation",
                  isPosting && "opacity-40 pointer-events-none"
                )}
              >
                {t("story.skipAndPost", lang)}
              </button>
            )}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handlePost}
              disabled={isPosting}
              className={cn(
                "flex-1 py-3 rounded-xl text-sm font-semibold bg-[#c9954c] text-white flex items-center justify-center gap-2 touch-manipulation",
                isPosting && "opacity-40 pointer-events-none"
              )}
            >
              {isPosting ? <Loader2 className="w-4 h-4 animate-spin" /> : t("story.postStory", lang)}
            </motion.button>
          </>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageSelect}
        className="hidden"
      />
    </motion.div>
  );
}
